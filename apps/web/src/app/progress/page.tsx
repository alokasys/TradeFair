'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { api, type SkillNode } from '@/lib/api';
import { getMe, getStudentIdOverride } from '@/lib/auth';
import { MASTERY_EXPLAINER, averageMastery, isMastered, skillStatus } from '@/lib/mastery';
import Link from 'next/link';
import { gradeLabel } from '@/lib/grades';

const STATUS_DOT = {
  mastered: 'bg-[#059669]',
  'in-progress': 'bg-[var(--s-primary)]',
  'not-started': 'bg-gray-300',
  locked: 'bg-gray-200',
} as const;

interface Stats {
  xpTotal: number;
  skillsMastered: number;
  sessionsCompleted: number;
  streakDays: number;
}

export default function ProgressPage() {
  const [nodes, setNodes] = useState<SkillNode[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [gradeLevel, setGradeLevel] = useState('2');

  useEffect(() => {
    getMe().then((me) => {
      const studentId = me?.studentId ?? getStudentIdOverride();
      if (!studentId) { setLoading(false); return; }
      const grade = me?.gradeLevel ?? '2';
      setGradeLevel(grade);
      Promise.all([
        api.curriculum.skillTree(studentId, 'math', grade).catch(() => ({ nodes: [] as SkillNode[] })),
        api.gamification.stats(studentId).catch(() => null),
      ]).then(([skillData, statsData]) => {
        setNodes(skillData.nodes);
        setStats(statsData);
      }).finally(() => setLoading(false));
    });
  }, []);

  const totalSkills    = nodes.length;
  const masteredSkills = nodes.filter(isMastered).length;
  const inProgress     = nodes.filter((n) => skillStatus(n) === 'in-progress');
  const avgMastery     = averageMastery(nodes);
  const masteryPercent = totalSkills > 0 ? Math.round((masteredSkills / totalSkills) * 100) : 0;

  const skillPerformance = nodes
    .filter((n) => n.mastery && n.mastery.totalAttempts > 0)
    .sort((a, b) => (b.mastery?.meshScore ?? 0) - (a.mastery?.meshScore ?? 0))
    .slice(0, 8);

  const STAT_CARDS = [
    {
      // Green, matching the "Mastered" legend swatch below and the
      // dashboard's own Mastered card — not the theme color, since
      // "mastered" should mean the same thing everywhere in the app
      // regardless of which theme a student has picked.
      emoji: '⭐', label: 'Mastered',
      value: `${masteredSkills}/${totalSkills}`,
      bg: 'bg-[#ECFDF5]', iconBg: 'bg-[#059669]', border: 'border-[#6EE7B7]', valueColor: 'text-[#065F46]',
    },
    {
      emoji: '⚡', label: 'Total XP',
      value: (stats?.xpTotal ?? 0).toLocaleString(),
      bg: 'bg-xp-light', iconBg: 'bg-xp', border: 'border-xp-border', valueColor: 'text-[#92400E]',
    },
    {
      emoji: '🎯', label: 'Sessions',
      value: String(stats?.sessionsCompleted ?? 0),
      bg: 'bg-[color-mix(in_srgb,var(--s-primary)_12%,white)]', iconBg: 'bg-[var(--s-primary)]', border: 'border-[color-mix(in_srgb,var(--s-primary)_35%,white)]', valueColor: 'text-[color-mix(in_srgb,var(--s-primary)_75%,black)]',
    },
    {
      emoji: '🔥', label: 'Streak',
      value: `${stats?.streakDays ?? 0}d`,
      bg: 'bg-streak-light', iconBg: 'bg-streak', border: 'border-streak-border', valueColor: 'text-[#9A3412]',
    },
  ];

  return (
    <AppLayout>
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">

        {/* ── Hero banner ── */}
        <section className="rounded-3xl p-7 md:p-9 relative overflow-hidden bg-student-gradient text-white shadow-brand-glow">
          <div className="orb absolute -top-16 -right-16 w-48 h-48 bg-white opacity-10" />
          <div className="orb absolute -bottom-8 left-1/3 w-32 h-32 bg-emerald-300 opacity-20" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div className="text-4xl mb-3">📊</div>
              <h1 className="font-nunito font-extrabold text-3xl md:text-4xl text-white mb-2">Progress Tracker</h1>
              <p className="font-nunito text-white text-sm max-w-md">{gradeLabel(gradeLevel)} · Math Kingdom</p>
            </div>
            {!loading && totalSkills > 0 && (
              <div className="bg-white/20 rounded-2xl px-5 py-3 text-center shrink-0">
                <p className="font-nunito font-extrabold text-3xl text-white">{masteryPercent}%</p>
                <p className="font-nunito text-xs text-white/90 font-bold">Curriculum Complete</p>
              </div>
            )}
          </div>
        </section>

        {loading ? (
          <div className="s-card p-10 text-center">
            <div className="text-4xl mb-3 animate-bounce">⏳</div>
            <p className="font-nunito font-bold text-student-muted">Loading progress…</p>
          </div>
        ) : totalSkills === 0 && !stats ? (
          <div className="s-card p-10 text-center space-y-4">
            <p className="text-5xl">📊</p>
            <p className="font-nunito font-bold text-student-muted">Sign in as a student to track progress.</p>
            <Link href="/subjects" className="s-btn-primary inline-flex max-w-xs mx-auto no-underline">
              Start Learning →
            </Link>
          </div>
        ) : (
          <>
            {/* ── Stats grid ── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
              {STAT_CARDS.map((card) => (
                <div
                  key={card.label}
                  className={`${card.bg} border ${card.border} rounded-2xl p-4 md:p-5 flex items-center gap-3 shadow-card`}
                >
                  <div className={`${card.iconBg} w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0`}>
                    {card.emoji}
                  </div>
                  <div>
                    <p className="font-nunito text-student-muted text-xs font-bold uppercase tracking-wide">{card.label}</p>
                    <p className={`font-nunito font-extrabold text-2xl ${card.valueColor}`}>{card.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* ── Overall mastery bar ── */}
            {totalSkills > 0 && (
              <div className="s-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-nunito font-extrabold text-lg text-student-text">Overall Mastery</h2>
                  <span className="font-nunito font-extrabold text-lg text-[color-mix(in_srgb,var(--s-primary)_75%,black)]">
                    {masteredSkills} / {totalSkills} skills
                  </span>
                </div>
                <div className="progress-bar-track" style={{ height: '12px' }}>
                  <div
                    className="progress-bar-fill bg-student-gradient"
                    style={{ width: `${Math.max(masteryPercent, 2)}%` }}
                  />
                </div>
                {/* Skill dot map — one dot per skill, color = status */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {nodes.map((n) => (
                    <div
                      key={n.skill.id}
                      title={n.skill.name}
                      className={`w-6 h-6 rounded-md ${STATUS_DOT[skillStatus(n)]}`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap gap-4 pt-1">
                  {[
                    { color: 'bg-[#059669]', label: 'Mastered' },
                    { color: 'bg-[var(--s-primary)]', label: 'In progress' },
                    { color: 'bg-gray-300',  label: 'Not started' },
                    { color: 'bg-gray-200',  label: 'Locked' },
                  ].map(({ color, label }) => (
                    <span key={label} className="flex items-center gap-1.5 font-nunito text-xs text-student-muted font-semibold">
                      <span className={`w-3 h-3 rounded ${color} inline-block`} />
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* ── Skill performance list ── */}
            {skillPerformance.length > 0 ? (
              <section className="s-card p-5 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-nunito font-extrabold text-lg text-student-text">Skill Mastery</h2>
                  {avgMastery !== null && (
                    <span className="font-nunito text-xs text-student-muted font-bold">Avg mastery {avgMastery}%</span>
                  )}
                </div>
                <p className="font-nunito text-xs text-student-muted -mt-2">{MASTERY_EXPLAINER}</p>
                <div className="space-y-4">
                  {skillPerformance.map((node) => {
                    const score = node.mastery?.meshScore ?? 0;
                    const mastered = isMastered(node);
                    return (
                      <div key={node.skill.id} className="flex items-center gap-3">
                        <span className="text-base shrink-0">{mastered ? '⭐' : '▶️'}</span>
                        <span className="font-nunito font-bold text-sm text-student-text w-36 shrink-0 truncate">
                          {node.skill.name}
                        </span>
                        <div className="flex-1 progress-bar-track">
                          <div
                            className="progress-bar-fill transition-all duration-700"
                            style={{
                              width: `${score}%`,
                              background: mastered
                                ? 'linear-gradient(90deg, #059669, #10B981)'
                                : 'linear-gradient(90deg, var(--s-primary), var(--s-primary-2))',
                            }}
                          />
                        </div>
                        <span className="font-nunito font-extrabold text-sm text-student-text w-12 text-right shrink-0">
                          {score}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : (
              <div className="s-card p-10 text-center space-y-4">
                <p className="text-5xl">🌱</p>
                <p className="font-nunito font-bold text-student-muted text-sm">
                  Complete some practice sessions to see your performance breakdown.
                </p>
                <Link href="/subjects" className="s-btn-primary inline-flex max-w-xs mx-auto no-underline">
                  Start Practicing →
                </Link>
              </div>
            )}

            {/* ── In-progress skills — quick resume ── */}
            {inProgress.length > 0 && (
              <section>
                <h2 className="font-nunito font-extrabold text-xl text-student-text mb-4">Keep Going! 🚀</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inProgress.map((node) => (
                    <Link
                      key={node.skill.id}
                      href={`/session?id=${node.skill.id}`}
                      className="s-card p-5 block group hover:shadow-card-lg hover:-translate-y-0.5 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <p className="font-nunito font-bold text-sm text-student-text group-hover:text-[var(--s-primary)] transition-colors">
                          {node.skill.name}
                        </p>
                        <span className="skill-pill progress text-xs">{node.mastery?.meshScore ?? 0}%</span>
                      </div>
                      <div className="progress-bar-track">
                        <div
                          className="progress-bar-fill bg-student-gradient"
                          style={{ width: `${node.mastery?.meshScore ?? 0}%` }}
                        />
                      </div>
                      <p className="font-nunito text-xs text-student-muted mt-2">
                        {node.mastery?.totalCorrect ?? 0} correct · {node.mastery?.totalAttempts ?? 0} attempts
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
