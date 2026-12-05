'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { sectionWord, type Passage } from '@/lib/passages';

/**
 * A reading passage beside (or, on narrow screens, instead of) its question.
 * Paragraphs are numbered because questions cite them; screen readers hear
 * "Paragraph 3" (or "Stanza 3" in a poem). `evidence` marks the paragraphs an
 * explanation cites, once the question has been answered.
 */
export default function PassagePanel({
  passage,
  evidence,
  canSpeak,
  large,
}: {
  passage: Passage;
  evidence: number[];
  canSpeak: boolean;
  large: boolean;
}) {
  const [reading, setReading] = useState<number | null>(null);
  const paragraphRefs = useRef<Array<HTMLDivElement | null>>([]);
  const word = sectionWord(passage);

  // Stop reading when the passage changes or the panel goes away.
  useEffect(
    () => () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    },
    [passage.id]
  );

  function readPassage() {
    window.speechSynthesis.cancel();
    if (reading !== null) {
      setReading(null);
      return;
    }
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Another Read aloud cancels this one; an interrupted utterance errors.
    const title = new SpeechSynthesisUtterance(passage.title);
    title.rate = 0.9;
    title.onerror = () => setReading(null);
    window.speechSynthesis.speak(title);
    passage.paragraphs.forEach((text, i) => {
      const heading = passage.headings?.find((h) => h.before === i + 1);
      const u = new SpeechSynthesisUtterance(heading ? `${heading.text}. ${text}` : text);
      u.rate = 0.9;
      u.onerror = () => setReading(null);
      u.onstart = () => {
        setReading(i);
        paragraphRefs.current[i]?.scrollIntoView({
          block: 'nearest',
          behavior: reduceMotion ? 'auto' : 'smooth',
        });
      };
      if (i === passage.paragraphs.length - 1) u.onend = () => setReading(null);
      window.speechSynthesis.speak(u);
    });
    setReading(-1);
  }

  return (
    <article
      aria-labelledby="passage-title"
      // Focusable, because on wide screens it scrolls on its own.
      tabIndex={0}
      data-testid="passage"
      className="s-card p-5 md:p-7 space-y-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto focus:outline-none focus-visible:ring-4 focus-visible:ring-[color-mix(in_srgb,var(--s-primary)_35%,white)]"
    >
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:justify-between">
        <div>
          <h2
            id="passage-title"
            className="font-nunito font-extrabold text-2xl text-student-text leading-snug"
          >
            {passage.title}
          </h2>
          {passage.attribution && (
            <p className="font-nunito text-sm text-student-muted mt-1">{passage.attribution}</p>
          )}
        </div>
        {canSpeak && (
          <button
            type="button"
            onClick={readPassage}
            aria-pressed={reading !== null}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-white border-2 border-student-border font-nunito font-bold text-sm text-student-text hover:border-[var(--s-primary)] transition-colors shrink-0"
          >
            <span aria-hidden="true">{reading !== null ? '⏹' : '🔊'}</span>{' '}
            {reading !== null ? 'Stop reading' : 'Read passage'}
          </button>
        )}
      </div>

      <div className="space-y-4">
        {passage.paragraphs.map((text, i) => {
          const isEvidence = evidence.includes(i + 1);
          const heading = passage.headings?.find((h) => h.before === i + 1);
          return (
            <Fragment key={i}>
              {heading && (
                <h3 className="font-nunito font-extrabold text-lg text-student-text pt-2">
                  {heading.text}
                </h3>
              )}
              <div
                ref={(el) => {
                  paragraphRefs.current[i] = el;
                }}
                data-paragraph={i + 1}
              data-evidence={isEvidence || undefined}
                className={`flex gap-3 rounded-xl ${isEvidence ? 'border-l-4 border-[var(--s-primary)] pl-3' : ''} ${
                  reading === i
                    ? 'outline outline-2 outline-offset-4 outline-[var(--s-primary)]'
                    : ''
                }`}
              >
                <span className="font-nunito font-extrabold text-sm text-student-muted w-6 shrink-0 pt-1 text-right">
                  <span className="sr-only">{word} </span>
                  {i + 1}
                </span>
                <div className="min-w-0">
                  {isEvidence && (
                    <p className="font-nunito font-extrabold text-xs uppercase tracking-wide text-student-text mb-1">
                      Evidence
                    </p>
                  )}
                  <p
                    className={`font-nunito text-student-text ${passage.kind === 'poem' ? 'whitespace-pre-line' : ''} ${
                      large ? 'text-lg leading-8' : 'text-base leading-7'
                    }`}
                  >
                    {text}
                  </p>
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>
    </article>
  );
}
