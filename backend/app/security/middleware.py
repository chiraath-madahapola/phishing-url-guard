import json
from datetime import datetime, timezone
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response, JSONResponse

from app.config import settings

class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    HTTP Security Hardening.
    Injects OWASP recommended security response headers and prevents MIME-sniffing,
    clickjacking, and information leakage.
    """
    async def dispatch(self, request: Request, call_next):
        response: Response = await call_next(request)
        
        # Hardened headers matching OWASP baseline
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "geolocation=(), camera=(), microphone=()"
        
        # Configure Content-Security-Policy:
        # For documentation paths (/docs, /redoc), permit Swagger UI assets & CDNs to render.
        # For all API endpoints (/api/*), strictly enforce self-only execution.
        path = request.url.path
        if path.startswith(("/docs", "/redoc", "/openapi.json")):
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; "
                "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
                "img-src 'self' data: https://fastapi.tiangolo.com https://cdn.jsdelivr.net; "
                "frame-ancestors 'none';"
            )
        else:
            response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none';"
        
        # Remove server identification header to prevent version reconnaissance
        if "server" in response.headers:
            del response.headers["server"]
            
        return response

class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    """
    Backend Payload Size Enforcement.
    Rejects any request whose body exceeds MAX_REQUEST_BODY_BYTES (10 KB)
    to protect against buffer overflow and Denial of Service flooding.
    """
    def __init__(self, app, max_bytes: int = settings.MAX_REQUEST_BODY_BYTES):
        super().__init__(app)
        self.max_bytes = max_bytes

    async def dispatch(self, request: Request, call_next):
        if request.method in ("POST", "PUT", "PATCH"):
            content_length = request.headers.get("content-length")
            if content_length and int(content_length) > self.max_bytes:
                return JSONResponse(
                    status_code=413,
                    content={
                        "error": True,
                        "code": "PAYLOAD_TOO_LARGE",
                        "message": f"Payload size exceeds allowed maximum of {self.max_bytes} bytes.",
                        "details": {"max_bytes": self.max_bytes, "received_bytes": int(content_length)},
                        "timestamp": datetime.now(timezone.utc).isoformat()
                    }
                )

            # Defensive read for chunked/non-content-length payloads
            body = await request.body()
            if len(body) > self.max_bytes:
                return JSONResponse(
                    status_code=413,
                    content={
                        "error": True,
                        "code": "PAYLOAD_TOO_LARGE",
                        "message": f"Payload size exceeds allowed maximum of {self.max_bytes} bytes.",
                        "details": {"max_bytes": self.max_bytes, "received_bytes": len(body)},
                        "timestamp": datetime.now(timezone.utc).isoformat()
                    }
                )
        return await call_next(request)
