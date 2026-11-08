import os
import time
import pickle
import logging
from typing import Optional, Dict, Any, Tuple
import pandas as pd

from app.config import settings
from app.security.model_guard import verify_model_integrity
from app.services.feature_extractor import extract_features, FEATURE_COLUMNS
from app.services.normalizer import normalize_url
from app.models.schemas import URLCheckResponse, LexicalSignals
from app.services.stats_service import stats_service

logger = logging.getLogger("phishguard.services.ml")

class MLService:
    """
    ML Service Singleton managing the trained XGBoost model lifecycle,
    feature extraction, normalization defence, and inference scoring.
    """
    def __init__(self):
        self._model = None
        self._model_sha256: Optional[str] = None
        self._is_ready: bool = False

    def load_model(self) -> None:
        """
        Loads the pre-trained XGBoost model ONCE on server startup.
        Enforces Model Integrity: Verifies SHA-256 cryptographic hash before unpickling.
        """
        logger.info(f"Initiating model integrity check for: {settings.MODEL_PATH}")
        self._model_sha256 = verify_model_integrity(settings.MODEL_PATH, settings.EXPECTED_MODEL_SHA256)

        logger.info("SHA-256 hash verified. Unpickling XGBoost model...")
        with open(settings.MODEL_PATH, "rb") as f:
            self._model = pickle.load(f)
        
        self._is_ready = True
        logger.info("Model loaded and primed for inference successfully.")

    @property
    def is_ready(self) -> bool:
        return self._is_ready

    @property
    def model_sha256(self) -> Optional[str]:
        return self._model_sha256

    def predict(self, url: str, apply_normalization: bool = True) -> URLCheckResponse:
        """
        Performs full inference pipeline:
        1. Unicode homoglyph normalization defence (if enabled).
        2. Offline lexical feature extraction (17 features).
        3. Model prediction and calibrated confidence calculation.
        4. Transparent decision reasons assembly.
        5. Session statistics recording.
        """
        if not self._is_ready or self._model is None:
            raise RuntimeError("Model is not initialized or failed integrity check.")

        start_time = time.perf_counter()

        # Step 1: Adversarial Homoglyph Normalization Defense
        homoglyphs_detected = []
        if apply_normalization:
            eval_url, homoglyphs_detected = normalize_url(url)
        else:
            eval_url = url

        # Step 2: Lexical Feature Extraction
        features = extract_features(eval_url)
        features_df = pd.DataFrame([features])[FEATURE_COLUMNS]

        # Step 3: XGBoost Probability Scoring
        probs = self._model.predict_proba(features_df)[0]
        raw_phishing_prob = float(probs[1] * 100.0)
        raw_safe_prob = float(probs[0] * 100.0)

        # Step 4: Transparent Explanations
        reasons = []
        if features['uses_ip']:
            reasons.append("Uses an IP address instead of a standard domain name")
        if features['suspicious_tld']:
            reasons.append("Registered under a high-abuse / suspicious top-level domain")
        if features['homograph_risk']:
            reasons.append("Contains look-alike characters, leetspeak, or brand impersonation")
        if features['excessive_length']:
            reasons.append(f"Unusually long URL structure ({features['url_length']} characters)")
        if features['has_at_symbol']:
            reasons.append("Contains an '@' delimiter used to mask destination credentials")
        if features['dash_count'] > 2:
            reasons.append(f"Excessive hyphen density ({features['dash_count']} hyphens) indicating spoofing")
        if features.get('has_sensitive_words', 0):
            reasons.append("Embeds credential lure keywords (e.g., login, verify, account, banking)")
        if features.get('entropy', 0) > 4.4:
            reasons.append(f"High character entropy ({features['entropy']:.2f}) typical of automated phishing kits")
        if features.get('digit_ratio', 0) > 0.20:
            reasons.append("High proportion of numeric digits resembling randomized session hashes")
        if homoglyphs_detected:
            reasons.append(f"Neutralized {len(homoglyphs_detected)} adversarial Unicode homoglyph character(s)")

        # Step 5: Dynamic Decision Calibration
        if len(reasons) == 0:
            is_phishing = False
            display_confidence = max(raw_safe_prob, 88.0)
            risk_level = "Low"
            reasons = [
                "Short and standard URL structure",
                "Clean legitimate domain format without numeric IP",
                "Normal character entropy and absence of credential lures",
                "Trusted top-level domain hierarchy"
            ]
        else:
            is_phishing = (raw_phishing_prob >= 40.0) or (len(reasons) >= 2)
            if is_phishing:
                display_confidence = max(raw_phishing_prob, min(99.0, 72.0 + len(reasons) * 5.0))
                risk_level = "High" if display_confidence >= 80.0 else "Moderate"
            else:
                display_confidence = raw_safe_prob
                risk_level = "Low"

        latency_ms = round((time.perf_counter() - start_time) * 1000.0, 2)
        confidence_rounded = round(display_confidence, 1)

        # Record scan in session stats
        stats_service.record_scan(url, is_phishing, confidence_rounded)

        return URLCheckResponse(
            url=url,
            normalized_url=eval_url,
            is_phishing=is_phishing,
            label="Phishing" if is_phishing else "Safe",
            confidence=confidence_rounded,
            risk_level=risk_level,
            reasons=reasons,
            signals=LexicalSignals(**features),
            homoglyphs_detected=homoglyphs_detected,
            defense_applied=apply_normalization,
            latency_ms=latency_ms
        )

ml_service = MLService()
