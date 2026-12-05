"""
Tests for compute_mesh_score_delta: the MeshScore update after each answer.
"""

from app.irt.estimator import compute_mesh_score_delta, theta_to_mesh_score


class TestBaseScoreAndDelta:
    def test_new_score_matches_theta_after_when_no_bonuses_apply(self):
        new_score, delta = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=False,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=0,
        )
        assert new_score == theta_to_mesh_score(0.0)
        assert delta == 0

    def test_delta_is_difference_between_before_and_after_scores(self):
        new_score, delta = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=1.0,
            is_correct=False,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=0,
        )
        expected_before = theta_to_mesh_score(0.0)
        expected_after = theta_to_mesh_score(1.0)
        assert new_score == expected_after
        assert delta == expected_after - expected_before

    def test_delta_can_be_negative(self):
        _, delta = compute_mesh_score_delta(
            theta_before=1.0,
            theta_after=-1.0,
            is_correct=False,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=0,
        )
        assert delta < 0


class TestSpeedBonus:
    def test_instant_correct_answer_gets_max_speed_bonus_of_three(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=0,
            consecutive_correct=0,
        )
        assert new_score == theta_to_mesh_score(0.0) + 3

    def test_no_speed_bonus_at_five_seconds_or_slower(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=5000,
            consecutive_correct=0,
        )
        assert new_score == theta_to_mesh_score(0.0)

    def test_no_speed_bonus_when_answer_is_incorrect_even_if_fast(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=False,
            difficulty_b=0.0,
            time_to_answer_ms=0,
            consecutive_correct=0,
        )
        assert new_score == theta_to_mesh_score(0.0)

    def test_partial_speed_bonus_scales_linearly(self):
        # 2000ms -> 3 * (1 - 2000/5000) = 1.8 -> int() truncates to 1
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=2000,
            consecutive_correct=0,
        )
        assert new_score == theta_to_mesh_score(0.0) + 1

    def test_partial_speed_bonus_uses_5000_as_the_scale_denominator(self):
        # At t=1667, 3*(1 - 1667/5000) truncates to 1, but 3*(1 - 1667/5001)
        # truncates to 2 -- distinguishes the denominator from a near-miss.
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=1667,
            consecutive_correct=0,
        )
        assert new_score == theta_to_mesh_score(0.0) + 1

    def test_speed_bonus_never_negative_for_very_slow_answers(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=999_999,
            consecutive_correct=0,
        )
        assert new_score == theta_to_mesh_score(0.0)


class TestStreakBonus:
    def test_no_streak_bonus_below_three_consecutive(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=2,
        )
        assert new_score == theta_to_mesh_score(0.0)

    def test_streak_bonus_starts_at_exactly_three(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=3,
        )
        assert new_score == theta_to_mesh_score(0.0) + 1

    def test_streak_bonus_grows_with_more_consecutive_correct(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=5,
        )
        assert new_score == theta_to_mesh_score(0.0) + 3

    def test_streak_bonus_caps_at_five(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=7,
        )
        assert new_score == theta_to_mesh_score(0.0) + 5

    def test_streak_bonus_stays_capped_beyond_seven(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=20,
        )
        assert new_score == theta_to_mesh_score(0.0) + 5

    def test_no_streak_bonus_when_incorrect_regardless_of_streak_count(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=False,
            difficulty_b=0.0,
            time_to_answer_ms=10_000,
            consecutive_correct=10,
        )
        assert new_score == theta_to_mesh_score(0.0)


class TestScoreClipping:
    def test_combined_bonuses_are_clipped_at_one_hundred(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=4.0,  # near-max base score
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=0,  # +3
            consecutive_correct=10,  # +5
        )
        assert new_score == 100

    def test_combined_bonuses_add_up_when_not_clipped(self):
        new_score, _ = compute_mesh_score_delta(
            theta_before=0.0,
            theta_after=0.0,
            is_correct=True,
            difficulty_b=0.0,
            time_to_answer_ms=0,  # +3
            consecutive_correct=5,  # +3
        )
        assert new_score == theta_to_mesh_score(0.0) + 6
