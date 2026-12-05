'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';
import { getMe, getStudentIdOverride } from '@/lib/auth';

interface EarnedBadge {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  earnedAt: string;
}

interface AllBadge {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  triggerType: string;
  triggerValue: number | null;
}

interface Stats {
  xpTotal: number;
  skillsMastered: number;
  sessionsCompleted: number;
  streakDays: number;
}

// skill_mastered is green everywhere else in the app (the subjects page's
// "Mastered" status pill, the progress page's mastery legend and stat
// card) — keep it green here too instead of the violet it had before,
// which disagreed with every other "mastered" indicator in the app.
const TRIGGER_CONFIG: Record<string, { emoji: string; bg: string; border: string; color: string }> = {
  skill_mastered:     { emoji: '⭐', bg: 'bg-[#ECFDF5]', border: 'border-[#6EE7B7]', color: 'text-[#065F46]' },
  sessions_completed: { emoji: '🎯', bg: 'bg-[#EDE9FE]', border: 'border-[#C4B5FD]', color: 'text-[#4C1D95]' },
  streak_days:        { emoji: '🔥', bg: 'bg-[#FFF7ED]', border: 'border-[#FDBA74]', color: 'text-[#9A3412]' },
  xp_milestone:       { emoji: '⚡', bg: 'bg-[#FEF3C7]', border: 'border-[#FDE68A]', color: 'text-[#92400E]' },
};
const DEFAULT_TRIGGER = { emoji: '🏆', bg: 'bg-[#EDE9FE]', border: 'border-[#C4B5FD]', color: 'text-[#4C1D95]' };

function getGoalProgress(badge: AllBadge, stats: Stats) {
  const target = badge.triggerValue ?? 1;
  let current = 0;
  switch (badge.triggerType) {
    case 'skill_mastered':     current = stats.skillsMastered; break;
    case 'sessions_completed': current = stats.sessionsCompleted; break;
    case 'streak_days':        current = stats.streakDays; break;
    case 'xp_milestone':       current = stats.xpTotal; break;
  }
  return { current, target, percent: Math.min(100, Math.round((current / target) * 100)) };
}

export default function AwardsPage() {
  const [allBadges, setAllBadges]     = useState<AllBadge[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<EarnedBadge[]>([]);
  const [stats, setStats]             = useState<Stats | null>(null);
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    getMe().then((me) => {
      const promises: Promise<void>[] = [
        api.gamification.badges().then((b) => setAllBadges(b)).catch(() => {}),
      ];
      const studentId = me?.studentId ?? getStudentIdOverride();
      if (studentId) {
        promises.push(
          api.gamification.earnedBadges(studentId).then((b) => setEarnedBadges(b)).catch(() => {}),
          api.gamification.stats(studentId).then((s) => setStats(s)).catch(() => {}),
        );
      }
      Promise.all(promises).finally(() => setLoading(false));
    });
  }, []);

  const earnedIds     = new Set(earnedBadges.map((b) => b.id));
  const recentlyEarned = earnedBadges.slice(0, 3);
  const nextGoal      = allBadges.find((b) => !earnedIds.has(b.id));
  const nextGoalProgress = nextGoal && stats ? getGoalProgress(nextGoal, stats) : { current: 0, target: 0, percent: 0 };

  return (
    <AppLayout>
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">

        {/* ── Hero banner ── */}
        <section className="rounded-3xl p-7 md:p-9 relative overflow-hidden bg-student-gradient text-white shadow-brand-glow">
          <div className="orb absolute -top-12 -right-12 w-40 h-40 bg-white opacity-10" />
          <div className="orb absolute -bottom-6 left-1/4 w-32 h-32 bg-yellow-300 opacity-20" />
          <div className="relative z-10">
            <div className="text-5xl mb-3">🏆</div>
            <h1 className="font-nunito font-extrabold text-3xl md:text-4xl text-white mb-3">
              Your Trophy Room
            </h1>
            <div className="flex flex-wrap gap-2">
              {[
                { emoji: '⚡', value: `${stats?.xpTotal?.toLocaleString() ?? 0} XP` },
                { emoji: '🔥', value: `${stats?.streakDays ?? 0} Day Streak` },
                { emoji: '🏅', value: `${earnedBadges.length} Badges` },
              ].map(({ emoji, value }) => (
                <span key={value} className="inline-flex items-center gap-1.5 bg-white/20 text-white text-sm font-nunito font-bold px-3 py-1.5 rounded-full">
                  {emoji} {value}
                </span>
              ))}
            </div>
          </div>
        </section>

        {loading ? (
          <div className="s-card p-10 text-center">
            <div className="text-4xl mb-3 animate-bounce">⏳</div>
            <p className="font-nunito font-bold text-student-muted">Loading awards…</p>
          </div>
        ) : (
          <>
            {/* ── Recently earned + Next goal ── */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

              {/* Recently earned */}
              <div className="md:col-span-2 s-card p-5 space-y-4">
                <h2 className="font-nunito font-extrabold text-lg text-student-text">Recently Earned 🎉</h2>
                {recentlyEarned.length === 0 ? (
                  <p className="font-nunito text-student-muted text-sm py-4 text-center">Complete sessions to earn badges!</p>
                ) : (
                  <div className="space-y-3">
                    {recentlyEarned.map((badge) => {
                      const allBadge = allBadges.find((b) => b.id === badge.id);
                      const cfg = TRIGGER_CONFIG[allBadge?.triggerType ?? ''] ?? DEFAULT_TRIGGER;
                      return (
                        <div key={badge.id} className={`flex items-center gap-4 p-3.5 ${cfg.bg} border ${cfg.border} rounded-xl animate-slide-up`}>
                          <div className={`w-12 h-12 rounded-xl bg-white/60 flex items-center justify-center text-2xl shrink-0`}>
                            {cfg.emoji}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-nunito font-extrabold text-sm text-student-text">{badge.name}</p>
                            <p className="font-nunito text-xs text-student-muted mt-0.5">{badge.description}</p>
                          </div>
                          <span className="text-success font-nunito font-bold text-xs bg-success-light border border-success-border rounded-full px-2 py-0.5">
                            ✅ Earned
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Next goal */}
              <div className="s-card p-5 flex flex-col gap-4">
                <h2 className="font-nunito font-extrabold text-lg text-student-text">Next Goal 🎯</h2>
                {nextGoal ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
                    {(() => {
                      const cfg = TRIGGER_CONFIG[nextGoal.triggerType] ?? DEFAULT_TRIGGER;
                      return (
                        <>
                          <div className={`w-20 h-20 rounded-2xl ${cfg.bg} border-2 ${cfg.border} flex items-center justify-center text-4xl`}>
                            {cfg.emoji}
                          </div>
                          <div>
                            <p className="font-nunito font-extrabold text-base text-student-text">{nextGoal.name}</p>
                            <p className="font-nunito text-xs text-student-muted mt-1">{nextGoal.description}</p>
                          </div>
                          <div className="w-full">
                            <div className="flex justify-between font-nunito text-xs font-bold text-student-muted mb-2">
                              <span>Progress</span>
                              <span>{nextGoalProgress.current}/{nextGoalProgress.target}</span>
                            </div>
                            <div className="progress-bar-track">
                              <div
                                className="progress-bar-fill bg-student-gradient"
                                style={{ width: `${nextGoalProgress.percent}%` }}
                              />
                            </div>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center gap-3">
                    <span className="text-5xl">🌟</span>
                    <p className="font-nunito font-bold text-student-muted text-sm text-center">All badges earned! You&apos;re a champion!</p>
                  </div>
                )}
              </div>
            </div>

            {/* ── Badge gallery ── */}
            <section>
              <h2 className="font-nunito font-extrabold text-xl text-student-text mb-5">Badge Gallery</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {allBadges.map((badge) => {
                  const earned = earnedIds.has(badge.id);
                  const cfg    = TRIGGER_CONFIG[badge.triggerType] ?? DEFAULT_TRIGGER;
                  return (
                    <div
                      key={badge.id}
                      className={`badge-tile font-nunito ${earned ? 'earned' : 'locked'}`}
                    >
                      {/* Icon circle */}
                      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-4xl relative ${earned ? `${cfg.bg} border-2 ${cfg.border}` : 'bg-gray-100 border-2 border-gray-200'}`}>
                        {earned ? cfg.emoji : '🔒'}
                        {earned && (
                          <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-success rounded-full flex items-center justify-center text-white text-xs">
                            ✓
                          </span>
                        )}
                      </div>

                      <div className="text-center">
                        <p className={`font-extrabold text-sm ${earned ? 'text-student-text' : 'text-student-muted'}`}>
                          {badge.name}
                        </p>
                        <p className="text-xs text-student-muted mt-0.5 line-clamp-2">{badge.description}</p>
                      </div>

                      {earned ? (
                        <span className="text-xs font-bold text-success-text bg-success-light border border-success-border px-2.5 py-1 rounded-full">
                          ✅ Earned!
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-student-muted bg-gray-100 px-2.5 py-1 rounded-full">
                          Locked
                        </span>
                      )}
                    </div>
                  );
                })}

                {/* Empty state */}
                {allBadges.length === 0 && (
                  <div className="col-span-full s-card p-10 text-center space-y-3">
                    <p className="text-5xl">🏅</p>
                    <p className="font-nunito font-bold text-student-muted">Start earning badges by completing sessions!</p>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}
