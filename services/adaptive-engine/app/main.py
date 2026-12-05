"""
CogniMesh Adaptive Engine — FastAPI application.

Exposes:
  POST /estimate        — Update theta after a student response
  POST /next-question   — Select the optimal next question
  GET  /health          — Health check

This service is stateless: all state (session context, theta cache)
is managed by the calling service (session-service). The engine
only needs the current question bank context passed in the request.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers import estimate, next_question
from .models import HealthResponse

app = FastAPI(
    title="CogniMesh Adaptive Engine",
    description="IRT-based adaptive question selection and ability estimation",
    version="1.0.0",
    docs_url="/docs",
    redoc_url=None,  # Disable Redoc in favour of Swagger UI
)

# Only accept requests from session-service (internal network only in production)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3001"],  # session-service
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)

app.include_router(estimate.router)
app.include_router(next_question.router)


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse(status="ok", service="adaptive-engine")
