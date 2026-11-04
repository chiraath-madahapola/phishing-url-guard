import os
from typing import List
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    """
    Application configuration loaded from environment variables with safe defaults.
    Ensures zero secret leakage and strict CORS policies.
    """
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "Phishing URL Guard API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "production")
    DEBUG: bool = False

    # Security: Strict CORS whitelist (never allow wildcard in production)
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",  # Vite React default
        "http://localhost:3000",  # Create React App default
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000"
    ]

    # Security: Maximum request body size (10 KB is generous for URL inspection)
    MAX_REQUEST_BODY_BYTES: int = 10 * 1024  # 10 KB

    # Security: Regex / processing timeout in seconds to prevent ReDoS / DoS
    PREDICTION_TIMEOUT_SECONDS: float = 3.0

    # Model file configuration
    BASE_DIR: str = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    MODEL_PATH: str = os.path.join(BASE_DIR, "models", "classifier_xgboost.pkl")
    MODEL_HASH_FILE: str = os.path.join(BASE_DIR, "models", "model_sha256.txt")
    
    # Expected SHA-256 hash for tamper detection (Unsafe Model Loading Defence)
    EXPECTED_MODEL_SHA256: str = "9452c7fe031504a8868a6690b7ac32e1ce4b8992c1ca51f9299d650c85a3afd1"

    # Rate limiting configuration
    RATE_LIMIT_PREDICT: str = "60/minute"
    RATE_LIMIT_STATS: str = "120/minute"

settings = Settings()
