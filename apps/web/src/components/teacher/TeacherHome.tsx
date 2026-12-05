'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, type AttentionReason, type Classroom, type ClassroomProgress } from '@/lib/api';
import { gradeLabel } from '@/lib/grades';

const ATTENTION: Record<AttentionReason, { label: string; detail: string; className: string }> = {
  struggling: {
    label: 'Struggling',
    detail: 'Under 60% correct after 10+ answers',
    className: 'bg-danger-light border-danger-border text-danger-text',
  },
  inactive: {
    label: 'Inactive',
    detail: 'No practice in the last 7 days',
    className: 'bg-warning-light border-warning-border text-warning-text',
  },
  not_started: {
    label: 'Not started',
    detail: 'Hasn’t answered a question yet',
    className: 'bg-student-alt border-student-border text-student-text',
  },
};

const ATTENTION_ORDER: AttentionReason[] = ['struggling', 'inactive', 'not_started'];

function lastActiveLabel(iso: string | null, now: number): string {
  if (!iso) return 'Never';
  const days = Math.floor((now - new Date(iso).getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

function SummaryTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="s-card p-4 md:p-5">
      <p className="font-nunito text-student-muted text-xs font-bold uppercase tracking-wide">{label}</p>
      <p className="font-nunito font-extrabold text-2xl text-student-text mt-1">{value}</p>
      {hint && <p className="font-nunito text-xs text-student-muted mt-0.5">{hint}</p>}
    </div>
  );
}

export default function TeacherHome({ displayName }: { displayName: string }) {
  const [classrooms, setClassrooms] = useState<Classroom[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [progress, setProgress] = useState<ClassroomProgress | null>(null);
  const [error, setError] = useState('');
  const [now] = useState(() => Date.now());

  useEffect(() => {
    api.classrooms.list()
      .then((list) => {
        setClassrooms(list);
        if (list.length > 0) setSelectedId(list[0]!.id);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Could not load your classrooms.'));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    api.classrooms.progress(selectedId)
      .then((p) => { if (!cancelled) setProgress(p); })
      .catch((err: unknown) => { if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load class progress.'); });
    return () => { cancelled = true; };
  }, [selectedId]);

  const selected = classrooms?.find((c) => c.id === selectedId) ?? null;
  const current = progress && progress.classroomId === selectedId ? progress : null;
  const needsAttention = current
    ? ATTENTION_ORDER.flatMap((reason) => current.students.filter((s) => s.attention === reason))
    : [];

  return (
    <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">
      <section className="rounded-3xl p-7 md:p-9 bg-student-gradient text-white shadow-brand-glow">
        <p className="font-nunito font-bold text-white text-sm mb-1">Welcome back 👋</p>
        <h1 className="font-nunito font-extrabold text-2xl md:text-3xl text-white mb-2">{displayName}</h1>
        <p className="font-nunito text-white text-sm max-w-md">
          {selected ? `${selected.name} · Grade ${selected.gradeLevel}` : 'Your classes at a glance.'}
        </p>
      </section>

      {error && (
        <p role="alert" className="bg-danger-light border-2 border-danger-border rounded-xl px-4 py-3 font-nunito text-sm font-semibold text-danger-text">
          {error}
        </p>
      )}

      {classrooms === null && !error && (
        <div className="s-card p-8 text-center font-nunito font-semibold text-sm text-student-muted" role="status">
          Loading your classes…
        </div>
      )}

      {classrooms?.length === 0 && (
        <div className="s-card p-8 text-center space-y-4">
          <p className="text-5xl" aria-hidden="true">🏫</p>
          <h2 className="font-nunito font-extrabold text-xl text-student-text">Create your first classroom</h2>
          <p className="font-nunito text-sm text-student-muted max-w-md mx-auto">
            Students can only get an account through a classroom. Create one, add your students, and their
            progress will show up here.
          </p>
          <Link href="/classroom" className="s-btn-primary inline-flex max-w-xs mx-auto no-underline">
            Create a classroom →
          </Link>
        </div>
      )}

      {classrooms && classrooms.length > 1 && (
        <div className="flex items-center gap-3">
          <label htmlFor="teacher-class-select" className="font-nunito text-sm font-bold text-student-text">Class</label>
          <select
            id="teacher-class-select"
            value={selectedId ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="bg-white border-2 border-student-border rounded-xl px-3 py-2 font-nunito text-sm font-bold text-student-text focus:outline-none focus:border-[var(--s-primary)]"
          >
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({gradeLabel(c.gradeLevel)})</option>
            ))}
          </select>
        </div>
      )}

      {selected && !current && !error && (
        <div className="s-card p-8 text-center font-nunito font-semibold text-sm text-student-muted" role="status">
          Loading class progress…
        </div>
      )}

      {current && current.summary.students === 0 && (
        <div className="s-card p-8 text-center space-y-4">
          <h2 className="font-nunito font-extrabold text-xl text-student-text">No students in this class yet</h2>
          <p className="font-nunito text-sm text-student-muted">Add students to give them a login. Their progress appears here.</p>
          <Link href="/classroom" className="s-btn-primary inline-flex max-w-xs mx-auto no-underline">
            Add students →
          </Link>
        </div>
      )}

      {current && current.summary.students > 0 && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            <SummaryTile label="Students" value={String(current.summary.students)} />
            <SummaryTile
              label="Active this week"
              value={`${current.summary.activeThisWeek} of ${current.summary.students}`}
            />
            <SummaryTile
              label="Class accuracy"
              value={current.summary.accuracy === null ? '—' : `${current.summary.accuracy}%`}
              hint="Correct answers, all skills"
            />
            <SummaryTile label="Skills mastered" value={String(current.summary.skillsMastered)} hint="Across the class" />
          </div>

          <section aria-labelledby="needs-attention-heading">
            <h2 id="needs-attention-heading" className="font-nunito font-extrabold text-xl text-student-text mb-4">
              Needs attention {needsAttention.length > 0 && <span className="text-student-muted">({needsAttention.length})</span>}
            </h2>
            {needsAttention.length === 0 ? (
              <div className="s-card p-5 font-nunito text-sm font-semibold text-success-text">
                Everyone is practicing and on track. ✅
              </div>
            ) : (
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {needsAttention.map((s) => {
                  const a = ATTENTION[s.attention!];
                  return (
                    <li key={s.studentId} className="s-card p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-nunito font-bold text-sm text-student-text truncate">{s.displayName}</p>
                        <p className="font-nunito text-xs text-student-muted">{a.detail}</p>
                      </div>
                      <span className={`shrink-0 border rounded-full px-2.5 py-1 font-nunito text-xs font-bold ${a.className}`}>
                        {a.label}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="students-heading">
            <div className="flex items-center justify-between mb-4">
              <h2 id="students-heading" className="font-nunito font-extrabold text-xl text-student-text">Students</h2>
              <Link href="/classroom" className="font-nunito font-bold text-sm text-[color-mix(in_srgb,var(--s-primary)_75%,black)] hover:underline">
                Manage roster →
              </Link>
            </div>
            <div className="s-card overflow-x-auto">
              <table className="w-full font-nunito text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-student-muted border-b border-student-border">
                    <th scope="col" className="px-4 py-3 font-bold">Student</th>
                    <th scope="col" className="px-4 py-3 font-bold">Accuracy</th>
                    <th scope="col" className="px-4 py-3 font-bold">Skills practiced</th>
                    <th scope="col" className="px-4 py-3 font-bold">Mastered</th>
                    <th scope="col" className="px-4 py-3 font-bold">Last active</th>
                  </tr>
                </thead>
                <tbody>
                  {current.students.map((s) => (
                    <tr key={s.studentId} className="border-b border-student-border last:border-0">
                      <th scope="row" className="px-4 py-3 text-left font-bold text-student-text whitespace-nowrap">{s.displayName}</th>
                      <td className="px-4 py-3 text-student-text">{s.accuracy === null ? '—' : `${s.accuracy}%`}</td>
                      <td className="px-4 py-3 text-student-text">{s.skillsPracticed}</td>
                      <td className="px-4 py-3 text-student-text">{s.skillsMastered}</td>
                      <td className="px-4 py-3 text-student-text whitespace-nowrap">{lastActiveLabel(s.lastActiveAt, now)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
