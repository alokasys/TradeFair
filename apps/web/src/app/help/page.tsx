'use client';

import { useEffect, useRef, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { api, ApiError } from '@/lib/api';

const SUPPORT_EMAIL = 'admin.alokasys@gmail.com';
const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

type Kind = 'feedback' | 'help';
type Problem = 'short' | 'unavailable' | 'limited';

const KINDS: Array<{ value: Kind; emoji: string; label: string; desc: string }> = [
  { value: 'feedback', emoji: '💬', label: 'Share feedback', desc: "An idea, or something you like or don't like" },
  { value: 'help', emoji: '🛟', label: 'Get help', desc: "Something isn't working, or a question about this account" },
];

const linkClass = 'font-bold underline text-[color-mix(in_srgb,var(--s-primary)_75%,black)]';

function SupportEmailLink() {
  return <a href={`mailto:${SUPPORT_EMAIL}`} className={linkClass}>{SUPPORT_EMAIL}</a>;
}

export default function HelpPage() {
  const [contact, setContact] = useState<{ available: boolean; replyTo: string | null } | null>(null);
  const [kind, setKind] = useState<Kind>('feedback');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [sent, setSent] = useState<{ reference: string; copySentTo: string | null } | null>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    api.support.contact()
      .then(setContact)
      .catch(() => setContact({ available: false, replyTo: null }));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(null);
    if (message.trim().length < MIN_LENGTH) {
      setProblem('short');
      messageRef.current?.focus();
      return;
    }
    setSending(true);
    setProblem(null);
    try {
      setSent(await api.support.send(kind, message.trim()));
      setMessage('');
    } catch (err) {
      setProblem(err instanceof ApiError && err.status === 429 ? 'limited' : 'unavailable');
    } finally {
      setSending(false);
    }
  }

  return (
    <AppLayout>
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">

        <section className="rounded-3xl p-7 md:p-9 relative overflow-hidden bg-student-gradient text-white shadow-brand-glow">
          <div className="orb absolute -top-12 -right-12 w-40 h-40 bg-white opacity-10" />
          <div className="relative z-10">
            <div aria-hidden="true" className="text-5xl mb-3">💌</div>
            <h1 className="font-nunito font-extrabold text-3xl md:text-4xl text-white mb-2">Help &amp; feedback</h1>
            <p className="font-nunito text-white text-sm max-w-md">
              Tell us what you think, or ask for help. Your message goes to the CogniMesh team.
            </p>
          </div>
        </section>

        <div className="max-w-2xl">
          {contact === null ? (
            <div className="s-card p-6 flex items-center gap-3" role="status">
              <span aria-hidden="true" className="material-symbols-outlined text-[var(--s-primary)] animate-spin">progress_activity</span>
              <span className="font-nunito text-sm text-student-muted">Loading…</span>
            </div>
          ) : !contact.available ? (
            <div className="s-card p-6 font-nunito text-sm text-student-text">
              To reach the CogniMesh team, email <SupportEmailLink />.
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="s-card p-6 space-y-6 font-nunito">
              <fieldset>
                <legend className="font-bold text-student-text mb-3">What would you like to do?</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {KINDS.map((k) => (
                    <label
                      key={k.value}
                      className={`flex items-start gap-3 rounded-2xl border-2 p-4 cursor-pointer transition-colors ${
                        kind === k.value
                          ? 'border-[var(--s-primary)] bg-[color-mix(in_srgb,var(--s-primary)_8%,white)]'
                          : 'border-student-border hover:border-[color-mix(in_srgb,var(--s-primary)_40%,white)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="kind"
                        value={k.value}
                        checked={kind === k.value}
                        onChange={() => setKind(k.value)}
                        className="mt-1 w-4 h-4 accent-[var(--s-primary)]"
                      />
                      <span>
                        <span className="block font-bold text-student-text">
                          <span aria-hidden="true">{k.emoji} </span>{k.label}
                        </span>
                        <span className="block text-xs text-student-muted mt-0.5">{k.desc}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <div className="flex items-baseline justify-between mb-2">
                  <label htmlFor="support-message" className="font-bold text-student-text">Your message</label>
                  <span aria-hidden="true" className="text-xs text-student-muted">
                    {message.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()}
                  </span>
                </div>
                <p id="support-message-hint" className="text-xs text-student-muted mb-2">
                  A grown-up can write this, or help you write it. Please don&apos;t include a full name,
                  home address or phone number. Up to {MAX_LENGTH.toLocaleString()} characters.
                </p>
                <textarea
                  id="support-message"
                  ref={messageRef}
                  rows={6}
                  maxLength={MAX_LENGTH}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  aria-describedby="support-message-hint"
                  aria-invalid={problem === 'short'}
                  className="w-full rounded-2xl border-2 border-student-border bg-student-surface px-4 py-3 text-sm text-student-text focus:outline-none focus:border-[var(--s-primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--s-primary)_30%,transparent)]"
                />
              </div>

              <p className="text-sm text-student-text">
                {contact.replyTo ? (
                  <>We&apos;ll send a copy of your message to <strong>{contact.replyTo}</strong>, and reply there.</>
                ) : (
                  <>
                    This login doesn&apos;t have an email address, so we can&apos;t write back. If you need an
                    answer, ask your teacher or a grown-up to email <SupportEmailLink />.
                  </>
                )}
              </p>

              <div role="status">
                {sent && (
                  <div className="rounded-2xl border-2 border-[#6EE7B7] bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
                    <p className="font-bold">Thanks! Your message was sent.</p>
                    <p className="mt-1">
                      Reference {sent.reference}.
                      {sent.copySentTo && <> We emailed a copy to {sent.copySentTo}.</>}
                    </p>
                  </div>
                )}
              </div>

              <div role="alert">
                {problem && (
                  <div className="rounded-2xl border-2 border-danger/30 bg-danger-light p-4 text-sm text-student-text">
                    {problem === 'short' && <>Please write at least {MIN_LENGTH} characters so we know what it&apos;s about.</>}
                    {problem === 'unavailable' && <>We couldn&apos;t send your message just now. Please try again, or email us at <SupportEmailLink />.</>}
                    {problem === 'limited' && <>You&apos;ve sent several messages in the last hour. Please try again later, or email us at <SupportEmailLink />.</>}
                  </div>
                )}
              </div>

              <button type="submit" disabled={sending} className="s-btn-primary">
                <span aria-hidden="true" className="material-symbols-outlined text-base">send</span>
                {sending ? 'Sending…' : 'Send message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
