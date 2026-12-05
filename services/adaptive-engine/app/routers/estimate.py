from fastapi import APIRouter

from ..irt.model import IrtParams
from ..irt.estimator import estimate_theta, theta_to_mesh_score, compute_mesh_score_delta
from ..models import EstimateRequest, EstimateResponse

router = APIRouter()


@router.post("/estimate", response_model=EstimateResponse)
def estimate(req: EstimateRequest) -> EstimateResponse:
    """
    Update theta estimate after a student's response.

    Combines prior responses with the latest response, runs MAP estimation,
    and returns the updated theta + MeshScore.
    """
    # Build the full response history (prior + latest)
    all_responses: list[tuple[IrtParams, bool]] = []

    for r in req.prior_responses:
        params = IrtParams(a=r.irt_params.a, b=r.irt_params.b, c=r.irt_params.c)
        all_responses.append((params, r.is_correct))

    latest_params = IrtParams(
        a=req.latest_response.irt_params.a,
        b=req.latest_response.irt_params.b,
        c=req.latest_response.irt_params.c,
    )
    all_responses.append((latest_params, req.latest_response.is_correct))

    # Run MAP estimation
    theta_hat, se = estimate_theta(all_responses, prior_theta=req.current_theta)

    # Compute MeshScore and delta
    # Count consecutive correct answers for streak bonus
    consecutive_correct = 0
    for r in reversed(req.prior_responses):
        if r.is_correct:
            consecutive_correct += 1
        else:
            break

    new_mesh_score, delta = compute_mesh_score_delta(
        theta_before=req.current_theta,
        theta_after=theta_hat,
        is_correct=req.latest_response.is_correct,
        difficulty_b=req.latest_response.irt_params.b,
        time_to_answer_ms=req.latest_response.time_to_answer_ms,
        consecutive_correct=consecutive_correct,
    )

    return EstimateResponse(
        updated_theta=round(theta_hat, 4),
        theta_standard_error=round(se, 4),
        updated_mesh_score=new_mesh_score,
        mesh_score_delta=delta,
    )
