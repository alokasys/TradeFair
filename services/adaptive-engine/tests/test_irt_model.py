"""
Tests for the IRT 3PL model and MAP estimator.

These tests verify the mathematical properties of the model.
If these fail, the entire adaptive loop is broken.
"""

import pytest
from app.irt.model import IrtParams, probability, fisher_information, log_likelihood
from app.irt.estimator import estimate_theta, theta_to_mesh_score


class TestProbability:
    def test_at_difficulty_level(self):
        """At θ = b, P should equal (1 + c) / 2."""
        params = IrtParams(a=1.0, b=1.0, c=0.25)
        expected = (1 + 0.25) / 2
        assert abs(probability(1.0, params) - expected) < 0.001

    def test_high_ability_approaches_1(self):
        """Very high ability should give near-certain correct response."""
        params = IrtParams(a=2.0, b=0.0, c=0.0)
        assert probability(4.0, params) > 0.98

    def test_low_ability_approaches_guessing(self):
        """Very low ability should give probability near the guessing parameter."""
        params = IrtParams(a=2.0, b=0.0, c=0.25)
        p = probability(-4.0, params)
        assert abs(p - 0.25) < 0.01

    def test_monotonically_increasing(self):
        """Probability must increase monotonically with ability."""
        params = IrtParams(a=1.0, b=0.0, c=0.2)
        thetas = [-3, -2, -1, 0, 1, 2, 3]
        probs = [probability(t, params) for t in thetas]
        assert all(probs[i] < probs[i + 1] for i in range(len(probs) - 1))

    def test_discrimination_effect(self):
        """Higher discrimination should produce steeper probability curve."""
        low_a = IrtParams(a=0.5, b=0.0, c=0.0)
        high_a = IrtParams(a=2.0, b=0.0, c=0.0)
        # At theta=1, higher discrimination → higher probability
        assert probability(1.0, high_a) > probability(1.0, low_a)


class TestFisherInformationExactValues:
    def test_exact_value_at_generic_point(self):
        params = IrtParams(a=1.5, b=0.5, c=0.2)
        assert fisher_information(1.0, params) == pytest.approx(0.35835591877047557, rel=1e-12)

    def test_lower_probability_clip_engages_for_extreme_negative_theta(self):
        # c=0 lets raw probability underflow toward 0, well below the 1e-6
        # clip floor -- this exercises the clip itself, not just its absence.
        params = IrtParams(a=1.0, b=0.0, c=0.0)
        assert fisher_information(-50.0, params) == pytest.approx(9.999990000000001e-07, rel=1e-9)

    def test_upper_probability_clip_engages_for_extreme_positive_theta(self):
        params = IrtParams(a=1.0, b=0.0, c=0.0)
        assert fisher_information(50.0, params) == pytest.approx(9.999990000287556e-07, rel=1e-9)

    def test_zero_when_denominator_degenerates(self):
        # c=1.0 makes (1 - c) == 0, so the denominator-guard branch must
        # return 0.0 rather than dividing by (near-)zero.
        params = IrtParams(a=1.0, b=0.0, c=1.0)
        assert fisher_information(0.0, params) == 0.0


class TestFisherInformation:
    def test_peaks_near_difficulty(self):
        """Fisher Information peaks near the item's difficulty level."""
        params = IrtParams(a=1.0, b=0.5, c=0.0)
        info_at_b = fisher_information(0.5, params)
        info_below = fisher_information(-1.0, params)
        info_above = fisher_information(2.0, params)
        assert info_at_b > info_below
        assert info_at_b > info_above

    def test_non_negative(self):
        """Fisher Information is always non-negative."""
        params = IrtParams(a=1.0, b=0.0, c=0.25)
        for theta in [-3, -1, 0, 1, 3]:
            assert fisher_information(theta, params) >= 0

    def test_higher_discrimination_more_information(self):
        """More discriminating items provide more information."""
        low_a = IrtParams(a=0.5, b=0.0, c=0.0)
        high_a = IrtParams(a=2.0, b=0.0, c=0.0)
        assert fisher_information(0.0, high_a) > fisher_information(0.0, low_a)


class TestLogLikelihood:
    def test_empty_responses_is_zero(self):
        assert log_likelihood(0.0, []) == 0.0

    def test_accumulates_across_multiple_responses(self):
        # A regression/golden value: if the accumulator drops the `+=` and
        # only keeps the last term, or the initial total isn't 0.0, this
        # two-response case will no longer match.
        p1 = IrtParams(a=1.0, b=0.0, c=0.25)
        p2 = IrtParams(a=1.5, b=-0.5, c=0.1)
        result = log_likelihood(0.5, [(p1, True), (p2, False)])
        assert result == pytest.approx(-2.139670133645819, rel=1e-12)

    def test_lower_probability_clip_engages_for_extreme_theta(self):
        params = IrtParams(a=1.0, b=0.0, c=0.0)
        result = log_likelihood(-50.0, [(params, True)])
        assert result == pytest.approx(-20.72326583694641, rel=1e-9)

    def test_upper_probability_clip_engages_for_extreme_theta(self):
        params = IrtParams(a=1.0, b=0.0, c=0.0)
        result = log_likelihood(50.0, [(params, False)])
        assert result == pytest.approx(-20.723265865228342, rel=1e-9)


class TestMapEstimator:
    def test_no_responses_returns_prior(self):
        """With no responses, estimate should return the prior."""
        theta, se = estimate_theta([], prior_theta=0.5)
        assert theta == 0.5
        assert se == 1.0

    def test_no_responses_uses_zero_as_the_default_prior(self):
        theta, se = estimate_theta([])
        assert theta == 0.0
        assert se == 1.0

    def test_golden_value_for_mixed_responses_and_prior(self):
        # Regression/golden value pinning the MAP objective's exact shape
        # (the -0.5 * ((theta - prior_theta) / SD) ** 2 log-prior term and
        # its combination with log-likelihood) -- any change to that math
        # shifts where the numerical optimizer converges.
        p1 = IrtParams(a=1.0, b=0.0, c=0.25)
        p2 = IrtParams(a=1.2, b=0.5, c=0.2)
        responses = [(p1, True), (p1, True), (p2, False), (p1, True)]
        theta, se = estimate_theta(responses, prior_theta=0.3)
        assert theta == pytest.approx(0.46374479390457174, rel=1e-9)
        assert se == pytest.approx(0.7671971950477829, rel=1e-9)

    def test_all_correct_increases_theta(self):
        """All correct responses should increase theta estimate."""
        params = IrtParams(a=1.0, b=0.0, c=0.25)
        responses = [(params, True)] * 5
        theta, _ = estimate_theta(responses, prior_theta=0.0)
        assert theta > 0.0

    def test_all_incorrect_decreases_theta(self):
        """All incorrect responses should decrease theta estimate."""
        params = IrtParams(a=1.0, b=0.0, c=0.25)
        responses = [(params, False)] * 5
        theta, _ = estimate_theta(responses, prior_theta=0.0)
        assert theta < 0.0

    def test_more_data_reduces_standard_error(self):
        """More responses should reduce the standard error."""
        params = IrtParams(a=1.0, b=0.0, c=0.25)
        responses_few = [(params, True)] * 2
        responses_many = [(params, True)] * 10
        _, se_few = estimate_theta(responses_few)
        _, se_many = estimate_theta(responses_many)
        assert se_many < se_few

    def test_within_bounds(self):
        """Theta estimate must always be within [-4, 4]."""
        params = IrtParams(a=1.0, b=0.0, c=0.0)
        extreme_correct = [(params, True)] * 50
        extreme_wrong = [(params, False)] * 50
        theta_high, _ = estimate_theta(extreme_correct)
        theta_low, _ = estimate_theta(extreme_wrong)
        assert -4.0 <= theta_low <= theta_high <= 4.0

    def test_mixed_responses_converge(self):
        """Mixed responses from average student should converge near 0."""
        params = IrtParams(a=1.0, b=0.0, c=0.0)
        # 50/50 correct at b=0 → theta should be near 0
        responses = [(params, True), (params, False)] * 8
        theta, se = estimate_theta(responses, prior_theta=0.0)
        assert abs(theta) < 0.5
        assert se < 0.8


class TestMeshScore:
    def test_exact_value_at_theta_one(self):
        # Pins the k=1.5 steepness constant and the *100/round/clip chain;
        # a loose range assertion at theta=0 can't distinguish these.
        assert theta_to_mesh_score(1.0) == 82

    def test_zero_theta_maps_to_mid_score(self):
        """Theta of 0 (average ability) should map to approximately 50."""
        score = theta_to_mesh_score(0.0)
        assert 40 <= score <= 60

    def test_high_theta_maps_to_high_score(self):
        """High theta should map to high MeshScore."""
        score = theta_to_mesh_score(3.0)
        assert score >= 95

    def test_very_low_theta_maps_to_low_score(self):
        """Very low theta should map to low MeshScore."""
        score = theta_to_mesh_score(-3.0)
        assert score <= 15

    def test_score_within_bounds(self):
        """MeshScore must always be within [0, 100]."""
        for theta in [-4, -3, -2, -1, 0, 1, 2, 3, 4]:
            score = theta_to_mesh_score(theta)
            assert 0 <= score <= 100

    def test_monotonically_increasing(self):
        """Higher theta should always produce higher or equal MeshScore."""
        thetas = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
        scores = [theta_to_mesh_score(t) for t in thetas]
        assert all(scores[i] <= scores[i + 1] for i in range(len(scores) - 1))
