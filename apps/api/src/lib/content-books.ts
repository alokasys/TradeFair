/**
 * Library books live in content/books/<grade>/<bookId>/book.json, with their
 * pictures in an images/ folder beside it. The web's static export serves them
 * chapter by chapter; the API only needs each book's id and chapter count
 * (modules/books/book-catalog.ts, written by `npm run books:verify -- --write-catalog`).
 *
 * Sources (owner's decisions, 2026-12-04): US public domain, or CC BY 4.0
 * picture books, never NC or ND. A book with a slur or a demeaning portrayal
 * is left out, not edited, so every book records a content review, and a
 * group label it uses innocently (a "savage" temper) must be cleared there
 * with the reason.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv } from 'ajv';
import { lastPublicDomainYear } from './content-passages.js';

export const CONTENT_BOOKS_DIR = fileURLToPath(new URL('../../../../content/books/', import.meta.url));

export type BookBlock =
  | { type: 'p' | 'h'; text: string }
  | { type: 'verse'; lines: string[] }
  | { type: 'img'; src: string; alt: string; width: number; height: number };

export interface BookFile {
  id: string;
  title: string;
  author: string;
  illustrator?: string;
  gradeLevel: string;
  layout: 'picture' | 'chapters';
  blurb: string;
  attribution: string;
  source: { licence: 'public-domain' | 'cc-by-4.0'; published: number; edition: string; url: string; note?: string };
  review: {
    reviewedBy: string;
    reviewedAt: string;
    method: string;
    allowedTerms?: Array<{ term: string; reason: string }>;
  };
  chapters: Array<{ title: string; blocks: BookBlock[] }>;
}

const text = { type: 'string', minLength: 1 };
const blockSchema = {
  oneOf: [
    {
      type: 'object',
      properties: { type: { enum: ['p', 'h'] }, text },
      required: ['type', 'text'],
      additionalProperties: false,
    },
    {
      type: 'object',
      properties: { type: { const: 'verse' }, lines: { type: 'array', items: text, minItems: 1 } },
      required: ['type', 'lines'],
      additionalProperties: false,
    },
    {
      type: 'object',
      properties: {
        type: { const: 'img' },
        src: { type: 'string', pattern: '^[a-z0-9][a-z0-9_-]*\\.(png|webp|jpg)$' },
        alt: text,
        width: { type: 'integer', minimum: 1 },
        height: { type: 'integer', minimum: 1 },
      },
      required: ['type', 'src', 'alt', 'width', 'height'],
      additionalProperties: false,
    },
  ],
};
const bookSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', pattern: '^[a-z0-9]+(-[a-z0-9]+)*$', maxLength: 80 },
    title: text,
    author: text,
    illustrator: text,
    gradeLevel: { enum: ['PK', 'K', '1', '2', '3', '4', '5', '6', '7', '8'] },
    layout: { enum: ['picture', 'chapters'] },
    blurb: { type: 'string', minLength: 20, maxLength: 200 },
    attribution: text,
    source: {
      type: 'object',
      properties: {
        licence: { enum: ['public-domain', 'cc-by-4.0'] },
        published: { type: 'integer' },
        edition: text,
        url: { type: 'string', pattern: '^https://' },
        note: text,
      },
      required: ['licence', 'published', 'edition', 'url'],
      additionalProperties: false,
    },
    review: {
      type: 'object',
      properties: {
        reviewedBy: text,
        reviewedAt: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
        method: text,
        allowedTerms: {
          type: 'array',
          items: {
            type: 'object',
            properties: { term: text, reason: { type: 'string', minLength: 10 } },
            required: ['term', 'reason'],
            additionalProperties: false,
          },
          minItems: 1,
        },
      },
      required: ['reviewedBy', 'reviewedAt', 'method'],
      additionalProperties: false,
    },
    chapters: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        // An untitled chapter has an empty title; readers show its number.
        properties: { title: { type: 'string' }, blocks: { type: 'array', items: blockSchema, minItems: 1 } },
        required: ['title', 'blocks'],
        additionalProperties: false,
      },
    },
  },
  required: ['id', 'title', 'author', 'gradeLevel', 'layout', 'blurb', 'attribution', 'source', 'review', 'chapters'],
  additionalProperties: false,
};
const validateBook = new Ajv({ allErrors: true }).compile(bookSchema);

/** Never in a book: slurs, whatever the context. */
const LEAVE_OUT =
  /\b(darkie|darkies|darky|niggers?|nigga|negress(es)?|negro(es)?|pickaninn(y|ies)|piccaninn(y|ies)|injuns?|blackies?|redskins?|squaws?|half-?breeds?|chinam[ae]n|blackamoors?|hottentots?|coolies?|wops?|dagos?|kikes?|spics?|gooks?|japs?|sambo|golliwogg?s?|tar-baby)\b/gi;

/**
 * Words that are innocent in some books and demeaning in others: each one a
 * book uses must be cleared in its review, with the reason, after reading every
 * use in context. "Turk" and "Moor" only count capitalised.
 */
const CLEAR_FIRST =
  /\b(coons?|chinks?|savages?|savagely|savagery|gipsy|gypsy|gipsies|gypsies|heathens?|indians?|eskimos?|jews?|jewess|arabs?|oriental|chinese|cannibals?|black (?:man|men|woman|women|fellow|fellows|people)|natives|slaves?|slavery|hindoos?|mammy|turks?|moors?)\b/gi;
const CAPITALISED_ONLY = new Set(['turk', 'turks', 'moor', 'moors']);

export function blockText(block: BookBlock): string {
  return block.type === 'verse' ? block.lines.join('\n') : block.type === 'img' ? block.alt : block.text;
}

function bookStrings(book: BookFile): string[] {
  return [
    book.title,
    book.author,
    book.illustrator ?? '',
    book.blurb,
    book.attribution,
    ...book.chapters.flatMap((c) => [c.title, ...c.blocks.map(blockText)]),
  ];
}

/** Every flagged word in the book, lower-cased: the ones to leave out, and the ones to clear. */
export function flaggedTerms(book: BookFile): { leaveOut: Set<string>; clear: Set<string> } {
  const leaveOut = new Set<string>();
  const clear = new Set<string>();
  for (const s of bookStrings(book)) {
    for (const m of s.matchAll(LEAVE_OUT)) leaveOut.add(m[0].toLowerCase());
    for (const m of s.matchAll(CLEAR_FIRST)) {
      const word = m[0].toLowerCase();
      if (CAPITALISED_ONLY.has(word) && !/^[A-Z]/.test(m[0])) continue;
      clear.add(word);
    }
  }
  return { leaveOut, clear };
}

/** Problems with one parsed book file; `images` is what its images/ folder holds. */
export function bookProblems(
  book: BookFile,
  where: { grade: string; id: string },
  images: Set<string>,
  today = new Date()
): string[] {
  if (!validateBook(book)) {
    return (validateBook.errors ?? []).map((e) => `schema: ${e.instancePath || '/'} ${e.message ?? ''}`);
  }
  const problems: string[] = [];
  if (book.id !== where.id) problems.push(`id "${book.id}" doesn't match its folder "${where.id}"`);
  if (book.gradeLevel !== where.grade) problems.push(`gradeLevel ${book.gradeLevel} doesn't match its folder ${where.grade}`);

  const { licence, published } = book.source;
  if (licence === 'public-domain' && published > lastPublicDomainYear(today)) {
    problems.push(`published ${published} is after ${lastPublicDomainYear(today)}, so it isn't public domain in the US yet`);
  }
  if (licence === 'cc-by-4.0' && !/CC BY 4\.0/.test(book.attribution)) {
    problems.push('a CC BY 4.0 book must say "CC BY 4.0" in its attribution');
  }
  if (bookStrings(book).some((s) => /gutenberg/i.test(s))) {
    problems.push('mentions Gutenberg: its name must be removed from everything a reader sees');
  }

  const { leaveOut, clear } = flaggedTerms(book);
  if (leaveOut.size) problems.push(`uses ${[...leaveOut].join(', ')}: leave this book out`);
  const allowed = new Set((book.review.allowedTerms ?? []).map((t) => t.term.toLowerCase()));
  const uncleared = [...clear].filter((t) => !allowed.has(t));
  if (uncleared.length) problems.push(`uses ${uncleared.join(', ')}: read each use, then clear it in review.allowedTerms or leave the book out`);
  const stale = [...allowed].filter((t) => !clear.has(t));
  if (stale.length) problems.push(`review.allowedTerms lists ${stale.join(', ')}, which the book no longer uses`);

  const used = new Set<string>();
  book.chapters.forEach((chapter, c) =>
    chapter.blocks.forEach((block, b) => {
      const at = `chapter ${c + 1} block ${b}`;
      if (block.type === 'img') {
        used.add(block.src);
        if (!images.has(block.src)) problems.push(`${at}: picture ${block.src} isn't in images/`);
        if (/^\[|^(illustration|image|picture)\.?$/i.test(block.alt.trim())) problems.push(`${at}: alt text must describe the picture`);
      }
      for (const line of block.type === 'verse' ? block.lines : [blockText(block)]) {
        if ((line.match(/_/g) ?? []).length % 2) problems.push(`${at}: unpaired _ (italics) in "${line.slice(0, 50)}"`);
      }
    })
  );
  for (const file of images) if (!used.has(file)) problems.push(`images/${file} isn't used`);
  if (book.layout === 'picture' && !used.size) problems.push('a picture book needs pictures');
  return problems;
}

/** Every book under `dir`, with the problems found, each prefixed by its path. */
export function loadBooks(dir = CONTENT_BOOKS_DIR, today = new Date()): { books: BookFile[]; problems: string[] } {
  const books: BookFile[] = [];
  const problems: string[] = [];
  if (!existsSync(dir)) return { books, problems };
  const ids = new Set<string>();
  for (const grade of readdirSync(dir).filter((g) => !g.startsWith('.') && !g.endsWith('.md')).sort()) {
    for (const id of readdirSync(join(dir, grade)).filter((d) => !d.startsWith('.')).sort()) {
      const folder = join(dir, grade, id);
      const where = `${grade}/${id}`;
      let book: BookFile;
      try {
        book = JSON.parse(readFileSync(join(folder, 'book.json'), 'utf8')) as BookFile;
      } catch (err) {
        problems.push(`${where}: ${(err as Error).message}`);
        continue;
      }
      const imageDir = join(folder, 'images');
      const images = new Set(existsSync(imageDir) ? readdirSync(imageDir).filter((f) => !f.startsWith('.')) : []);
      problems.push(...bookProblems(book, { grade, id }, images, today).map((p) => `${where}: ${p}`));
      if (ids.has(id)) problems.push(`${where}: another grade already has a book with id ${id}`);
      ids.add(id);
      books.push(book);
    }
  }
  return { books, problems };
}

/** What the API keeps: each book's chapter count, by id. */
export function bookCatalog(books: BookFile[]): Record<string, number> {
  return Object.fromEntries(books.map((b) => [b.id, b.chapters.length]).sort(([a], [b]) => String(a).localeCompare(String(b))));
}

export function catalogSource(catalog: Record<string, number>): string {
  const lines = Object.entries(catalog).map(([id, chapters]) => `  '${id}': ${chapters},`);
  return [
    '// Written by `npm run books:verify -- --write-catalog` from content/books: each',
    "// library book's id and chapter count. A unit test fails when it's stale.",
    'export const BOOK_CHAPTERS: Readonly<Record<string, number>> = {',
    ...lines,
    '};',
    '',
  ].join('\n');
}
