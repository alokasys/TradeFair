'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { api, type Recommendation, type SkillNode } from '@/lib/api';
import { getMe, getDisplayName, getStudentIdOverride } from '@/lib/auth';
import TeacherHome from '@/components/teacher/TeacherHome';
import { MASTERY_EXPLAINER, averageMastery, isMastered, skillStatus } from '@/lib/mastery';

interface DashboardStats {
  xpTotal: number;
  skillsMastered: number;
  sessionsCompleted: number;
  streakDays: number;
}

const STAT_CARDS = [
  {
    key: 'score',
    emoji: '🎯',
    label: 'Avg Mastery',
    bg: 'bg-[color-mix(in_srgb,var(--s-primary)_12%,white)]',
    iconBg: 'bg-[var(--s-primary)]',
    border: 'border-[color-mix(in_srgb,var(--s-primary)_35%,white)]',
    valueColor: 'text-[color-mix(in_srgb,var(--s-primary)_75%,black)]',
  },
  {
    key: 'mastered',
    emoji: '✅',
    label: 'Mastered',
    bg: 'bg-success-light',
    iconBg: 'bg-success',
    border: 'border-success-border',
    valueColor: 'text-success-text',
  },
  {
    key: 'xp',
    emoji: '⚡',
    label: 'Total XP',
    bg: 'bg-xp-light',
    iconBg: 'bg-xp',
    border: 'border-xp-border',
    valueColor: 'text-[#92400E]',
  },
  {
    key: 'streak',
    emoji: '🔥',
    label: 'Streak',
    bg: 'bg-streak-light',
    iconBg: 'bg-streak',
    border: 'border-streak-border',
    valueColor: 'text-[#9A3412]',
  },
];

const NEXT_UP_VERB: Record<string, string> = {
  new_skill: 'Start',
  in_progress: 'Continue',
  review_due: 'Review',
};

export default function DashboardPage() {
  const [skills, setSkills] = useState<SkillNode[]>([]);
  const [stats, setStats]   = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [displayName, setDisplayName] = useState('Explorer');
  const [role, setRole]     = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [library, setLibrary] = useState<'locked' | 'open' | 'reading' | null>(null);

  useEffect(() => {
    // Not a lazy useState initializer: getDisplayName() reads
    // localStorage, which the server render can't see (guarded to
    // return the 'Explorer' fallback there) — computing it lazily on the
    // client would make its first render diverge from the server-
    // rendered HTML. Keeping this in the post-hydration effect avoids
    // that mismatch.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDisplayName(getDisplayName());
    getMe().then((me) => {
      if (!me) { setLoading(false); return; }
      setRole(me.role);
      if (me.displayName) setDisplayName(me.displayName);
      if (me.role === 'student') {
        setLibrary(me.isPremium ? 'open' : 'locked');
        if (me.isPremium) {
          api.books.progress().then((p) => p.some((b) => !b.finishedAt) && setLibrary('reading')).catch(() => {});
        }
      }
      const studentId = me.studentId ?? getStudentIdOverride();
      if (!studentId) { setLoading(false); return; }
      const gradeLevel = me.gradeLevel ?? '2';
      Promise.all([
        api.curriculum.skillTree(studentId, 'math', gradeLevel).catch(() => ({ nodes: [] as SkillNode[] })),
        api.gamification.stats(studentId).catch(() => null),
        // The server's ranking also drops skills with no questions, so the
        // Home button can never lead to an empty session.
        api.curriculum.recommendations(studentId, 'math', gradeLevel).catch(() => [] as Recommendation[]),
      ]).then(([skillData, statsData, recs]) => {
        setSkills(skillData.nodes);
        setStats(statsData);
        setRecommendations(recs);
      }).finally(() => setLoading(false));
    });
  }, []);

  const masteredCount = skills.filter(isMastered).length;
  const avgMastery = averageMastery(skills);
  const inProgress = skills
    .filter((n) => skillStatus(n) === 'in-progress')
    .sort((a, b) => (b.mastery?.lastPracticedAt ?? '').localeCompare(a.mastery?.lastPracticedAt ?? ''));
  const nextUp = recommendations[0] ?? null;

  const statValues: Record<string, string> = {
    score:   avgMastery === null ? '—' : `${avgMastery}%`,
    mastered: `${masteredCount}/${skills.length}`,
    xp:      String(stats?.xpTotal ?? 0),
    streak:  `${stats?.streakDays ?? 0}d`,
  };

  if (role === 'teacher') {
    return (
      <AppLayout>
        <TeacherHome displayName={displayName} />
      </AppLayout>
    );
  }

  if (loading && role === null) {
    return (
      <AppLayout>
        <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8">
          <p role="status" className="s-card p-8 text-center font-nunito font-semibold text-sm text-student-muted">
            Loading…
          </p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      {/* Student light mode page wrapper */}
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">

        {/* ── Welcome hero ── */}
        <section className="rounded-3xl p-7 md:p-9 relative overflow-hidden bg-student-gradient text-white shadow-brand-glow">
          {/* Decorative orbs */}
          <div className="orb absolute -top-16 -right-16 w-48 h-48 bg-white opacity-10" />
          <div className="orb absolute -bottom-8 left-1/3 w-32 h-32 bg-violet-300 opacity-20" />
          <div className="relative z-10">
            <p className="font-nunito font-bold text-white text-sm mb-1">Welcome back 👋</p>
            <h1 className="font-nunito font-extrabold text-2xl md:text-3xl text-white mb-2">
              {displayName}!
            </h1>
            <p className="font-nunito text-white text-sm max-w-md">
              Keep up the great work! Every question makes you smarter. 🌟
            </p>
            {loading ? (
              <div aria-hidden="true" className="mt-5 h-12 w-64 max-w-full rounded-2xl bg-white/20" />
            ) : (
              <Link
                href={nextUp ? `/session?id=${nextUp.skillId}` : '/subjects'}
                data-testid="next-up"
                className="mt-5 inline-flex items-center gap-2 min-h-[48px] px-6 rounded-2xl bg-white font-nunito font-extrabold text-base text-student-text shadow-card hover:shadow-card-lg transition-shadow no-underline"
              >
                {nextUp ? `${NEXT_UP_VERB[nextUp.reason] ?? 'Practice'}: ${nextUp.skillName} →` : 'Explore subjects →'}
              </Link>
            )}
          </div>
        </section>

        {/* ── Stats grid ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {STAT_CARDS.map((card) => (
            <div
              key={card.key}
              className={`${card.bg} border ${card.border} rounded-2xl p-4 md:p-5 flex items-center gap-3 shadow-card`}
            >
              <div className={`${card.iconBg} w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0`}>
                {card.emoji}
              </div>
              <div>
                <p className="font-nunito text-student-muted text-xs font-bold uppercase tracking-wide">{card.label}</p>
                <p className={`font-nunito font-extrabold text-2xl ${card.valueColor}`}>
                  {loading ? '–' : statValues[card.key]}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p className="font-nunito text-xs text-student-muted -mt-3">{MASTERY_EXPLAINER}</p>

        {/* ── Continue Learning ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-nunito font-extrabold text-xl text-student-text">Continue Learning</h2>
            <Link
              href="/subjects"
              className="inline-flex items-center min-h-[44px] font-nunito font-bold text-sm text-[var(--s-primary)] hover:text-[color-mix(in_srgb,var(--s-primary)_75%,black)] transition-colors"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="s-card p-8 text-center">
              <div className="inline-flex gap-2 items-center text-student-muted font-nunito font-semibold text-sm">
                <span className="animate-bounce">⏳</span> Loading your progress…
              </div>
            </div>
          ) : inProgress.length === 0 ? (
            <div className="s-card p-8 text-center space-y-3">
              <p className="text-5xl" aria-hidden="true">🌱</p>
              <p className="font-nunito font-bold text-student-muted text-sm">
                No skills in progress yet. Use the button at the top to start one.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {inProgress.slice(0, 6).map((node) => {
                const score = node.mastery?.meshScore ?? 0;
                return (
                  <Link
                    key={node.skill.id}
                    href={`/session?id=${node.skill.id}`}
                    className="s-card p-5 block group transition-all hover:shadow-card-lg hover:-translate-y-0.5"
                  >
                    <h3 className="font-nunito font-bold text-sm text-student-text group-hover:text-[var(--s-primary)] transition-colors leading-snug mb-2">
                      {node.skill.name}
                    </h3>
                    <p className="font-nunito text-xs text-student-muted mb-3 line-clamp-1">
                      {node.skill.description}
                    </p>
                    <div className="progress-bar-track">
                      <div
                        className="progress-bar-fill bg-student-gradient"
                        style={{ width: `${score}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2 font-nunito text-xs font-bold">
                      <span className="text-student-muted">{score}% mastery</span>
                      <span className="text-student-text">Practice →</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* ── Library ── */}
        {library && (
          <Link
            href="/library"
            data-testid="library-card"
            className="s-card p-5 flex items-center gap-4 group no-underline transition-all hover:shadow-card-lg hover:-translate-y-0.5"
          >
            <span aria-hidden="true" className="w-12 h-12 shrink-0 rounded-2xl bg-[var(--s-primary-bg)] flex items-center justify-center text-2xl">
              📕
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-nunito font-extrabold text-lg text-student-text group-hover:text-[var(--s-primary)] transition-colors">
                {library === 'reading' ? 'Keep reading your book' : 'Read a book'}
              </span>
              <span className="block font-nunito text-sm text-student-muted">
                Real books from the Library, a page at a time.
              </span>
            </span>
            {library === 'locked' && (
              <span className="shrink-0 text-[11px] font-nunito font-extrabold uppercase tracking-wide px-2 py-1 rounded-full bg-[#FDE68A] text-[#78350F]">
                ✨ Premium
              </span>
            )}
            <span aria-hidden="true" className="font-nunito font-extrabold text-student-text">→</span>
          </Link>
        )}

      </div>
    </AppLayout>
  );
}
