/**
 * Server only: reads content/books at build time (and in `next dev`). The
 * static export turns what these return into pages and /books/ files.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { GRADE_LEVELS } from '@/lib/grades';
import type { BookChapter, BookMeta, BookSummary } from '@/lib/books';

const BOOKS_DIR = path.join(process.cwd(), '..', '..', 'content', 'books');

type BookFile = BookSummary & { chapters: BookChapter[] };

let cache: Map<string, { book: BookFile; folder: string }> | null = null;

function books(): Map<string, { book: BookFile; folder: string }> {
  if (cache) return cache;
  cache = new Map();
  if (!existsSync(BOOKS_DIR)) return cache;
  for (const grade of readdirSync(BOOKS_DIR).filter((g) => (GRADE_LEVELS as readonly string[]).includes(g))) {
    for (const id of readdirSync(path.join(BOOKS_DIR, grade)).filter((d) => !d.startsWith('.'))) {
      const folder = path.join(BOOKS_DIR, grade, id);
      const book = JSON.parse(readFileSync(path.join(folder, 'book.json'), 'utf8')) as BookFile;
      cache.set(book.id, { book, folder });
    }
  }
  return cache;
}

function summary(book: BookFile): BookSummary {
  const { id, title, author, illustrator, gradeLevel, layout, blurb, attribution } = book;
  return { id, title, author, ...(illustrator ? { illustrator } : {}), gradeLevel, layout, blurb, attribution };
}

/** Every book, by grade and then title. */
export function bookSummaries(): BookSummary[] {
  return [...books().values()]
    .map(({ book }) => summary(book))
    .sort(
      (a, b) =>
        GRADE_LEVELS.indexOf(a.gradeLevel as never) - GRADE_LEVELS.indexOf(b.gradeLevel as never) ||
        a.title.localeCompare(b.title)
    );
}

export function bookMeta(id: string): BookMeta | null {
  const entry = books().get(id);
  if (!entry) return null;
  return {
    ...summary(entry.book),
    chapters: entry.book.chapters.map((c) => ({ title: c.title, blocks: c.blocks.length })),
  };
}

/** The files /books/<id>/ serves: one JSON file per chapter, and the pictures. */
export function bookFiles(): Array<{ book: string; file: string }> {
  return [...books().values()].flatMap(({ book, folder }) => [
    ...book.chapters.map((_, i) => ({ book: book.id, file: `${i}.json` })),
    ...(existsSync(path.join(folder, 'images')) ? readdirSync(path.join(folder, 'images')) : [])
      .filter((f) => !f.startsWith('.'))
      .map((file) => ({ book: book.id, file })),
  ]);
}

export function bookChapter(id: string, chapter: number): BookChapter | null {
  return books().get(id)?.book.chapters[chapter] ?? null;
}

export function bookPicture(id: string, file: string): Buffer | null {
  const entry = books().get(id);
  if (!entry || !/^[a-z0-9][a-z0-9_-]*\.(png|webp|jpg)$/.test(file)) return null;
  const p = path.join(entry.folder, 'images', file);
  return existsSync(p) ? readFileSync(p) : null;
}
