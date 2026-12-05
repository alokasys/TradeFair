'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';
import { api, type BookProgress } from '@/lib/api';
import { getMe } from '@/lib/auth';
import { coverColor, type BookSummary } from '@/lib/books';
import { GRADE_LEVELS, gradeLabel, gradeShort } from '@/lib/grades';
import PremiumLibraryLock from './PremiumLibraryLock';

function BookCard({ book, progress }: { book: BookSummary; progress?: BookProgress | undefined }) {
  const finished = !!progress?.finishedAt;
  return (
    <Link
      href={`/library/${book.id}`}
      className="s-card p-4 flex gap-4 group no-underline transition-all hover:shadow-card-lg hover:-translate-y-0.5"
    >
      <div
        aria-hidden="true"
        className="w-20 h-28 shrink-0 rounded-r-lg rounded-l-sm p-2 flex flex-col justify-between shadow-card border-l-4 border-black/20"
        style={{ background: coverColor(book.id) }}
      >
        <span className="font-nunito font-extrabold text-[11px] leading-tight text-white line-clamp-4">{book.title}</span>
        <span className="font-nunito text-[10px] leading-tight text-white line-clamp-2">{book.author}</span>
      </div>
      <div className="min-w-0 flex-1 flex flex-col">
        <h3 className="font-nunito font-extrabold text-base text-student-text group-hover:text-[var(--s-primary)] transition-colors leading-snug">
          {book.title}
        </h3>
        <p className="font-nunito text-xs font-bold text-student-muted mb-1.5">{book.author}</p>
        <p className="font-nunito text-sm text-student-text line-clamp-3">{book.blurb}</p>
        <div className="mt-auto pt-3">
          {finished ? (
            <p className="font-nunito text-xs font-extrabold text-success-text">✓ Finished</p>
          ) : progress ? (
            <>
              <div className="progress-bar-track" style={{ height: '8px' }}>
                <div className="progress-bar-fill bg-student-gradient" style={{ width: `${progress.percent}%` }} />
              </div>
              <p className="font-nunito text-xs font-bold text-student-muted mt-1">{progress.percent}% read · Keep reading →</p>
            </>
          ) : (
            <p className="font-nunito text-xs font-extrabold text-student-text">Start reading →</p>
          )}
        </div>
      </div>
    </Link>
  );
}

/** The Library: one shelf per grade, opening on the student's own. */
export default function LibraryShelves({ books }: { books: BookSummary[] }) {
  const [access, setAccess] = useState<'checking' | 'locked' | 'open'>('checking');
  const [grade, setGrade] = useState<string | null>(null);
  const [ownGrade, setOwnGrade] = useState<string | null>(null);
  const [progress, setProgress] = useState<BookProgress[]>([]);

  useEffect(() => {
    getMe().then((me) => {
      if (!me) return;
      const own = me.gradeLevel ?? null;
      setOwnGrade(own);
      setGrade(own ?? books[0]?.gradeLevel ?? 'K');
      if (me.role === 'student' && !me.isPremium) {
        setAccess('locked');
        return;
      }
      setAccess('open');
      if (me.role === 'student') api.books.progress().then(setProgress).catch(() => {});
    });
  }, [books]);

  const byId = new Map(progress.map((p) => [p.bookId, p]));
  const reading = progress
    .filter((p) => !p.finishedAt)
    .map((p) => books.find((b) => b.id === p.bookId))
    .filter((b): b is BookSummary => !!b);
  const shelf = books.filter((b) => b.gradeLevel === grade);
  const index = grade ? GRADE_LEVELS.indexOf(grade as never) : -1;
  const easier = index > 0 ? GRADE_LEVELS[index - 1] : null;
  const harder = index >= 0 && index < GRADE_LEVELS.length - 1 ? GRADE_LEVELS[index + 1] : null;

  return (
    <AppLayout>
      <div className="student-page dot-grid -m-6 md:-m-10 min-h-screen p-5 md:p-8 space-y-7">
        <section className="rounded-3xl p-7 md:p-9 relative overflow-hidden bg-student-gradient text-white shadow-brand-glow">
          <div className="orb absolute -top-16 -right-16 w-48 h-48 bg-white opacity-10" />
          <div className="relative z-10">
            <h1 className="font-nunito font-extrabold text-3xl md:text-4xl text-white mb-2">
              <span aria-hidden="true">📕</span> Library
            </h1>
            <p className="font-nunito text-white text-sm max-w-md">
              Real books to read a page at a time, from picture books to novels. Your place is saved as you go.
            </p>
          </div>
        </section>

        {access === 'locked' ? (
          <PremiumLibraryLock />
        ) : access === 'checking' || !grade ? (
          <p role="status" className="s-card p-8 text-center font-nunito font-semibold text-sm text-student-muted">
            Loading the Library…
          </p>
        ) : (
          <>
            {reading.length > 0 && (
              <section aria-labelledby="keep-reading" className="space-y-3">
                <h2 id="keep-reading" className="font-nunito font-extrabold text-xl text-student-text">
                  Keep reading
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {reading.map((b) => (
                    <BookCard key={b.id} book={b} progress={byId.get(b.id)} />
                  ))}
                </div>
              </section>
            )}

            <section aria-labelledby="shelf" className="space-y-4">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Choose a shelf">
                {GRADE_LEVELS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGrade(g)}
                    aria-pressed={g === grade}
                    className={`font-nunito font-bold text-sm min-w-[2.75rem] min-h-[44px] px-3 rounded-full border-2 transition-all ${
                      g === grade
                        ? 'bg-[var(--s-primary)] text-white border-transparent'
                        : 'bg-student-surface text-student-text border-student-border hover:border-[var(--s-primary)]'
                    }`}
                  >
                    {gradeShort(g)}
                  </button>
                ))}
              </div>
              <h2 id="shelf" className="font-nunito font-extrabold text-xl text-student-text">
                {gradeLabel(grade)} shelf{grade === ownGrade ? ' (your grade)' : ''}
              </h2>
              {shelf.length === 0 ? (
                <p className="s-card p-6 font-nunito font-semibold text-sm text-student-muted">
                  No books on this shelf yet. Try the shelf next to it.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {shelf.map((b) => (
                    <BookCard key={b.id} book={b} progress={byId.get(b.id)} />
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                {easier && (
                  <button type="button" className="book-tool" onClick={() => setGrade(easier)}>
                    <span aria-hidden="true">←</span> Want something easier? {gradeLabel(easier)}
                  </button>
                )}
                {harder && (
                  <button type="button" className="book-tool" onClick={() => setGrade(harder)}>
                    Ready for more? {gradeLabel(harder)} <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </AppLayout>
  );
}
