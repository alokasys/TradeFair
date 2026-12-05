"""
Tests for Maximum Fisher Information (MFI) next-question selection.
"""

import pytest

from app.irt.model import IrtParams, fisher_information
from app.irt.selector import (
    CandidateQuestion,
    _diagnostic_select,
    _theta_to_tier,
    select_next_question,
)


def make_q(id, a=1.0, b=0.0, c=0.25, tier="medium", calibration="calibrated"):
    return CandidateQuestion(
        id=id,
        irt=IrtParams(a=a, b=b, c=c),
        difficulty_tier=tier,
        calibration_status=calibration,
    )


class TestSelectNextQuestionValidation:
    def test_raises_on_empty_candidates(self):
        with pytest.raises(ValueError, match="^No candidate questions available$"):
            select_next_question(0.0, [], "practice", 0)


class TestSelectNextQuestionDiagnostic:
    def test_returns_diagnostic_sweep_reason(self):
        candidates = [make_q("q1", tier="easy")]
        qid, info, reason = select_next_question(0.0, candidates, "diagnostic", 0)
        assert reason == "diagnostic_sweep"
        assert qid == "q1"

    def test_delegates_to_diagnostic_select_for_tier_cycle(self):
        candidates = [make_q("easy1", tier="easy"), make_q("hard1", tier="hard")]
        qid, _, reason = select_next_question(0.0, candidates, "diagnostic", 2)
        assert reason == "diagnostic_sweep"
        assert qid == "hard1"

    def test_diagnostic_takes_priority_over_calibration_probe(self):
        # questions_answered=5 would normally trigger calibration_probe, but
        # diagnostic sessions must ignore that and always sweep tiers.
        candidates = [make_q("q1", tier="easy", calibration="uncalibrated")]
        _, _, reason = select_next_question(0.0, candidates, "diagnostic", 5)
        assert reason == "diagnostic_sweep"


class TestSelectNextQuestionCalibrationProbe:
    def test_triggers_at_multiples_of_five_when_answered_positive(self):
        candidates = [
            make_q("cal1", calibration="calibrated"),
            make_q("probe1", calibration="uncalibrated"),
        ]
        qid, info, reason = select_next_question(0.0, candidates, "practice", 5)
        assert reason == "calibration_probe"
        assert qid == "probe1"
        assert info == fisher_information(0.0, candidates[1].irt)

    def test_does_not_trigger_at_zero_even_though_divisible_by_five(self):
        candidates = [
            make_q("cal1", calibration="calibrated"),
            make_q("probe1", calibration="uncalibrated"),
        ]
        _, _, reason = select_next_question(0.0, candidates, "practice", 0)
        assert reason == "max_information"

    def test_does_not_trigger_when_not_a_multiple_of_five(self):
        candidates = [
            make_q("cal1", calibration="calibrated"),
            make_q("probe1", calibration="uncalibrated"),
        ]
        _, _, reason = select_next_question(0.0, candidates, "practice", 3)
        assert reason == "max_information"

    def test_does_not_trigger_when_no_uncalibrated_candidates(self):
        candidates = [make_q("cal1", calibration="calibrated")]
        _, _, reason = select_next_question(0.0, candidates, "practice", 5)
        assert reason == "max_information"

    def test_triggers_at_ten_too(self):
        candidates = [make_q("probe1", calibration="calibrating")]
        qid, _, reason = select_next_question(0.0, candidates, "practice", 10)
        assert reason == "calibration_probe"
        assert qid == "probe1"


class TestSelectNextQuestionMaxInformation:
    def test_picks_the_calibrated_item_with_highest_information_at_theta(self):
        # Item difficulty matched to theta maximizes Fisher information.
        near = make_q("near", a=1.0, b=0.0, c=0.0)
        far = make_q("far", a=1.0, b=3.0, c=0.0)
        qid, info, reason = select_next_question(0.0, [near, far], "practice", 1)
        assert reason == "max_information"
        assert qid == "near"
        assert info == fisher_information(0.0, near.irt)

    def test_ignores_uncalibrated_items_when_calibrated_available(self):
        calibrated = make_q("cal", calibration="calibrated")
        uncalibrated = make_q("uncal", calibration="uncalibrated")
        qid, _, reason = select_next_question(1.0, [calibrated, uncalibrated], "practice", 1)
        assert reason == "max_information"
        assert qid == "cal"


class TestSelectNextQuestionTierFallback:
    def test_falls_back_to_tier_match_when_no_calibrated_items(self):
        easy = make_q("easy1", tier="easy", calibration="uncalibrated")
        hard = make_q("hard1", tier="hard", calibration="uncalibrated")
        # theta well below -0.5 maps to 'easy'
        qid, info, reason = select_next_question(-2.0, [easy, hard], "practice", 1)
        assert reason == "tier_fallback"
        assert qid == "easy1"
        assert info == 0.0

    def test_falls_back_to_full_pool_when_no_tier_match(self):
        hard = make_q("hard1", tier="hard", calibration="uncalibrated")
        # theta maps to 'easy', but no 'easy' candidate exists — must still
        # return something instead of raising or returning nothing.
        qid, info, reason = select_next_question(-2.0, [hard], "practice", 1)
        assert reason == "tier_fallback"
        assert qid == "hard1"

    def test_selects_only_from_the_real_tier_matched_pool(self, monkeypatch):
        # Pins random.choice to the first element of whatever pool it's
        # given, so we can tell whether select_next_question actually
        # narrowed the pool to the tier match (1 item: the easy one) or
        # silently fell back to the full, wrongly-ordered candidate list
        # (2 items, hard first).
        import app.irt.selector as selector_module

        monkeypatch.setattr(selector_module.random, "choice", lambda seq: seq[0])
        hard = make_q("hard1", tier="hard", calibration="uncalibrated")
        easy = make_q("easy1", tier="easy", calibration="uncalibrated")
        qid, _, reason = select_next_question(-2.0, [hard, easy], "practice", 1)
        assert reason == "tier_fallback"
        assert qid == "easy1"


class TestDiagnosticSelect:
    @pytest.mark.parametrize(
        "answered,expected_tier",
        [(0, "easy"), (1, "medium"), (2, "hard"), (3, "medium"), (4, "easy")],
    )
    def test_cycles_through_tiers(self, answered, expected_tier, monkeypatch):
        # Pins random.choice to the first element, so a wrong/mistyped tier
        # string in the cycle (which would make tier_match empty and fall
        # back to the full, differently-ordered pool) is observable instead
        # of silently returning the same single candidate either way.
        import app.irt.selector as selector_module

        monkeypatch.setattr(selector_module.random, "choice", lambda seq: seq[0])
        other_tier = "hard" if expected_tier != "hard" else "easy"
        decoy = make_q("decoy", tier=other_tier, calibration="uncalibrated")
        target = make_q("target", tier=expected_tier, calibration="uncalibrated")
        qid, _ = _diagnostic_select(0.0, [decoy, target], answered)
        assert qid == "target"

    def test_uses_max_information_within_calibrated_tier_pool(self):
        near = make_q("near", a=1.0, b=0.0, c=0.0, tier="easy", calibration="calibrated")
        far = make_q("far", a=1.0, b=3.0, c=0.0, tier="easy", calibration="calibrated")
        qid, info = _diagnostic_select(0.0, [near, far], 0)
        assert qid == "near"
        assert info == fisher_information(0.0, near.irt)

    def test_falls_back_to_full_pool_when_tier_has_no_candidates(self):
        q = make_q("only", tier="hard", calibration="uncalibrated")
        # answered=0 -> target tier 'easy', but only a 'hard' candidate exists
        qid, info = _diagnostic_select(0.0, [q], 0)
        assert qid == "only"
        assert info == 0.0

    def test_random_choice_when_tier_pool_has_no_calibrated_items(self):
        q = make_q("uncal_only", tier="easy", calibration="uncalibrated")
        qid, info = _diagnostic_select(0.0, [q], 0)
        assert qid == "uncal_only"
        assert info == 0.0


class TestThetaToTier:
    def test_below_negative_half_is_easy(self):
        assert _theta_to_tier(-0.51) == "easy"
        assert _theta_to_tier(-3.0) == "easy"

    def test_negative_half_boundary_is_medium_not_easy(self):
        assert _theta_to_tier(-0.5) == "medium"

    def test_between_boundaries_is_medium(self):
        assert _theta_to_tier(0.0) == "medium"
        assert _theta_to_tier(0.79) == "medium"

    def test_eight_tenths_boundary_is_hard_not_medium(self):
        assert _theta_to_tier(0.8) == "hard"

    def test_above_eight_tenths_is_hard(self):
        assert _theta_to_tier(3.0) == "hard"
