import logging
import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Dict, Any

from fastapi import FastAPI, Request, status, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.config import settings
from app.models.schemas import (
    URLCheckRequest,
    URLCheckResponse,
    StatsResponse,
    HealthResponse,
    ErrorResponse
)
from app.services.ml_service import ml_service
from app.services.stats_service import stats_service
from app.security.middleware import SecurityHeadersMiddleware, RequestSizeLimitMiddleware
from app.security.model_guard import ModelIntegrityError

# Configure structured logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("phishguard.main")

# Rate Limiter setup (SlowAPI sliding window)
limiter = Limiter(key_func=get_remote_address, default_limits=["120/minute"])

@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application Lifespan Event.
    Lifespan Startup: Model loaded ONCE into memory when server starts (Zero per-request I/O).
    Model Tamper Guard: Cryptographic SHA-256 hash verified before unpickling model.
    """
    logger.info("Initializing Phishing URL Guard Application...")
    try:
        ml_service.load_model()
        logger.info("Startup complete. ML model and security guards are operational.")
    except ModelIntegrityError as e:
        logger.critical(f"FATAL SECURITY VIOLATION ON STARTUP: {str(e)}")
        # Halts application initialization if model is tampered
        raise e
    except Exception as e:
        logger.critical(f"Failed to initialize ML model: {str(e)}", exc_info=True)
        raise e
    
    yield
    
    logger.info("Shutting down Phishing URL Guard Application. Releasing resources.")

# FastAPI Application Declaration with comprehensive Swagger OpenAPI metadata
app = FastAPI(
    title="Phishing URL Guard API",
    description=(
        "Full-Stack Machine Learning Security Application for Phishing URL Detection.\n\n"
        "**Key Security Architecture:**\n"
        "- Strict offline lexical feature extraction (Zero network leaks).\n"
        "- Pydantic-enforced input validation and request size bounds (10 KB limit).\n"
        "- SHA-256 streaming model tamper verification against weaponized deserialization.\n"
        "- Denial of Service (DoS/ReDoS) threadpool isolation and hard execution timeouts.\n"
        "- 3-stage Unicode homoglyph normalization against adversarial evasion attacks.\n"
        "- Zero stack trace leakage on unexpected exceptions."
    ),
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan
)

# Attach state for slowapi rate limiting
app.state.limiter = limiter
app.add_middleware(SlowAPIMiddleware)

# 1. CORS Configuration (Strict Origin Whitelisting)
# Explicitly lists allowed frontend origins - never allows wildcard '*'
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
    max_age=600
)

# 2. Custom Security Headers & Payload Size Limits (OWASP Baseline)
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestSizeLimitMiddleware, max_bytes=settings.MAX_REQUEST_BODY_BYTES)


# =====================================================================
# Standardized Error Handlers (Consistent JSON Error Contract)
# =====================================================================

@app.exception_handler(RateLimitExceeded)
async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    """Handles rate-limiting violations cleanly."""
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content=ErrorResponse(
            error=True,
            code="RATE_LIMIT_EXCEEDED",
            message=f"Too many requests. Limit exceeded: {exc.detail}",
            details={"client_ip": request.client.host if request.client else "unknown"}
        ).model_dump()
    )

@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """
    Converts Pydantic input errors into a clean, safe, consistent schema.
    Extracts field-level error messages without internal python internals.
    """
    clean_errors = []
    for err in exc.errors():
        field = " -> ".join(str(loc) for loc in err.get("loc", []))
        clean_errors.append(f"{field}: {err.get('msg', 'Invalid input')}")

    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content=ErrorResponse(
            error=True,
            code="VALIDATION_ERROR",
            message="The submitted request body failed schema validation.",
            details=clean_errors
        ).model_dump()
    )

@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    """Catches standard HTTP errors (e.g. 404 Not Found, 405 Method Not Allowed)."""
    return JSONResponse(
        status_code=exc.status_code,
        content=ErrorResponse(
            error=True,
            code=f"HTTP_{exc.status_code}",
            message=str(exc.detail),
            details=None
        ).model_dump()
    )

@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """
    CRITICAL SECURITY REQUIREMENT:
    Masks all unhandled exceptions behind a safe error response.
    Never exposes stack traces, database strings, or directory structures to the client.
    """
    logger.error(f"Unhandled internal server error: {str(exc)}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=ErrorResponse(
            error=True,
            code="INTERNAL_SERVER_ERROR",
            message="An unexpected server error occurred while processing the request.",
            details=None
        ).model_dump()
    )


# =====================================================================
# API Endpoints
# =====================================================================

@app.post(
    "/api/predict",
    response_model=URLCheckResponse,
    status_code=status.HTTP_200_OK,
    summary="Evaluate URL for Phishing Risk",
    description=(
        "Analyzes a target URL string using 17 offline lexical signals and an XGBoost classifier.\n\n"
        "Supports Unicode homoglyph normalization defense to thwart adversarial evasion attacks.\n"
        "Guards against DoS/ReDoS with threadpool execution and a 3-second hard timeout."
    ),
    responses={
        200: {"description": "URL evaluated successfully with full signal analysis"},
        413: {"model": ErrorResponse, "description": "Request body exceeds 10 KB limit"},
        422: {"model": ErrorResponse, "description": "URL fails length or character validation"},
        429: {"model": ErrorResponse, "description": "Rate limit exceeded (60 req/min)"},
        503: {"model": ErrorResponse, "description": "Inference computation timed out (DoS mitigation)"}
    }
)
@limiter.limit(settings.RATE_LIMIT_PREDICT)
async def predict_url(request: Request, payload: URLCheckRequest):
    """
    Evaluates submitted URL for phishing indicators.
    Runs CPU-bound feature extraction in an asynchronous threadpool with timeout protection.
    """
    try:
        # Hard execution timeout to prevent DoS via regex/string exploitation
        response = await asyncio.wait_for(
            asyncio.to_thread(
                ml_service.predict,
                url=payload.url,
                apply_normalization=payload.apply_normalization
            ),
            timeout=settings.PREDICTION_TIMEOUT_SECONDS
        )
        return response
    except asyncio.TimeoutError:
        logger.warning(f"Inference execution timed out for payload of length {len(payload.url)} chars.")
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content=ErrorResponse(
                error=True,
                code="SERVICE_TIMEOUT",
                message="Evaluation computation timed out. Request aborted to maintain system availability.",
                details={"max_timeout_seconds": settings.PREDICTION_TIMEOUT_SECONDS}
            ).model_dump()
        )
    except Exception as e:
        logger.error(f"Prediction failed: {str(e)}", exc_info=True)
        raise e

@app.get(
    "/api/stats",
    response_model=StatsResponse,
    status_code=status.HTTP_200_OK,
    summary="Get Session Scan Statistics",
    description=(
        "Returns aggregate metrics (total scans, safe/phishing distribution, average confidence) "
        "and a list of recent scans to power the frontend session history visualization."
    ),
    responses={
        200: {"description": "Session statistics retrieved successfully"},
        429: {"model": ErrorResponse, "description": "Rate limit exceeded"}
    }
)
@limiter.limit(settings.RATE_LIMIT_STATS)
async def get_session_stats(request: Request):
    """Returns session-wide scan aggregations and recent check history."""
    return stats_service.get_stats()

@app.get(
    "/api/health",
    response_model=HealthResponse,
    status_code=status.HTTP_200_OK,
    summary="System Health & Model Integrity Status",
    description="Reports API health, uptime, version, and the cryptographic hash of the active model."
)
async def health_check():
    """System health check and tamper verification status."""
    return HealthResponse(
        status="healthy" if ml_service.is_ready else "degraded",
        model_loaded=ml_service.is_ready,
        model_sha256_verified=bool(ml_service.model_sha256),
        model_sha256=ml_service.model_sha256 or "not_loaded",
        app_version=settings.APP_VERSION
    )
