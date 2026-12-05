'use client';

import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/layout/AppLayout';
import { api } from '@/lib/api';
import { getMe } from '@/lib/auth';
import {
  blockSpeech,
  chapterLabel,
  chapterUrl,
  percentThrough,
  pictureUrl,
  type BookBlock,
  type BookChapter,
  type BookMeta,
} from '@/lib/books';
import PremiumLibraryLock from './PremiumLibraryLock';

/**
 * A book read like a real one. On wide screens two pages face each other and
 * the page being read is lit: raised on bright paper, while the facing page
 * recedes (its text still above 4.5:1). Next moves the light to the right-hand
 * page, then turns the leaf. "One page" shows only the lit page, the default
 * on narrow screens.
 *
 * Pages are CSS columns: each page frame shows one column of the whole
 * chapter, so the browser does the pagination and screen readers read the
 * chapter straight through. The right-hand frame is a second, aria-hidden copy.
 * A place is saved as a chapter and block, never a page number, which changes
 * with the screen and the text size.
 */

const TEXT_SIZES = [16, 18, 20, 23, 26];
const GAP = 64;
const SAVE_DELAY = 2000;
// Page heights in px, between which the page grows to fill the screen.
const MIN_PAGE_HEIGHT = 256;
const MAX_PAGE_HEIGHT = 704;

type Place = { block: number } | 'last';

function inline(text: string): ReactNode {
  const parts = text.split('_');
  return parts.length === 1 ? text : parts.map((t, i) => (i % 2 ? <em key={i}>{t}</em> : <Fragment key={i}>{t}</Fragment>));
}

function Block({ block, bookId }: { block: BookBlock; bookId: string }) {
  if (block.type === 'h') return <h3>{inline(block.text)}</h3>;
  if (block.type === 'verse')
    return (
      <p className="book-verse">
        {block.lines.map((line, i) => (
          <Fragment key={i}>
            {i > 0 && <br />}
            {inline(line)}
          </Fragment>
        ))}
      </p>
    );
  if (block.type === 'img')
    return (
      <figure>
        {/* Static export: no image optimizer, and the pictures are already sized. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pictureUrl(bookId, block.src)} alt={block.alt} width={block.width} height={block.height} />
      </figure>
    );
  return <p>{inline(block.text)}</p>;
}

/** Which page each block starts and ends on, from where its fragments sit among the columns. */
function measureBlocks(flow: HTMLElement, step: number): Array<[number, number]> {
  const left = flow.getBoundingClientRect().left;
  return Array.from(flow.querySelectorAll<HTMLElement>('[data-block]')).map((el) => {
    const rects = el.getClientRects();
    if (!rects.length) return [0, 0];
    const page = (r: DOMRect) => Math.max(0, Math.floor((r.left - left + 2) / step));
    return [page(rects[0]!), page(rects[rects.length - 1]!)];
  });
}

function Flow({
  book,
  chapter,
  index,
  shown,
  step,
  width,
  flowRef,
  hidden,
}: {
  book: BookMeta;
  chapter: BookChapter;
  index: number;
  shown: number;
  step: number;
  width: number;
  flowRef?: React.Ref<HTMLDivElement>;
  hidden?: boolean;
}) {
  const style: CSSProperties = {
    columnWidth: width ? `${width}px` : undefined,
    columnGap: `${GAP}px`,
    transform: `translateX(${-shown * step}px)`,
  };
  return (
    <div ref={flowRef} className="book-flow" data-layout={book.layout} style={style} aria-hidden={hidden || undefined}>
      {book.layout === 'chapters' && <h2 className="book-chapter-title">{chapterLabel(book, index)}</h2>}
      {chapter.blocks.map((block, i) => (
        <div key={i} data-block={i} data-kind={block.type}>
          <Block block={block} bookId={book.id} />
        </div>
      ))}
    </div>
  );
}

export default function BookReader({ book }: { book: BookMeta }) {
  const [access, setAccess] = useState<'checking' | 'locked' | 'read' | 'read-and-save'>('checking');
  const [chapterIndex, setChapterIndex] = useState<number | null>(null);
  const [chapter, setChapter] = useState<BookChapter | null>(null);
  const [page, setPage] = useState(0);
  const [pages, setPages] = useState(1);
  const [width, setWidth] = useState(0);
  const [wide, setWide] = useState(false);
  const [onePage, setOnePage] = useState(false);
  const [textSize, setTextSize] = useState(1);
  const [turning, setTurning] = useState<'next' | 'prev' | null>(null);
  const [reading, setReading] = useState(false);
  const [canSpeak, setCanSpeak] = useState(false);
  const [failedChapter, setFailedChapter] = useState<number | null>(null);
  const [layoutTick, setLayoutTick] = useState(0);
  const [pageHeight, setPageHeight] = useState<number | null>(null);

  const frameRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const blocksRef = useRef<Array<[number, number]>>([]);
  const pendingRef = useRef<Place | null>(null);
  const anchorRef = useRef(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unsaved = useRef<{ chapter: number; block: number; percent: number; finished: boolean } | null>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  const spread = wide && !onePage;
  const step = width + GAP;
  const lastChapter = book.chapters.length - 1;
  const atEnd = chapterIndex === lastChapter && page >= pages - 1;

  // Who's reading: free students see the lock; staff read without a saved place.
  useEffect(() => {
    getMe().then(async (me) => {
      if (!me) return;
      const isStudent = me.role === 'student';
      if (isStudent && !me.isPremium) {
        setAccess('locked');
        return;
      }
      let start = 0;
      if (isStudent) {
        const saved = await api.books.progress().catch(() => []);
        const mine = saved.find((p) => p.bookId === book.id);
        if (mine && mine.chapter <= lastChapter) {
          start = mine.chapter;
          pendingRef.current = { block: mine.block };
        }
      }
      setAccess(isStudent ? 'read-and-save' : 'read');
      setChapterIndex(start);
    });
  }, [book.id, lastChapter]);

  // Screen width, saved settings and speech support, once on the client.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener('change', update);
    const size = Number(localStorage.getItem('book-text-size'));
    // Saved settings live in localStorage, which the static HTML can't see, so
    // they're read after hydration rather than in the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (Number.isInteger(size) && size >= 0 && size < TEXT_SIZES.length) setTextSize(size);
    setOnePage(localStorage.getItem('book-one-page') === '1');
    setCanSpeak('speechSynthesis' in window);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Load a chapter whenever the chapter changes.
  useEffect(() => {
    if (chapterIndex === null) return;
    let cancelled = false;
    fetch(chapterUrl(book.id, chapterIndex))
      .then((res) => (res.ok ? (res.json() as Promise<BookChapter>) : Promise.reject(new Error(String(res.status)))))
      .then((data) => {
        if (!cancelled) setChapter(data);
      })
      .catch(() => {
        if (!cancelled) setFailedChapter(chapterIndex);
      });
    return () => {
      cancelled = true;
    };
  }, [book.id, chapterIndex]);

  // Paginate: after a chapter loads, and whenever the page size, text size or layout changes.
  useLayoutEffect(() => {
    const frame = frameRef.current;
    const flow = flowRef.current;
    if (!frame || !flow || !chapter) return;
    const w = frame.clientWidth;
    if (w !== width) {
      setWidth(w);
      return;
    }
    const count = Math.max(1, Math.round((flow.scrollWidth + GAP) / (w + GAP)));
    blocksRef.current = measureBlocks(flow, w + GAP);
    setPages(count);
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (pending === 'last') setPage(count - 1);
    else if (pending) setPage(Math.min(count - 1, blocksRef.current[pending.block]?.[0] ?? count - 1));
    else setPage((p) => Math.min(p, count - 1));
  }, [chapter, width, textSize, spread, layoutTick]);

  // Size the page to the screen, so the page-turn buttons stay in view.
  const showsTools = access !== 'locked' && access !== 'checking';
  useEffect(() => {
    const fit = () => {
      const frame = frameRef.current;
      const nav = navRef.current;
      if (!frame || !nav) return;
      const around = nav.getBoundingClientRect().bottom + window.scrollY - frame.offsetHeight;
      const next = Math.min(MAX_PAGE_HEIGHT, Math.max(MIN_PAGE_HEIGHT, Math.round(window.innerHeight - around - 16)));
      setPageHeight((h) => (h !== null && Math.abs(h - next) < 8 ? h : next));
    };
    const id = requestAnimationFrame(fit);
    window.addEventListener('resize', fit);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener('resize', fit);
    };
  }, [showsTools, canSpeak, wide]);

  // Re-paginate when the page changes size and when web fonts arrive, keeping the place.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const relayout = () => {
      pendingRef.current = { block: anchorRef.current };
      setWidth(0);
      setLayoutTick((t) => t + 1);
    };
    let height = frame.clientHeight;
    const ro = new ResizeObserver(() => {
      if (frame.clientWidth === width && frame.clientHeight === height) return;
      height = frame.clientHeight;
      relayout();
    });
    ro.observe(frame);
    document.fonts?.ready.then(() => setLayoutTick((t) => t + 1));
    return () => ro.disconnect();
  }, [width]);

  // The block at the top of the lit page is the place to save.
  const anchorFor = useCallback((p: number) => {
    const blocks = blocksRef.current;
    const i = blocks.findIndex(([, end]) => end >= p);
    return i === -1 ? Math.max(0, blocks.length - 1) : i;
  }, []);

  const flush = useCallback((keepalive = false) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = null;
    const place = unsaved.current;
    unsaved.current = null;
    if (place) api.books.saveProgress(book.id, place, keepalive).catch(() => {});
  }, [book.id]);

  // Remember the place, and save it a little after the student stops turning.
  useEffect(() => {
    if (chapterIndex === null || !chapter) return;
    const block = anchorFor(page);
    anchorRef.current = block;
    if (access !== 'read-and-save') return;
    unsaved.current = {
      chapter: chapterIndex,
      block,
      percent: atEnd ? 100 : percentThrough(book, chapterIndex, block),
      finished: atEnd,
    };
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => flush(), atEnd ? 0 : SAVE_DELAY);
  }, [page, pages, chapterIndex, chapter, access, atEnd, book, anchorFor, flush]);

  // Save on the way out, even if the page is closing.
  useEffect(() => {
    const hide = () => {
      if (document.visibilityState === 'hidden') flush(true);
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', hide);
      flush(true);
    };
  }, [flush]);

  const stopReading = useCallback(() => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setReading(false);
  }, []);

  const turn = useCallback(
    (dir: 'next' | 'prev') => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const animate = (d: 'next' | 'prev') => setTurning(reduce ? null : d);
      stopReading();
      if (dir === 'next') {
        if (page < pages - 1) {
          if (!(spread && page % 2 === 0)) animate('next');
          setPage(page + 1);
        } else if (chapterIndex !== null && chapterIndex < lastChapter) {
          animate('next');
          pendingRef.current = { block: 0 };
          setChapter(null);
          setPage(0);
          setChapterIndex(chapterIndex + 1);
        }
      } else if (page > 0) {
        if (!(spread && page % 2 === 1)) animate('prev');
        setPage(page - 1);
      } else if (chapterIndex !== null && chapterIndex > 0) {
        animate('prev');
        pendingRef.current = 'last';
        setChapter(null);
        setChapterIndex(chapterIndex - 1);
      }
    },
    [page, pages, spread, chapterIndex, lastChapter, stopReading]
  );

  // Arrow keys turn pages, unless the student is typing or choosing.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, select, textarea, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') turn('next');
      else if (e.key === 'ArrowLeft') turn('prev');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turn]);

  function goToChapter(i: number) {
    stopReading();
    pendingRef.current = { block: 0 };
    setChapter(null);
    setPage(0);
    setChapterIndex(i);
  }

  function changeTextSize(delta: number) {
    const next = Math.min(TEXT_SIZES.length - 1, Math.max(0, textSize + delta));
    pendingRef.current = { block: anchorRef.current };
    setTextSize(next);
    localStorage.setItem('book-text-size', String(next));
  }

  function toggleOnePage() {
    pendingRef.current = { block: anchorRef.current };
    setWidth(0);
    setOnePage(!onePage);
    localStorage.setItem('book-one-page', onePage ? '0' : '1');
  }

  function readPage() {
    if (reading) {
      stopReading();
      return;
    }
    if (!chapter) return;
    const texts = chapter.blocks
      .filter((_, i) => blocksRef.current[i]?.[0] === page)
      .map(blockSpeech)
      .filter(Boolean);
    if (!texts.length) return;
    window.speechSynthesis.cancel();
    texts.forEach((text, i) => {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.9;
      u.onerror = () => setReading(false);
      if (i === texts.length - 1) u.onend = () => setReading(false);
      window.speechSynthesis.speak(u);
    });
    setReading(true);
  }

  // A swipe turns the page; a tap on the facing page lights it.
  function onPointerDown(e: React.PointerEvent) {
    pointer.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerUp(e: React.PointerEvent) {
    const start = pointer.current;
    pointer.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      turn(dx < 0 ? 'next' : 'prev');
      return;
    }
    if (spread && Math.abs(dx) < 10 && Math.abs(dy) < 10) {
      const side = (e.target as HTMLElement).closest<HTMLElement>('[data-side]')?.dataset['side'];
      if (side === 'right' && page % 2 === 0 && page + 1 < pages) setPage(page + 1);
      if (side === 'left' && page % 2 === 1) setPage(page - 1);
    }
  }

  const leftPage = spread ? page - (page % 2) : page;
  const rightPage = leftPage + 1;
  const status =
    chapterIndex === null || !chapter
      ? 'Opening the book…'
      : `${book.chapters.length > 1 ? `Chapter ${chapterIndex + 1} of ${book.chapters.length}, page` : 'Page'} ${page + 1} of ${pages}`;
  const pageStyle = {
    '--book-text': `${TEXT_SIZES[textSize]}px`,
    ...(pageHeight ? { '--page-h': `${pageHeight}px` } : {}),
  } as CSSProperties;

  return (
    <AppLayout focus>
      <div className="student-page -m-6 md:-m-10 min-h-screen px-3 py-4 sm:px-5 md:px-8 md:py-6 space-y-4">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Link
            href="/library"
            className="inline-flex items-center min-h-[44px] px-3 rounded-xl bg-white border-2 border-student-border font-nunito font-bold text-sm text-student-text hover:border-[var(--s-primary)] no-underline"
          >
            <span aria-hidden="true">←</span>&nbsp;Library
          </Link>
          <div className="min-w-0 flex-1 basis-56">
            <h1 className="font-nunito font-extrabold text-xl md:text-2xl text-student-text leading-tight">{book.title}</h1>
            <p className="font-nunito text-sm text-student-muted">
              {book.author}
              {book.illustrator && book.illustrator !== book.author ? `, pictures by ${book.illustrator}` : ''}
            </p>
          </div>
          {showsTools && (
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Reading settings">
              {book.chapters.length > 1 && chapterIndex !== null && (
                <label className="inline-flex items-center gap-2 font-nunito font-bold text-sm text-student-text">
                  <span className="sr-only sm:not-sr-only">Chapter</span>
                  <select
                    value={chapterIndex}
                    onChange={(e) => goToChapter(Number(e.target.value))}
                    aria-label="Chapter"
                    className="min-h-[44px] max-w-[9rem] sm:max-w-[14rem] rounded-xl border-2 border-student-border bg-white px-2 font-nunito text-sm text-student-text"
                  >
                    {book.chapters.map((c, i) => (
                      <option key={i} value={i}>
                        {c.title ? `${i + 1}. ${c.title}` : `Chapter ${i + 1}`}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button type="button" className="book-tool" onClick={() => changeTextSize(-1)} disabled={textSize === 0}>
                <span aria-hidden="true">A−</span>
                <span className="sr-only">Smaller text</span>
              </button>
              <button type="button" className="book-tool" onClick={() => changeTextSize(1)} disabled={textSize === TEXT_SIZES.length - 1}>
                <span aria-hidden="true">A+</span>
                <span className="sr-only">Bigger text</span>
              </button>
              {wide && (
                <button type="button" className="book-tool" onClick={toggleOnePage} aria-pressed={onePage}>
                  One page
                </button>
              )}
              {canSpeak && (
                <button type="button" className="book-tool" onClick={readPage} aria-pressed={reading}>
                  <span aria-hidden="true">{reading ? '⏹' : '🔊'}</span>
                  {/* Icon only on phones, so the tools fit one row above the page. */}
                  <span className="sr-only sm:not-sr-only">{reading ? 'Stop reading' : 'Read this page'}</span>
                </button>
              )}
            </div>
          )}
        </header>

        {access === 'locked' ? (
          <PremiumLibraryLock />
        ) : (
          <>
            <section aria-label={`${book.title}, the book`}>
              {failedChapter !== null && failedChapter === chapterIndex ? (
                <p role="alert" className="s-card p-6 font-nunito font-bold text-student-text">
                  This chapter didn&apos;t load. Check your connection, then try again.
                </p>
              ) : (
                <div
                  className="book"
                  data-mode={spread ? 'spread' : 'single'}
                  data-turning={turning ?? undefined}
                  style={pageStyle}
                  onPointerDown={onPointerDown}
                  onPointerUp={onPointerUp}
                  onPointerCancel={() => (pointer.current = null)}
                >
                  <div className="book-page" data-side="left" data-lit={!spread || page % 2 === 0} data-testid="book-page-left">
                    <div ref={frameRef} className="book-frame" data-paged="">
                      {chapter && chapterIndex !== null && (
                        <Flow book={book} chapter={chapter} index={chapterIndex} shown={leftPage} step={step} width={width} flowRef={flowRef} />
                      )}
                    </div>
                    <p className="book-folio" aria-hidden="true">
                      {chapter ? leftPage + 1 : ''}
                    </p>
                  </div>
                  {spread && (
                    <div className="book-page" data-side="right" data-lit={page % 2 === 1} data-testid="book-page-right" aria-hidden="true">
                      <div className="book-frame">
                        {chapter && chapterIndex !== null && rightPage < pages && (
                          <Flow book={book} chapter={chapter} index={chapterIndex} shown={rightPage} step={step} width={width} hidden />
                        )}
                      </div>
                      <p className="book-folio">{chapter && rightPage < pages ? rightPage + 1 : ''}</p>
                    </div>
                  )}
                  {turning && <div className="book-leaf" data-dir={turning} aria-hidden="true" onAnimationEnd={() => setTurning(null)} />}
                </div>
              )}
            </section>

            <nav ref={navRef} aria-label="Turn the page" className="grid grid-cols-2 items-center gap-3 sm:flex sm:justify-between">
              <button
                type="button"
                className="book-turn"
                onClick={() => turn('prev')}
                disabled={page === 0 && (chapterIndex ?? 0) === 0}
              >
                <span aria-hidden="true">←</span> Previous page
              </button>
              <p role="status" className="col-span-2 order-first sm:order-none font-nunito font-bold text-sm text-student-text text-center">
                {status}
              </p>
              <button type="button" className="book-turn" onClick={() => turn('next')} disabled={atEnd || !chapter}>
                Next page <span aria-hidden="true">→</span>
              </button>
            </nav>

            {atEnd && chapter && (
              <div className="s-card p-6 text-center space-y-3" data-testid="book-finished">
                <p className="font-nunito font-extrabold text-xl text-student-text">
                  <span aria-hidden="true">🎉</span> The end! You finished {book.title}.
                </p>
                <div className="flex flex-wrap justify-center gap-3">
                  <Link href="/library" className="book-turn no-underline">
                    Back to the Library
                  </Link>
                  <button type="button" className="book-turn" onClick={() => goToChapter(0)}>
                    Read it again
                  </button>
                </div>
              </div>
            )}

            <p className="font-nunito text-xs text-student-muted">{book.attribution}</p>
          </>
        )}
      </div>
    </AppLayout>
  );
}
