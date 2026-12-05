"""
IRT (Item Response Theory) — 3-Parameter Logistic (3PL) Model.

The 3PL model describes the probability of a correct response as:

  P(θ) = c + (1 - c) / (1 + exp(-a * (θ - b)))

Where:
  θ (theta): Student ability estimate (logit scale, typically -3 to 3)
  a:         Discrimination — how well the item differentiates ability levels
             Typical range: 0.5 to 2.5; higher = more discriminating
  b:         Difficulty — the ability level at which P = (1 + c) / 2
             Typical range: -2 to 2; higher = harder item
  c:         Guessing (lower asymptote) — probability of correct despite very low ability
             Typical: 1/num_choices (e.g. 0.25 for 4-choice MC)

Fisher Information at ability θ for an item:
  I(θ) = a² * (P(θ) - c)² / ((1 - c)² * P(θ) * (1 - P(θ)))

We use Maximum Fisher Information (MFI) criterion to select the next item.
"""

import numpy as np
from dataclasses import dataclass


@dataclass(frozen=True)
class IrtParams:
    a: float  # Discrimination
    b: float  # Difficulty
    c: float  # Guessing factor


def probability(theta: float, params: IrtParams) -> float:
    """
    Compute the 3PL probability of a correct response.

    >>> round(probability(0.0, IrtParams(a=1.0, b=0.0, c=0.25)), 4)
    0.625
    >>> probability(3.0, IrtParams(a=1.0, b=0.0, c=0.0)) > 0.95
    True
    >>> probability(-3.0, IrtParams(a=1.0, b=0.0, c=0.0)) < 0.05
    True
    """
    return params.c + (1.0 - params.c) / (1.0 + np.exp(-params.a * (theta - params.b)))


def fisher_information(theta: float, params: IrtParams) -> float:
    """
    Compute Fisher Information of an item at a given ability level.
    Higher information = better discriminating power at this ability.

    Correct 3PL formula (Lord, 1980):
      I(θ) = a² * (P(θ) - c)² * Q(θ) / ((1 - c)² * P(θ))

    With c=0 this reduces to the 2PL formula: I(θ) = a² * P(θ) * Q(θ),
    which peaks at θ = b (where P = 0.5).
    """
    p = probability(theta, params)
    q = 1.0 - p

    # Guard against numerical instability at extreme probabilities
    p = np.clip(p, 1e-6, 1 - 1e-6)
    q = 1.0 - p

    numerator = (params.a ** 2) * ((p - params.c) ** 2) * q
    denominator = ((1.0 - params.c) ** 2) * p

    if denominator < 1e-10:
        return 0.0

    return float(numerator / denominator)


def log_likelihood(
    theta: float,
    responses: list[tuple[IrtParams, bool]],
) -> float:
    """
    Log-likelihood of observing the response vector given ability theta.

    L(θ) = Σ [u_i * log(P_i(θ)) + (1 - u_i) * log(1 - P_i(θ))]

    Where u_i = 1 if correct, 0 if incorrect.
    """
    total = 0.0
    for params, is_correct in responses:
        p = probability(theta, params)
        p = np.clip(p, 1e-9, 1 - 1e-9)
        if is_correct:
            total += np.log(p)
        else:
            total += np.log(1.0 - p)
    return float(total)
