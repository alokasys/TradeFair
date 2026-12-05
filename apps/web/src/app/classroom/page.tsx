'use client';

import { useEffect, useRef, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { api, type Classroom, type ProvisionedStudent, type RosterStudent, type StudentLogin } from '@/lib/api';
import PictureLoginPanel, { type LoginCard } from '@/components/teacher/PictureLoginPanel';
import { NOT_YOUR_LOGIN, SECONDARY } from '@/components/teacher/ui';
import { GRADE_LEVELS, gradeLabel } from '@/lib/grades';


function CreateClassroomForm({ onCreated }: { onCreated: (c: Classroom) => void }) {
  const [name, setName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('2');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { setError('Give the classroom a name.'); return; }
    setError('');
    setPending(true);
    try {
      const classroom = await api.classrooms.create({ name: name.trim(), gradeLevel });
      setName('');
      onCreated(classroom);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the classroom.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="s-card p-5 space-y-4">
      <h2 className="font-nunito font-extrabold text-lg text-student-text">Create a classroom</h2>
      <div>
        <label htmlFor="classroom-name" className="text-[10px] font-semibold text-student-muted uppercase tracking-wide">
          Classroom name
        </label>
        <input
          id="classroom-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ms. Rivera's 3rd Grade"
          className="w-full mt-1 bg-student-alt border border-student-border rounded-lg px-3 py-2 text-sm font-nunito text-student-text focus:outline-none focus:border-[var(--s-primary)]"
        />
      </div>
      <div>
        <span className="text-[10px] font-semibold text-student-muted uppercase tracking-wide">Grade level</span>
        <div className="flex flex-wrap gap-1.5 mt-1">
          {GRADE_LEVELS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGradeLevel(g)}
              className={`font-nunito font-bold text-xs min-w-[44px] min-h-[44px] px-3 rounded-full transition-all ${
                gradeLevel === g
                  ? 'bg-[var(--s-primary)] text-white'
                  : 'bg-student-alt text-student-muted hover:bg-student-border'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="text-xs text-danger font-nunito font-semibold">{error}</p>}
      <button type="submit" disabled={pending} className="s-btn-primary">
        {pending ? 'Creating…' : 'Create classroom'}
      </button>
    </form>
  );
}

function ProvisionStudentForm({ classroomId, onProvisioned }: { classroomId: string; onProvisioned: (s: ProvisionedStudent, classroomId: string) => void }) {
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) { setError("Enter the student's name."); return; }
    setError('');
    setPending(true);
    try {
      const student = await api.classrooms.provisionStudent(classroomId, displayName.trim());
      setDisplayName('');
      onProvisioned(student, classroomId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the student.');
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <div>
        <label htmlFor="student-name" className="text-[10px] font-semibold text-student-muted uppercase tracking-wide">
          Student&apos;s name
        </label>
        <input
          id="student-name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Alex"
          className="w-full mt-1 bg-student-alt border border-student-border rounded-lg px-3 py-2 text-sm font-nunito text-student-text focus:outline-none focus:border-[var(--s-primary)]"
        />
        {error && <p className="text-xs text-danger font-nunito font-semibold mt-1">{error}</p>}
      </div>
      <button type="submit" disabled={pending} className="s-btn-primary">
        {pending ? 'Adding…' : '+ Add student'}
      </button>
    </form>
  );
}

function CredentialCard({ student, onDismiss }: { student: StudentLogin; onDismiss: () => void }) {
  return (
    <div className="bg-[color-mix(in_srgb,var(--s-primary)_10%,white)] border-2 border-[color-mix(in_srgb,var(--s-primary)_35%,white)] rounded-2xl p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-nunito font-extrabold text-student-text">{student.displayName}&apos;s login</p>
          <p className="font-nunito text-xs text-student-muted">
            Save or write this down now — the password won&apos;t be shown again. Give it to {student.displayName} to sign in.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -m-2 rounded-xl text-student-muted hover:text-student-text shrink-0"
          aria-label="Dismiss"
        >
          <span aria-hidden="true" className="material-symbols-outlined text-base">close</span>
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="bg-white rounded-xl px-3 py-2 border border-student-border">
          <p className="text-[10px] font-semibold text-student-muted uppercase tracking-wide">Login email</p>
          <p data-testid="student-login-email" className="font-nunito font-bold text-sm text-student-text break-all">{student.loginEmail}</p>
        </div>
        <div className="bg-white rounded-xl px-3 py-2 border border-student-border">
          <p className="text-[10px] font-semibold text-student-muted uppercase tracking-wide">Password</p>
          <p data-testid="student-temp-password" className="font-nunito font-bold text-sm text-student-text tracking-wide">{student.temporaryPassword}</p>
        </div>
      </div>
    </div>
  );
}

const TEACHER_LOGIN_ENABLED = process.env.NEXT_PUBLIC_ENABLE_TEACHER_LOGIN !== 'false';

export default function ClassroomPage() {
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [roster, setRoster] = useState<RosterStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [justProvisioned, setJustProvisioned] = useState<ProvisionedStudent | null>(null);
  const [loginCards, setLoginCards] = useState<Record<string, LoginCard[]>>({});
  // Each new password is shown once, so keep every card until it's dismissed,
  // across class switches and further resets.
  const [newLogins, setNewLogins] = useState<Record<string, StudentLogin>>({});
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetError, setResetError] = useState<{ classroomId: string; message: string } | null>(null);
  const [resetStatus, setResetStatus] = useState('');
  const selectedIdRef = useRef(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    api.classrooms.list()
      .then((list) => {
        setClassrooms(list);
        if (list.length > 0) setSelectedId(list[0]!.id);
      })
      .catch(() => setClassrooms([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    // A response for a classroom that's no longer selected is dropped: the
    // picture sign-in panel would otherwise act on the wrong class's roster.
    let current = true;
    // setRosterLoading(true) deferred into this microtask, not called
    // synchronously in the effect body — same idiom subjects/page.tsx uses
    // (its own setLoading(true) lives inside a .then()) — so it doesn't
    // trip react-hooks/set-state-in-effect by piggybacking a state update
    // onto the same synchronous commit that ran the effect.
    Promise.resolve().then(() => {
      if (current) setRosterLoading(true);
    });
    api.classrooms.roster(selectedId)
      .then((r) => { if (current) setRoster(r); })
      .catch(() => { if (current) setRoster([]); })
      .finally(() => { if (current) setRosterLoading(false); });
    return () => {
      current = false;
    };
  }, [selectedId]);

  const selected = classrooms.find((c) => c.id === selectedId) ?? null;

  function handleCreated(classroom: Classroom) {
    setClassrooms((prev) => [...prev, classroom]);
    setSelectedId(classroom.id);
  }

  function handleProvisioned(student: ProvisionedStudent, classroomId: string) {
    setJustProvisioned(student);
    // Switched class while this was in flight: still show the card (the
    // password is shown once), but this roster isn't the student's class.
    if (classroomId !== selectedIdRef.current) return;
    setRoster((prev) => [
      ...prev,
      { studentId: student.studentId, displayName: student.displayName, xpTotal: 0, enrolledAt: new Date().toISOString(), canManageLogin: true },
    ]);
  }

  async function resetPassword(student: RosterStudent) {
    const classroomId = selectedId;
    if (!classroomId) return;
    if (!window.confirm(
      `Give ${student.displayName} a new password? The old one stops working right away, and devices they're signed in on are signed out within 15 minutes.`
    )) return;
    setResetError(null);
    setResettingId(student.studentId);
    setResetStatus(`Resetting ${student.displayName}'s password…`);
    try {
      const login = await api.classrooms.resetStudentPassword(classroomId, student.studentId);
      // That card would still show the password this reset just replaced.
      setJustProvisioned((shown) => (shown?.studentId === login.studentId ? null : shown));
      setNewLogins((all) => ({ ...all, [login.studentId]: login }));
      setResetStatus(`New password ready for ${login.displayName}, below their name.`);
    } catch (err) {
      const reason = err instanceof Error ? err.message : '';
      setResetError({ classroomId, message: `Couldn't reset ${student.displayName}'s password. ${reason}`.trim() });
      setResetStatus('');
    } finally {
      setResettingId(null);
    }
  }

  function dismissNewLogin(studentId: string) {
    setNewLogins((all) => {
      const rest = { ...all };
      delete rest[studentId];
      return rest;
    });
  }

  if (!TEACHER_LOGIN_ENABLED) {
    return (
      <AppLayout>
        <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 flex items-center justify-center">
          <div className="max-w-md text-center space-y-2 bg-white rounded-3xl border border-student-border p-8">
            <p className="text-3xl">🏫</p>
            <h1 className="font-nunito font-extrabold text-xl text-student-text">Classroom management is unavailable</h1>
            <p className="font-nunito text-sm text-student-muted">Teacher accounts are temporarily disabled.</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">

        <section className="rounded-3xl p-7 md:p-9 relative overflow-hidden bg-student-gradient text-white shadow-brand-glow">
          <div className="orb absolute -top-16 -right-16 w-48 h-48 bg-white opacity-10" />
          <div className="relative z-10">
            <h1 className="font-nunito font-extrabold text-2xl md:text-3xl text-white mb-2">My Classrooms</h1>
            <p className="font-nunito text-white/90 text-sm max-w-lg">
              Add students here to give them a login — CogniMesh doesn&apos;t offer
              direct student sign-up, so this is the only way a student gets an account.
            </p>
          </div>
        </section>

        {loading ? (
          <div className="s-card p-10 text-center">
            <div className="text-4xl mb-3 animate-bounce">⏳</div>
            <p className="font-nunito font-bold text-student-muted">Loading your classrooms…</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">

            <div className="lg:col-span-1 space-y-5">
              {classrooms.length > 0 && (
                <div className="s-card p-4 space-y-1.5">
                  <h2 className="font-nunito font-bold text-xs text-student-muted uppercase tracking-wide mb-2 px-1">
                    Your classrooms
                  </h2>
                  {classrooms.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => { setSelectedId(c.id); setJustProvisioned(null); setResetStatus(''); }}
                      className={`w-full text-left px-3 py-2.5 rounded-xl font-nunito font-semibold text-sm transition-all ${
                        c.id === selectedId
                          ? 'bg-[var(--s-primary)] text-white'
                          : 'text-student-text hover:bg-student-alt'
                      }`}
                    >
                      {c.name}
                      <span className={`block text-xs font-normal ${c.id === selectedId ? 'text-white/90' : 'text-student-muted'}`}>
                        {gradeLabel(c.gradeLevel)} · Join code {c.joinCode}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <CreateClassroomForm onCreated={handleCreated} />
            </div>

            <div className="lg:col-span-2 space-y-5">
              {!selected ? (
                <div className="s-card p-10 text-center space-y-2">
                  <p className="text-5xl">🏫</p>
                  <p className="font-nunito font-bold text-student-muted">
                    Create your first classroom to start adding students.
                  </p>
                </div>
              ) : (
                <>
                  <div className="s-card p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-nunito font-extrabold text-lg text-student-text">
                        Add a student to {selected.name}
                      </h2>
                    </div>
                    <ProvisionStudentForm classroomId={selected.id} onProvisioned={handleProvisioned} />
                  </div>

                  {justProvisioned && (
                    <CredentialCard student={justProvisioned} onDismiss={() => setJustProvisioned(null)} />
                  )}

                  <div className="s-card p-5 space-y-3">
                    <h2 className="font-nunito font-extrabold text-lg text-student-text">
                      Roster ({roster.length})
                    </h2>
                    {rosterLoading ? (
                      <p className="font-nunito text-sm text-student-muted">Loading roster…</p>
                    ) : roster.length === 0 ? (
                      <p className="font-nunito text-sm text-student-muted">
                        No students yet — add one above.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {roster.map((s) => (
                          <div key={s.studentId} className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-student-alt rounded-xl px-4 py-2.5">
                              <span className="font-nunito font-semibold text-sm text-student-text">{s.displayName}</span>
                              <span className="flex items-center gap-3">
                                <span className="font-nunito text-xs text-student-muted">{s.xpTotal} XP</span>
                                {s.canManageLogin ? (
                                  <button
                                    type="button"
                                    onClick={() => void resetPassword(s)}
                                    disabled={resettingId !== null}
                                    aria-label={`Reset password for ${s.displayName}`}
                                    className={SECONDARY}
                                  >
                                    Reset password
                                  </button>
                                ) : (
                                  <span className="font-nunito text-xs text-student-muted">{NOT_YOUR_LOGIN}</span>
                                )}
                              </span>
                            </div>
                            {newLogins[s.studentId] && (
                              <CredentialCard student={newLogins[s.studentId]!} onDismiss={() => dismissNewLogin(s.studentId)} />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                    <div role="alert">
                      {resetError?.classroomId === selected.id && (
                        <p className="bg-danger-light border-2 border-danger-border rounded-xl px-4 py-3 font-nunito text-sm font-semibold text-danger-text">
                          {resetError.message}
                        </p>
                      )}
                    </div>
                    <p role="status" className="sr-only">{resetStatus}</p>
                  </div>

                  {!rosterLoading && (
                    <PictureLoginPanel
                      key={selected.id}
                      classroomId={selected.id}
                      classroomName={selected.name}
                      loginCode={selected.loginCode ?? null}
                      roster={roster}
                      cards={loginCards[selected.id] ?? []}
                      onCardsChange={(update) =>
                        setLoginCards((all) => ({ ...all, [selected.id]: update(all[selected.id] ?? []) }))
                      }
                      onLoginCodeChange={(code) =>
                        setClassrooms((prev) => prev.map((c) => (c.id === selected.id ? { ...c, loginCode: code } : c)))
                      }
                      onPicturesSet={(studentId) =>
                        setRoster((prev) => prev.map((s) => (s.studentId === studentId ? { ...s, hasPicturePassword: true } : s)))
                      }
                    />
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
