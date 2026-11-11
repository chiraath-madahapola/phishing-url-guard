import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.config import settings
from app.services.stats_service import stats_service
from app.security.model_guard import verify_model_integrity, ModelIntegrityError

@pytest.fixture(scope="session")
def client():
    """Create test client with lifecycle initialization (model loading & hash verification)."""
    with TestClient(app) as test_client:
        yield test_client

def test_health_check_endpoint(client):
    """Verify GET /api/health reports system readiness and verified SHA-256 hash."""
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["model_loaded"] is True
    assert data["model_sha256_verified"] is True
    assert data["model_sha256"] == settings.EXPECTED_MODEL_SHA256

def test_security_headers_present(client):
    """Verify security headers are injected into HTTP responses."""
    response = client.get("/api/health")
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("X-Frame-Options") == "DENY"
    assert response.headers.get("X-XSS-Protection") == "1; mode=block"
    assert "server" not in response.headers  # Header leakage removed

def test_predict_safe_url(client):
    """Verify POST /api/predict correctly identifies a known legitimate institutional domain."""
    payload = {"url": "https://www.swinburne.edu.au/courses", "apply_normalization": True}
    response = client.post("/api/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["is_phishing"] is False
    assert data["label"] == "Safe"
    assert data["risk_level"] == "Low"
    assert "signals" in data
    assert data["signals"]["uses_ip"] == 0

def test_predict_phishing_url(client):
    """Verify POST /api/predict flags high-risk phishing archetypes (IP address + lure + bad TLD)."""
    payload = {"url": "http://192.168.1.1/paypa1-account-login.xyz", "apply_normalization": True}
    response = client.post("/api/predict", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["is_phishing"] is True
    assert data["label"] == "Phishing"
    assert data["risk_level"] == "High"
    assert len(data["reasons"]) >= 2

def test_input_validation_empty_url(client):
    """Verify 422 Unprocessable Entity with standard error format on empty input."""
    response = client.post("/api/predict", json={"url": "   "})
    assert response.status_code == 422
    data = response.json()
    assert data["error"] is True
    assert data["code"] == "VALIDATION_ERROR"
    assert "details" in data

def test_input_validation_oversized_url(client):
    """Verify 422 Unprocessable Entity on URL exceeding 2048 character boundary."""
    huge_url = "https://example.com/" + ("a" * 2100)
    response = client.post("/api/predict", json={"url": huge_url})
    assert response.status_code == 422
    data = response.json()
    assert data["error"] is True
    assert data["code"] == "VALIDATION_ERROR"

def test_payload_size_limit_middleware(client):
    """Verify 413 Payload Too Large on requests exceeding 10 KB."""
    oversized_body = "x" * (12 * 1024)  # 12 KB
    response = client.post(
        "/api/predict",
        content=oversized_body,
        headers={"Content-Type": "application/json"}
    )
    assert response.status_code == 413
    data = response.json()
    assert data["error"] is True
    assert data["code"] == "PAYLOAD_TOO_LARGE"

def test_stats_endpoint(client):
    """Verify GET /api/stats reports aggregate session metrics for frontend chart 2."""
    response = client.get("/api/stats")
    assert response.status_code == 200
    data = response.json()
    assert data["total_scanned"] >= 2
    assert "phishing_percentage" in data
    assert "recent_checks" in data
    assert len(data["recent_checks"]) > 0

def test_model_tamper_guard():
    """Verify Tamper Guard raises ModelIntegrityError if hash changes."""
    fake_hash = "0000000000000000000000000000000000000000000000000000000000000000"
    with pytest.raises(ModelIntegrityError):
        verify_model_integrity(settings.MODEL_PATH, fake_hash)

def test_section_2_8_homoglyph_defence(client):
    """
    Verify Adversarial Cyrillic look-alike character ('а' in pаypal)
    is caught and neutralized when normalization defence is active.
    """
    # Adversarial URL with Cyrillic 'а' (\u0430)
    evasion_url = "http://p\u0430yp\u0430l-security-update.com/login"
    
    # 1. With defence active
    res_defended = client.post("/api/predict", json={"url": evasion_url, "apply_normalization": True})
    assert res_defended.status_code == 200
    data = res_defended.json()
    assert data["defense_applied"] is True
    assert len(data["homoglyphs_detected"]) > 0
    assert "paypal" in data["normalized_url"]
    assert data["is_phishing"] is True
