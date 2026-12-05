"""
Pydantic request/response models for the adaptive engine API.

The caller (session-service, TypeScript) sends and expects camelCase JSON —
see packages/shared-types/src/adaptive.ts, the source of truth for this
contract. CamelModel's alias_generator maps every field to its camelCase
form for both parsing and (FastAPI's default response_model_by_alias)
serialization, while populate_by_name still allows constructing these
models with the Python-idiomatic snake_case kwarg names internally.
"""

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class CamelModel(BaseModel):
    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


class IrtParamsModel(CamelModel):
    a: float = Field(default=1.0, ge=0.1, le=3.0, description="Discrimination")
    b: float = Field(default=0.0, ge=-4.0, le=4.0, description="Difficulty")
    c: float = Field(default=0.25, ge=0.0, le=0.5, description="Guessing factor")


class ResponseRecord(CamelModel):
    question_id: str
    is_correct: bool
    time_to_answer_ms: int = Field(ge=0)
    irt_params: IrtParamsModel


# ─── /estimate ────────────────────────────────────────────────

class EstimateRequest(CamelModel):
    skill_id: str
    current_theta: float = Field(default=0.0, ge=-4.0, le=4.0)
    prior_responses: list[ResponseRecord] = Field(default_factory=list)
    latest_response: ResponseRecord


class EstimateResponse(CamelModel):
    updated_theta: float
    theta_standard_error: float
    updated_mesh_score: int
    mesh_score_delta: int


# ─── /next-question ───────────────────────────────────────────

class CandidateQuestionModel(CamelModel):
    id: str
    irt: IrtParamsModel
    difficulty_tier: str = Field(pattern="^(easy|medium|hard)$")
    calibration_status: str = Field(pattern="^(uncalibrated|calibrating|calibrated)$")


class NextQuestionRequest(CamelModel):
    skill_id: str
    current_theta: float = Field(default=0.0, ge=-4.0, le=4.0)
    answered_question_ids: list[str] = Field(default_factory=list)
    session_type: str = Field(pattern="^(practice|assignment|diagnostic)$")
    candidate_questions: list[CandidateQuestionModel]


class NextQuestionResponse(CamelModel):
    question_id: str
    expected_information: float
    selection_reason: str


# ─── /health ──────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    service: str
