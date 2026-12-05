/**
 * Library books (content/books, checked by the API's `npm run books:verify`).
 * Pages get a book's summary at build time; the reader fetches one chapter at a
 * time from /books/<id>/<chapter>.json, and pictures from /books/<id>/<file>.
 */
export type BookBlock =
  | { type: 'p' | 'h'; text: string }
  | { type: 'verse'; lines: string[] }
  | { type: 'img'; src: string; alt: string; width: number; height: number };

export interface BookChapter {
  title: string;
  blocks: BookBlock[];
}

export interface BookSummary {
  id: string;
  title: string;
  author: string;
  illustrator?: string;
  gradeLevel: string;
  layout: 'picture' | 'chapters';
  blurb: string;
  attribution: string;
}

export interface BookMeta extends BookSummary {
  /** Each chapter's title and number of blocks. */
  chapters: Array<{ title: string; blocks: number }>;
}

export const chapterUrl = (bookId: string, chapter: number) => `/books/${bookId}/${chapter}.json`;
export const pictureUrl = (bookId: string, file: string) => `/books/${bookId}/${file}`;

/** Text with its _italics_ markers removed, for reading aloud. */
export const plainText = (text: string) => text.replace(/_/g, '');

export function blockSpeech(block: BookBlock): string {
  if (block.type === 'verse') return block.lines.map(plainText).join('\n');
  if (block.type === 'img') return '';
  return plainText(block.text);
}

/** How far through the book a place is, by blocks, from 0 to 100. */
export function percentThrough(book: BookMeta, chapter: number, block: number): number {
  const total = book.chapters.reduce((n, c) => n + c.blocks, 0);
  const before = book.chapters.slice(0, chapter).reduce((n, c) => n + c.blocks, 0);
  return Math.min(100, Math.round((100 * (before + block + 1)) / total));
}

/** A chapter's heading: "Chapter 3: The Pool of Tears", or "Chapter 3" for an untitled one. */
export function chapterLabel(book: BookMeta, chapter: number): string {
  const title = book.chapters[chapter]?.title ?? '';
  if (book.chapters.length === 1) return title;
  return title ? `Chapter ${chapter + 1}: ${title}` : `Chapter ${chapter + 1}`;
}

// Cover colours, each with white text above 7:1.
const COVERS = ['#1E3A8A', '#7C2D12', '#14532D', '#581C87', '#7F1D1D', '#134E4A', '#3730A3', '#713F12'];

export function coverColor(bookId: string): string {
  let h = 0;
  for (const ch of bookId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COVERS[h % COVERS.length]!;
}
