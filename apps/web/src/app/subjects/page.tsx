'use client';

import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Link from 'next/link';
import { api, type SkillNode } from '@/lib/api';
import { getMe, getStudentIdOverride } from '@/lib/auth';
import { isMastered, skillStatus as getStatus, type SkillStatus } from '@/lib/mastery';
import { GRADE_LEVELS, gradeLabel, gradeShort } from '@/lib/grades';

type Subject = 'math' | 'ela' | 'science' | 'social_studies';

const SUBJECTS: Record<Subject, { label: string; emoji: string }> = {
  math:           { label: 'Math Kingdom',    emoji: '➕' },
  ela:            { label: 'Word Kingdom',    emoji: '📖' },
  science:        { label: 'Science Kingdom', emoji: '🔬' },
  social_studies: { label: 'World Kingdom',   emoji: '🌍' },
};


function StatusPill({ status, score }: { status: SkillStatus; score?: number }) {
  if (status === 'mastered')
    return <span className="skill-pill mastered font-nunito">✅ Mastered</span>;
  if (status === 'in-progress')
    return <span className="skill-pill progress font-nunito">📈 {score}%</span>;
  if (status === 'not-started')
    return <span className="skill-pill progress font-nunito" style={{ background: '#F3F4F6', color: '#4B5563', borderColor: '#E5E7EB' }}>🌱 Start</span>;
  return <span className="skill-pill locked font-nunito">🔒 Locked</span>;
}

const CATEGORY_CONFIG: Record<string, { emoji: string; bg: string; border: string; headerColor: string }> = {
  Addition:    { emoji: '➕', bg: 'bg-[#EDE9FE]', border: 'border-[#C4B5FD]', headerColor: 'text-[#4C1D95]' },
  Subtraction: { emoji: '➖', bg: 'bg-[#FEF3C7]', border: 'border-[#FDE68A]', headerColor: 'text-[#92400E]' },
  'Place Value':{ emoji: '🔢', bg: 'bg-[#ECFDF5]', border: 'border-[#6EE7B7]', headerColor: 'text-[#065F46]' },
  Measurement: { emoji: '📏', bg: 'bg-[#FEF2F2]', border: 'border-[#FCA5A5]', headerColor: 'text-[#991B1B]' },
  Geometry:    { emoji: '📐', bg: 'bg-[#F0F9FF]', border: 'border-[#BAE6FD]', headerColor: 'text-[#075985]' },
  Data:        { emoji: '📊', bg: 'bg-[#F0FDF4]', border: 'border-[#86EFAC]', headerColor: 'text-[#166534]' },
  Time:        { emoji: '⏰', bg: 'bg-[#FFF7ED]', border: 'border-[#FDBA74]', headerColor: 'text-[#9A3412]' },
  Money:       { emoji: '💰', bg: 'bg-[#FEFCE8]', border: 'border-[#FDE047]', headerColor: 'text-[#713F12]' },
  Default:     { emoji: '🧠', bg: 'bg-[#EDE9FE]', border: 'border-[#C4B5FD]', headerColor: 'text-[#4C1D95]' },
};

function categorizeSkills(nodes: SkillNode[]) {
  const groups = new Map<string, Array<{ node: SkillNode; status: SkillStatus }>>();
  for (const node of nodes) {
    const name = node.skill.name;
    const category = Object.keys(CATEGORY_CONFIG).find(
      (k) => k !== 'Default' && name.toLowerCase().includes(k.toLowerCase())
    ) ?? 'Other';
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category)!.push({ node, status: getStatus(node) });
  }
  return Array.from(groups.entries()).map(([name, skills]) => ({
    name,
    ...(CATEGORY_CONFIG[name] ?? CATEGORY_CONFIG['Default']!),
    skills,
  }));
}

export default function SubjectsPage() {
  const [nodes, setNodes]     = useState<SkillNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [canBrowseAll, setCanBrowseAll] = useState(false);
  const [subject, setSubject]     = useState<Subject>('math');
  const [gradeLevel, setGradeLevel] = useState('2');

  useEffect(() => {
    getMe().then((me) => {
      // The free tier is Math at the student's own grade; premium students and
      // staff (admin/teacher, who have no premium flag of their own) can
      // browse anything.
      setCanBrowseAll(me?.role !== 'student' || !!me?.isPremium);
      if (me?.gradeLevel) setGradeLevel(me.gradeLevel);
    });
  }, []);

  useEffect(() => {
    getMe().then((me) => {
      const studentId = me?.studentId ?? getStudentIdOverride();
      if (!studentId) { setLoading(false); return; }
      const allowed = me?.role !== 'student' || !!me?.isPremium;
      if (!allowed && subject !== 'math') { setNodes([]); setLoading(false); return; }
      setLoading(true);
      api.curriculum.skillTree(studentId, subject, allowed ? gradeLevel : (me?.gradeLevel ?? '2'))
        .then((data) => setNodes(data.nodes))
        .catch(() => setNodes([]))
        .finally(() => setLoading(false));
    });
  }, [subject, gradeLevel]);

  const categories = categorizeSkills(nodes);
  const totalMastered = nodes.filter(isMastered).length;
  const activeSubject = SUBJECTS[subject];
  const viewingLockedSubject = !canBrowseAll && subject !== 'math';

  return (
    <AppLayout>
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">

        {/* ── Hero banner ── */}
        <section className="rounded-3xl p-7 md:p-9 relative overflow-hidden bg-student-gradient text-white shadow-brand-glow">
          <div className="orb absolute -top-16 -right-16 w-48 h-48 bg-white opacity-10" />
          <div className="orb absolute -bottom-8 left-1/2 w-32 h-32 bg-indigo-300 opacity-20" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {canBrowseAll ? (
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select grade level">
                    <span className="font-nunito font-bold text-xs text-white/90 mr-0.5">Grade</span>
                    {GRADE_LEVELS.map((g) => {
                      const isCurrentGrade = g === gradeLevel;
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setGradeLevel(g)}
                          aria-pressed={isCurrentGrade}
                          className={`font-nunito font-bold text-xs min-w-[2.25rem] px-2.5 py-2 rounded-full transition-all ${
                            isCurrentGrade
                              ? 'bg-white text-[var(--s-primary)] shadow-sm'
                              : 'bg-white/20 text-white hover:bg-white/30'
                          }`}
                        >
                          {gradeShort(g)}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1.5 bg-white/20 text-white text-xs font-nunito font-bold px-3 py-1 rounded-full">
                    🎓 {gradeLabel(gradeLevel)}
                  </span>
                )}
              </div>
              <h1 className="font-nunito font-extrabold text-3xl md:text-4xl text-white mb-2">{activeSubject.label}</h1>
              <p className="font-nunito text-white text-sm max-w-md">
                Master new skills through exciting adventures!
              </p>
            </div>
            {!loading && nodes.length > 0 && (
              <div className="bg-white/20 rounded-2xl px-5 py-3 text-center shrink-0">
                <p className="font-nunito font-extrabold text-3xl text-white">{totalMastered}/{nodes.length}</p>
                <p className="font-nunito text-xs text-white/90 font-bold">Skills Mastered</p>
              </div>
            )}
          </div>
        </section>

        {/* ── Subject tabs ── */}
        <div className="flex flex-wrap gap-2.5">
          {(Object.keys(SUBJECTS) as Subject[]).map((key) => {
            const isLocked = !canBrowseAll && key !== 'math';
            const isActive = subject === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSubject(key)}
                title={isLocked ? 'This subject unlocks with CogniMesh Premium' : undefined}
                className={`font-nunito font-bold text-sm px-4 py-2.5 rounded-2xl border-2 transition-all flex items-center gap-2 ${
                  isActive
                    ? 'bg-student-gradient text-white border-transparent shadow-brand-glow'
                    : isLocked
                      ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A] hover:border-[#FDBA74]'
                      : 'bg-student-surface text-student-text border-student-border hover:border-[var(--s-primary)]'
                }`}
              >
                <span>{SUBJECTS[key].emoji}</span>
                {SUBJECTS[key].label}
                {isLocked && (
                  <span className={`text-[10px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20' : 'bg-[#FDE68A]'}`}>
                    ✨ Premium
                  </span>
                )}
              </button>
            );
          })}
          <Link
            href="/library"
            className="font-nunito font-bold text-sm px-4 py-2.5 rounded-2xl border-2 transition-all flex items-center gap-2 no-underline bg-student-surface text-student-text border-student-border hover:border-[var(--s-primary)]"
          >
            <span aria-hidden="true">📕</span>
            Library
            {!canBrowseAll && (
              <span className="text-[10px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-[#FDE68A]">
                ✨ Premium
              </span>
            )}
          </Link>
        </div>

        {/* ── Skill categories ── */}
        {viewingLockedSubject ? (
          <div className="s-card p-10 text-center space-y-4 bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A]">
            <p className="text-5xl">✨</p>
            <div>
              <h2 className="font-nunito font-extrabold text-lg text-[#92400E] mb-1">
                {activeSubject.label} is a Premium subject
              </h2>
              <p className="font-nunito text-sm text-[#92400E]/80 max-w-md mx-auto">
                Math Kingdom is free to explore right now. {activeSubject.label} and the rest of the curriculum unlock with a CogniMesh Premium plan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSubject('math')}
              className="s-btn-primary inline-flex max-w-xs mx-auto no-underline"
            >
              ➕ Explore Math Kingdom (free) →
            </button>
          </div>
        ) : loading ? (
          <div className="s-card p-10 text-center">
            <div className="text-4xl mb-3 animate-bounce">⏳</div>
            <p className="font-nunito font-bold text-student-muted">Loading skills…</p>
          </div>
        ) : categories.length === 0 ? (
          <div className="s-card p-10 text-center space-y-3">
            <p className="text-5xl">📚</p>
            <p className="font-nunito font-bold text-student-muted">
              {nodes.length === 0 ? 'Sign in as a student to see your curriculum.' : 'No skills found.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            {categories.map((category) => (
              <div
                key={category.name}
                className={`${category.bg} border ${category.border} rounded-2xl p-5 shadow-card`}
              >
                {/* Category header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-white/70 flex items-center justify-center text-xl shadow-sm">
                    {category.emoji}
                  </div>
                  <div>
                    <h2 className={`font-nunito font-extrabold text-base ${category.headerColor}`}>
                      {category.name}
                    </h2>
                    <p className="font-nunito text-xs text-student-muted font-semibold">
                      {category.skills.filter((s) => s.status === 'mastered').length}/{category.skills.length} mastered
                    </p>
                  </div>
                </div>

                {/* Skills list */}
                <div className="space-y-2">
                  {category.skills.map(({ node, status }) => {
                    const score = node.mastery?.meshScore ?? 0;
                    const isLocked = status === 'locked';
                    const href = isLocked ? '#' : `/session?id=${node.skill.id}`;
                    return (
                      <Link
                        key={node.skill.id}
                        href={href}
                        onClick={(e) => isLocked && e.preventDefault()}
                        aria-disabled={isLocked || undefined}
                        className={`block bg-white rounded-xl p-3.5 border transition-all ${
                          isLocked
                            ? 'border-dashed border-student-border cursor-not-allowed'
                            : 'border-white/80 hover:shadow-answer-hover hover:-translate-y-0.5 cursor-pointer group'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-base">
                              {status === 'mastered' ? '⭐' : status === 'locked' ? '🔒' : '▶️'}
                            </span>
                            <span className={`font-nunito font-bold text-sm ${isLocked ? 'text-student-muted' : 'text-student-text group-hover:text-[var(--s-primary)] transition-colors'}`}>
                              {node.skill.name}
                            </span>
                          </div>
                          <StatusPill status={status} score={score} />
                        </div>
                        {!isLocked && score > 0 && (
                          <div className="progress-bar-track mt-1" style={{ height: '8px' }}>
                            <div
                              className="progress-bar-fill"
                              style={{
                                width: `${score}%`,
                                background: status === 'mastered'
                                  ? 'linear-gradient(90deg, #059669, #10B981)'
                                  : 'linear-gradient(90deg, var(--s-primary), var(--s-primary-2))',
                              }}
                            />
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
