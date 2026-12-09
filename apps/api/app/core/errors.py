import logging

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

logger = logging.getLogger("prismora")


class ServiceError(Exception):
    """Domain error raised by services; mapped to a safe JSON response."""

    def __init__(self, status_code: int, message: str, extra: dict | None = None) -> None:
        super().__init__(message)
        self.extra = extra or {}
        self.status_code = status_code
        self.message = message


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(ServiceError)
    async def _service_error(_: Request, exc: ServiceError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.message, **exc.extra})

    @app.exception_handler(Exception)
    async def _unhandled(_: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled error", exc_info=exc)  # full trace stays server-side
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})