'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api, type Picture, type RosterStudent } from '@/lib/api';
import { NOT_YOUR_LOGIN, PRIMARY, SECONDARY } from './ui';

export interface LoginCard {
  studentId: string;
  displayName: string;
  pictures: Picture[];
}

function LoginCards({ cards, classroomName, loginCode }: { cards: LoginCard[]; classroomName: string; loginCode: string }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3">
      {cards.map((c) => (
        <div key={c.studentId} data-testid="login-card" className="border-2 border-dashed border-student-border print:border-gray-500 rounded-2xl p-4 break-inside-avoid">
          <p className="font-nunito font-extrabold text-lg text-student-text">{c.displayName}</p>
          <p className="font-nunito text-xs text-student-muted">{classroomName} · class code <span className="font-mono font-bold text-student-text">{loginCode}</span></p>
          <div className="flex items-center gap-4 mt-3">
            {c.pictures.map((p, i) => (
              <div key={p.id} className="text-center">
                <span className="font-nunito text-xs font-bold text-student-muted block">{i === 0 ? '1st' : '2nd'}</span>
                <span className="text-5xl block" aria-hidden="true">{p.emoji}</span>
                <span className="font-nunito text-sm font-bold text-student-text">{p.label}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Picture sign-in for young students: a class login code, then each student
 * taps their name and their two pictures. Pictures come back from the API
 * once, so login cards are printed straight from here. The cards live in the
 * parent page, so switching classrooms before printing doesn't lose them.
 */
export default function PictureLoginPanel({
  classroomId,
  classroomName,
  loginCode,
  roster,
  cards,
  onCardsChange,
  onLoginCodeChange,
  onPicturesSet,
}: {
  classroomId: string;
  classroomName: string;
  loginCode: string | null;
  roster: RosterStudent[];
  cards: LoginCard[];
  onCardsChange: (update: (prev: LoginCard[]) => LoginCard[]) => void;
  onLoginCodeChange: (code: string | null) => void;
  onPicturesSet: (studentId: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [signInUrl, setSignInUrl] = useState('/class-login');
  const [printRoot, setPrintRoot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSignInUrl(`${window.location.origin}/class-login`);
    setPrintRoot(document.body);
  }, []);

  async function run(action: () => Promise<void>) {
    setError('');
    setBusy(true);
    try {
      await action();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
    } finally {
      setBusy(false);
    }
  }

  const turnOn = () => run(async () => onLoginCodeChange((await api.classrooms.rotateLoginCode(classroomId)).loginCode));

  const newCode = () => {
    if (!window.confirm('Make a new class code? The current code stops working right away.')) return;
    void turnOn();
  };

  const turnOff = () => {
    if (!window.confirm('Turn off picture sign-in? Students will need their email and password instead.')) return;
    void run(async () => {
      await api.classrooms.disableLoginCode(classroomId);
      onLoginCodeChange(null);
    });
  };

  // Each card is shown as soon as its reset succeeds: the old pictures are
  // already gone, so a later failure in the batch must not lose this card.
  async function makePictures(students: RosterStudent[]) {
    for (const s of students) {
      const { pictures } = await api.classrooms.resetPicturePassword(classroomId, s.studentId);
      const card = { studentId: s.studentId, displayName: s.displayName, pictures };
      onCardsChange((prev) => [...prev.filter((c) => c.studentId !== s.studentId), card]);
      onPicturesSet(s.studentId);
    }
  }

  const withoutPictures = roster.filter((s) => s.canManageLogin && !s.hasPicturePassword);

  const newPicturesFor = (s: RosterStudent) => {
    if (s.hasPicturePassword && !window.confirm(`Give ${s.displayName} new pictures? Their old pictures stop working.`)) return;
    void run(() => makePictures([s]));
  };

  return (
    <div className="s-card p-5 space-y-4" data-testid="picture-login-panel">
      <div>
        <h2 className="font-nunito font-extrabold text-lg text-student-text">Picture sign-in</h2>
        <p className="font-nunito text-sm text-student-muted">
          For young students: no typing. They enter the class code once on a device, then tap their name and their two
          pictures.
        </p>
      </div>

      <div role="alert">
        {error && (
          <p className="bg-danger-light border-2 border-danger-border rounded-xl px-4 py-3 font-nunito text-sm font-semibold text-danger-text">
            {error}
          </p>
        )}
      </div>

      {!loginCode ? (
        <button type="button" onClick={() => void turnOn()} disabled={busy} className={PRIMARY}>
          Turn on picture sign-in
        </button>
      ) : (
        <>
          <div className="bg-student-alt rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-nunito text-xs font-bold uppercase tracking-wide text-student-muted">Class code</p>
              <p data-testid="class-login-code" className="font-mono text-3xl font-bold tracking-[0.3em] text-student-text">
                {loginCode}
              </p>
              <p className="font-nunito text-xs text-student-muted mt-1">Students go to {signInUrl}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={newCode} disabled={busy} className={SECONDARY}>New code</button>
              <button type="button" onClick={turnOff} disabled={busy} className={SECONDARY}>Turn off</button>
            </div>
          </div>

          {withoutPictures.length > 0 && (
            <button type="button" onClick={() => void run(() => makePictures(withoutPictures))} disabled={busy} className={PRIMARY}>
              Make pictures for {withoutPictures.length} student{withoutPictures.length === 1 ? '' : 's'} without them
            </button>
          )}

          <ul className="space-y-2">
            {roster.map((s) => (
              <li key={s.studentId} className="flex items-center justify-between gap-3 bg-student-alt rounded-xl px-4 py-2">
                <span className="font-nunito font-semibold text-sm text-student-text">{s.displayName}</span>
                <span className="flex items-center gap-3">
                  <span className="font-nunito text-xs text-student-muted">
                    {s.hasPicturePassword ? 'Pictures set' : 'No pictures yet'}
                  </span>
                  {s.canManageLogin ? (
                    <button
                      type="button"
                      onClick={() => newPicturesFor(s)}
                      disabled={busy}
                      aria-label={`New pictures for ${s.displayName}`}
                      className={SECONDARY}
                    >
                      New pictures
                    </button>
                  ) : (
                    <span className="font-nunito text-xs text-student-muted">{NOT_YOUR_LOGIN}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p role="status" className="sr-only">{busy ? 'Working…' : cards.length > 0 ? `${cards.length} login cards ready to print` : ''}</p>

      {cards.length > 0 && loginCode && (
        <section aria-labelledby="print-cards-heading" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 id="print-cards-heading" className="font-nunito font-extrabold text-base text-student-text">
              Login cards: print them now, the pictures aren&apos;t shown again
            </h3>
            <button type="button" onClick={() => window.print()} className={PRIMARY}>Print cards</button>
          </div>
          <LoginCards cards={cards} classroomName={classroomName} loginCode={loginCode} />
        </section>
      )}

      {/* The app shell scrolls inside its own container, which clips printing;
          a print-only copy directly under <body> prints cleanly. */}
      {cards.length > 0 && loginCode && printRoot &&
        createPortal(
          <div id="print-cards" className="hidden print:block p-4">
            <LoginCards cards={cards} classroomName={classroomName} loginCode={loginCode} />
          </div>,
          printRoot
        )}
    </div>
  );
}
