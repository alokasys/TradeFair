"""
MAP (Maximum A Posteriori) theta estimation.

MAP adds a prior distribution over theta to stabilize estimates
when there are few responses. We use a standard normal prior N(0, 1),
which reflects that most students are near average ability.

The MAP estimate maximizes:
  log P(θ | responses) = log L(θ | responses) + log P(θ)

Where log P(θ) = -θ²/2 for N(0, 1) prior (dropping constants).

We use scipy.optimize.minimize_scalar for a fast 1D optimization.
Bounded to [-4, 4] logits — covers the full K-5 ability range.
"""

import numpy as np
from scipy.optimize import minimize_scalar

from .model import IrtParams, log_likelihood, fisher_information

THETA_MIN = -4.0
THETA_MAX = 4.0
THETA_PRIOR_MEAN = 0.0
THETA_PRIOR_SD = 1.0


def estimate_theta(
    responses: list[tuple[IrtParams, bool]],
    prior_theta: float = 0.0,
) -> tuple[float, float]:
    """
    Compute the MAP theta estimate given observed responses.

    Args:
        responses: List of (IrtParams, is_correct) tuples.
        prior_theta: Starting point — use the student's last known theta.

    Returns:
        (theta_estimate, standard_error)
        - theta_estimate: MAP point estimate
        - standard_error: Estimated SE based on total Fisher information
    """
    if not responses:
        return prior_theta, 1.0  # No data — return prior with high uncertainty

    def neg_map_objective(theta: float) -> float:
        """
        Negative MAP objective (we minimize, so negate).
        MAP = log-likelihood + log-prior
        Prior: N(prior_theta, THETA_PRIOR_SD)
        """
        ll = log_likelihood(theta, responses)
        # Log of normal prior
        log_prior = -0.5 * ((theta - prior_theta) / THETA_PRIOR_SD) ** 2
        return -(ll + log_prior)

    result = minimize_scalar(
        neg_map_objective,
        bounds=(THETA_MIN, THETA_MAX),
        method="bounded",
        options={"xatol": 1e-4, "maxiter": 500},
    )

    theta_hat = float(result.x)

    # Estimate standard error from total Fisher information
    total_info = sum(fisher_information(theta_hat, params) for params, _ in responses)
    # Add prior information (1/variance of prior = 1)
    total_info += 1.0 / (THETA_PRIOR_SD ** 2)

    se = 1.0 / np.sqrt(max(total_info, 1e-6))

    return theta_hat, float(se)


def theta_to_mesh_score(theta: float) -> int:
    """
    Map an IRT theta estimate to the MeshScore (0-100) scale.

    Uses a simple logistic function centred at theta=0 (average ability):
      - theta = -3.0  →  MeshScore ≈  1   (well below grade level)
      - theta =  0.0  →  MeshScore = 50   (at grade level)
      - theta =  1.5  →  MeshScore ≈ 91   (approaching mastery)
      - theta =  3.0  →  MeshScore ≈ 99   (mastery)

    k=1.5 gives a steep enough curve that mastery feels earned
    while keeping the score readable across the full theta range.
    """
    scaled = 1.0 / (1.0 + np.exp(-1.5 * theta))
    return int(np.clip(round(scaled * 100), 0, 100))


def compute_mesh_score_delta(
    theta_before: float,
    theta_after: float,
    is_correct: bool,
    difficulty_b: float,
    time_to_answer_ms: int,
    consecutive_correct: int,
) -> tuple[int, int]:
    """
    Compute the new MeshScore and delta.

    The delta has two components:
    1. Theta-driven change (from IRT update)
    2. Engagement bonuses (streak, speed) — smaller secondary effect

    Returns:
        (new_mesh_score, delta)
    """
    base_score = theta_to_mesh_score(theta_after)

    # Speed bonus: fast correct answers get a small boost (max +3 points)
    # Only applies to correct answers; no penalty for slow responses
    speed_bonus = 0
    if is_correct and time_to_answer_ms < 5000:
        # Linear scale: 0ms → +3, 5000ms → 0
        speed_bonus = int(3 * max(0.0, 1.0 - time_to_answer_ms / 5000.0))

    # Streak multiplier: consecutive correct answers amplify the delta
    streak_bonus = 0
    if is_correct and consecutive_correct >= 3:
        streak_bonus = min(5, consecutive_correct - 2)

    new_score_before_floor = base_score + speed_bonus + streak_bonus
    new_score = int(np.clip(new_score_before_floor, 0, 100))

    delta = new_score - theta_to_mesh_score(theta_before)
    return new_score, delta
