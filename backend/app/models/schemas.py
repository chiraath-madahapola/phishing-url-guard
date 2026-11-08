from datetime import datetime, timezone
from typing import Dict, List, Optional, Any
from pydantic import BaseModel, Field, field_validator

class URLCheckRequest(BaseModel):
    """
    Input schema for URL phishing evaluation.
    Enforces strict backend size limits to prevent Denial of Service buffer abuses.
    """
    url: str = Field(
        ...,
        min_length=3,
        max_length=2048,
        description="The URL string to evaluate for phishing risk. Must be between 3 and 2048 characters.",
        json_schema_extra={"example": "http://secure-login-bank.xyz/verify-account"}
    )
    apply_normalization: bool = Field(
        default=True,
        description="Whether to apply Unicode homoglyph normalization defense before lexical extraction."
    )

    @field_validator("url")
    @classmethod
    def validate_url_string(cls, v: str) -> str:
        clean = v.strip()
        if not clean:
            raise ValueError("URL cannot be empty or solely whitespace.")
        # Prevent null-byte injection attacks
        if "\x00" in clean:
            raise ValueError("Null-byte sequence detected in URL.")
        return clean

class LexicalSignals(BaseModel):
    """
    Extracted lexical and academic signals used to drive frontend data visualizations.
    """
    url_length: int = Field(..., description="Total character count of the URL")
    host_length: int = Field(..., description="Character count of the domain host")
    path_length: int = Field(..., description="Character count of the path string")
    uses_ip: int = Field(..., description="Binary indicator: 1 if hostname is an IPv4/IPv6 address")
    suspicious_tld: int = Field(..., description="Binary indicator: 1 if TLD belongs to high-abuse registry")
    homograph_risk: int = Field(..., description="Binary indicator: 1 if look-alike/punycode characters detected")
    subdomain_count: int = Field(..., description="Normalized depth of subdomains")
    has_at_symbol: int = Field(..., description="Binary indicator: 1 if '@' delimiter exists")
    dash_count: int = Field(..., description="Count of hyphens in hostname and path")
    digit_count: int = Field(..., description="Count of numeric digits")
    digit_ratio: float = Field(..., description="Proportion of numeric characters to total length")
    entropy: float = Field(..., description="Shannon entropy measuring character randomness")
    has_sensitive_words: int = Field(..., description="Binary indicator: 1 if social engineering keywords exist")
    has_query: int = Field(..., description="Binary indicator: 1 if query parameter string exists")

class RecentCheckItem(BaseModel):
    """Summary of a past check stored in the current session history."""
    url: str
    is_phishing: bool
    confidence: float
    timestamp: str

class URLCheckResponse(BaseModel):
    """
    Output schema for URL classification results.
    Structured clearly for the React frontend, providing both summary and granular signals.
    """
    url: str = Field(..., description="The original evaluated URL")
    normalized_url: str = Field(..., description="The pre-processed URL after homoglyph normalization")
    is_phishing: bool = Field(..., description="True if classified as malicious/phishing, False if Safe")
    label: str = Field(..., description="Human-readable decision ('Phishing' or 'Safe')")
    confidence: float = Field(..., description="Calibrated confidence score percentage (0.0 to 100.0%)")
    risk_level: str = Field(..., description="Risk tier: 'High', 'Moderate', or 'Low'")
    reasons: List[str] = Field(..., description="List of transparent bullet points explaining the decision")
    signals: LexicalSignals = Field(..., description="Extracted numerical signals for visualization chart 1")
    homoglyphs_detected: List[str] = Field(default=[], description="List of look-alike characters detected and normalized")
    defense_applied: bool = Field(..., description="True if homoglyph normalization defence was active")
    latency_ms: float = Field(..., description="Total inference latency in milliseconds")
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

    model_config = {
        "json_schema_extra": {
            "example": {
                "url": "http://secure-login-bank.xyz/verify-account",
                "normalized_url": "http://secure-login-bank.xyz/verify-account",
                "is_phishing": True,
                "label": "Phishing",
                "confidence": 94.5,
                "risk_level": "High",
                "reasons": [
                    "Has an unusual domain ending (.xyz)",
                    "Contains credential/security lure keywords (login, verify)",
                    "Contains excessive hyphens in domain/path"
                ],
                "signals": {
                    "url_length": 45,
                    "host_length": 21,
                    "path_length": 15,
                    "uses_ip": 0,
                    "suspicious_tld": 1,
                    "homograph_risk": 0,
                    "subdomain_count": 0,
                    "has_at_symbol": 0,
                    "dash_count": 3,
                    "digit_count": 0,
                    "digit_ratio": 0.0,
                    "entropy": 4.12,
                    "has_sensitive_words": 1,
                    "has_query": 0
                },
                "homoglyphs_detected": [],
                "defense_applied": True,
                "latency_ms": 1.25,
                "timestamp": "2026-11-06T06:00:00Z"
            }
        }
    }

class StatsResponse(BaseModel):
    """
    Session scan statistics schema for frontend chart 2.
    """
    total_scanned: int = Field(..., description="Total number of URLs evaluated in this session")
    phishing_detected: int = Field(..., description="Total number of malicious URLs detected")
    safe_detected: int = Field(..., description="Total number of safe URLs verified")
    phishing_percentage: float = Field(..., description="Percentage of submitted URLs flagged as phishing")
    average_confidence: float = Field(..., description="Mean confidence score across all checks")
    recent_checks: List[RecentCheckItem] = Field(..., description="List of the last 15 scans for historical inspection")

    model_config = {
        "json_schema_extra": {
            "example": {
                "total_scanned": 15,
                "phishing_detected": 7,
                "safe_detected": 8,
                "phishing_percentage": 46.7,
                "average_confidence": 91.2,
                "recent_checks": [
                    {"url": "https://google.com", "is_phishing": False, "confidence": 98.0, "timestamp": "2026-11-06T06:01:00Z"}
                ]
            }
        }
    }

class HealthResponse(BaseModel):
    """
    Application health status and model integrity diagnostics.
    """
    status: str = Field(..., json_schema_extra={"example": "healthy"})
    model_loaded: bool = Field(..., json_schema_extra={"example": True})
    model_sha256_verified: bool = Field(..., json_schema_extra={"example": True})
    model_sha256: str = Field(..., json_schema_extra={"example": "9452c7fe031504a8868a6690b7ac32e1ce4b8992c1ca51f9299d650c85a3afd1"})
    app_version: str = Field(..., json_schema_extra={"example": "1.0.0"})
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class ErrorResponse(BaseModel):
    """
    Standardized, consistent JSON error schema without internal stack trace leakage.
    Ensures zero internal stack traces or directory paths are leaked to external callers.
    """
    error: bool = Field(default=True, description="Always true for error responses")
    code: str = Field(..., description="Machine-readable error category", json_schema_extra={"example": "INVALID_INPUT"})
    message: str = Field(..., description="Human-friendly explanation of the error", json_schema_extra={"example": "The input URL exceeds maximum allowed length."})
    details: Optional[Any] = Field(default=None, description="Optional safe contextual details or validation errors")
    timestamp: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())
