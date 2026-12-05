from fastapi import APIRouter, HTTPException

from ..irt.model import IrtParams
from ..irt.selector import CandidateQuestion, select_next_question
from ..models import NextQuestionRequest, NextQuestionResponse

router = APIRouter()


@router.post("/next-question", response_model=NextQuestionResponse)
def next_question(req: NextQuestionRequest) -> NextQuestionResponse:
    """
    Select the optimal next question for the student's current ability estimate.

    Uses Maximum Fisher Information criterion for calibrated items.
    Falls back to difficulty-tier matching if no calibrated items are available.
    """
    if not req.candidate_questions:
        raise HTTPException(status_code=422, detail="No candidate questions provided")

    candidates = [
        CandidateQuestion(
            id=q.id,
            irt=IrtParams(a=q.irt.a, b=q.irt.b, c=q.irt.c),
            difficulty_tier=q.difficulty_tier,
            calibration_status=q.calibration_status,
        )
        for q in req.candidate_questions
    ]

    questions_answered = len(req.answered_question_ids)

    question_id, expected_info, reason = select_next_question(
        theta=req.current_theta,
        candidates=candidates,
        session_type=req.session_type,
        questions_answered=questions_answered,
    )

    return NextQuestionResponse(
        question_id=question_id,
        expected_information=round(expected_info, 4),
        selection_reason=reason,
    )
