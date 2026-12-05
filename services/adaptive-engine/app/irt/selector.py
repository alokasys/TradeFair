"""
Next-question selection using Maximum Fisher Information (MFI) criterion.

MFI selects the question that provides the most information about the student's
ability at the current theta estimate. This maximizes the precision of theta
estimation in the fewest questions — the core of adaptive testing.

Special handling:
- Uncalibrated questions: interleaved at most once every 5 questions for shadow calibration.
  Their responses are recorded for calibration but do NOT affect MeshScore.
- Diagnostic sessions: cover full difficulty range, ignoring MFI.
"""

import random
from dataclasses import dataclass

from .model import IrtParams, fisher_information


@dataclass
class CandidateQuestion:
    id: str
    irt: IrtParams
    difficulty_tier: str  # 'easy' | 'medium' | 'hard'
    calibration_status: str  # 'uncalibrated' | 'calibrating' | 'calibrated'


def select_next_question(
    theta: float,
    candidates: list[CandidateQuestion],
    session_type: str,
    questions_answered: int,
) -> tuple[str, float, str]:
    """
    Select the best next question ID from candidates.

    Args:
        theta:             Current ability estimate.
        candidates:        Available (non-answered) questions.
        session_type:      'practice' | 'assignment' | 'diagnostic'.
        questions_answered: Number of questions already answered in this session.

    Returns:
        (question_id, expected_information, selection_reason)
        selection_reason: 'max_information' | 'tier_fallback' | 'calibration_probe' | 'diagnostic_sweep'
    """
    if not candidates:
        raise ValueError("No candidate questions available")

    calibrated = [q for q in candidates if q.calibration_status == "calibrated"]
    uncalibrated = [q for q in candidates if q.calibration_status != "calibrated"]

    # ── Diagnostic sessions: cover difficulty tiers evenly ───────
    if session_type == "diagnostic":
        question_id, info = _diagnostic_select(theta, candidates, questions_answered)
        return question_id, info, "diagnostic_sweep"

    # ── Shadow calibration probe: every 5th question ──────────────
    # Interleave one uncalibrated question for calibration data collection.
    # These questions' responses count for calibration but NOT for MeshScore.
    if uncalibrated and questions_answered > 0 and questions_answered % 5 == 0:
        probe = random.choice(uncalibrated)
        info = fisher_information(theta, probe.irt)
        return probe.id, info, "calibration_probe"

    # ── Primary: Maximum Fisher Information on calibrated items ──
    if calibrated:
        best = max(calibrated, key=lambda q: fisher_information(theta, q.irt))
        info = fisher_information(theta, best.irt)
        return best.id, info, "max_information"

    # ── Fallback: no calibrated items — use difficulty tier ───────
    # Pick question in the tier closest to current ability
    target_tier = _theta_to_tier(theta)
    tier_match = [q for q in candidates if q.difficulty_tier == target_tier]
    pool = tier_match if tier_match else candidates
    selected = random.choice(pool)
    return selected.id, 0.0, "tier_fallback"


def _diagnostic_select(
    theta: float,
    candidates: list[CandidateQuestion],
    questions_answered: int,
) -> tuple[str, float]:
    """
    For diagnostic sessions: sweep through difficulty tiers to establish
    a broad ability estimate quickly. Cycle: easy → medium → hard → medium...
    """
    tier_cycle = ["easy", "medium", "hard", "medium"]
    target_tier = tier_cycle[questions_answered % len(tier_cycle)]

    tier_match = [q for q in candidates if q.difficulty_tier == target_tier]
    pool = tier_match if tier_match else candidates

    # Within tier, use MFI for calibrated items
    calibrated_pool = [q for q in pool if q.calibration_status == "calibrated"]
    if calibrated_pool:
        best = max(calibrated_pool, key=lambda q: fisher_information(theta, q.irt))
        return best.id, fisher_information(theta, best.irt)

    selected = random.choice(pool)
    return selected.id, 0.0


def _theta_to_tier(theta: float) -> str:
    """Map theta to a difficulty tier for fallback selection."""
    if theta < -0.5:
        return "easy"
    elif theta < 0.8:
        return "medium"
    else:
        return "hard"
