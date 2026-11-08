import threading
from datetime import datetime, timezone
from typing import List, Dict, Any
from app.models.schemas import StatsResponse, RecentCheckItem

class SessionStatsService:
    """
    Thread-safe session statistics manager.
    Maintains aggregate scan metrics and recent scan history to power frontend Chart 2.
    """
    def __init__(self, max_history: int = 50):
        self._lock = threading.Lock()
        self._max_history = max_history
        self._total_scanned = 0
        self._phishing_count = 0
        self._safe_count = 0
        self._confidence_sum = 0.0
        self._recent_checks: List[RecentCheckItem] = []

    def record_scan(self, url: str, is_phishing: bool, confidence: float) -> None:
        """Record an individual URL scan into aggregate and history stats."""
        with self._lock:
            self._total_scanned += 1
            if is_phishing:
                self._phishing_count += 1
            else:
                self._safe_count += 1
            self._confidence_sum += confidence

            item = RecentCheckItem(
                url=url[:80] + ("..." if len(url) > 80 else ""),
                is_phishing=is_phishing,
                confidence=round(confidence, 1),
                timestamp=datetime.now(timezone.utc).strftime("%H:%M:%S")
            )
            self._recent_checks.insert(0, item)
            if len(self._recent_checks) > self._max_history:
                self._recent_checks.pop()

    def get_stats(self) -> StatsResponse:
        """Return aggregate statistics snapshot for GET /api/stats."""
        with self._lock:
            total = self._total_scanned
            phish_pct = (self._phishing_count / total * 100.0) if total > 0 else 0.0
            avg_conf = (self._confidence_sum / total) if total > 0 else 0.0

            return StatsResponse(
                total_scanned=total,
                phishing_detected=self._phishing_count,
                safe_detected=self._safe_count,
                phishing_percentage=round(phish_pct, 1),
                average_confidence=round(avg_conf, 1),
                recent_checks=list(self._recent_checks[:15])
            )

    def reset(self) -> None:
        """Reset stats (useful during testing)."""
        with self._lock:
            self._total_scanned = 0
            self._phishing_count = 0
            self._safe_count = 0
            self._confidence_sum = 0.0
            self._recent_checks.clear()

stats_service = SessionStatsService()
