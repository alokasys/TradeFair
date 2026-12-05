/**
 * npm run books:verify [-- --write-catalog]
 *
 * Checks every library book (content-books.ts) and prints each one's size and
 * Flesch-Kincaid grade against the CCSS band for its shelf, as a warning: a
 * classic sits on a shelf for its content as well as its sentences. Fails when
 * a book has a problem or the API's catalog is stale; --write-catalog rewrites
 * the catalog.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import rs from 'text-readability';
import { blockText, bookCatalog, catalogSource, loadBooks } from './content-books.js';
import { sentenceCount } from './content-checks.js';

const CATALOG = fileURLToPath(new URL('../modules/books/book-catalog.ts', import.meta.url));

// CCSS Appendix A supplement, Figure 1. Pre-K to grade 1 are read aloud.
const FK_BANDS: Record<string, [number, number]> = {
  '2': [1.98, 5.34],
  '3': [1.98, 5.34],
  '4': [4.51, 7.73],
  '5': [4.51, 7.73],
  '6': [6.51, 10.34],
  '7': [6.51, 10.34],
  '8': [6.51, 10.34],
};

const { books, problems } = loadBooks();
for (const book of books) {
  const prose = book.chapters.flatMap((c) => c.blocks.filter((b) => b.type === 'p').map((b) => blockText(b).replace(/_/g, '')));
  const all = prose.join(' ');
  const words = rs.lexiconCount(all);
  const fk = words ? (0.39 * words) / sentenceCount(prose) + (11.8 * rs.syllableCount(all)) / words - 15.59 : 0;
  const band = FK_BANDS[book.gradeLevel];
  const pictures = book.chapters.flatMap((c) => c.blocks).filter((b) => b.type === 'img').length;
  const note = band && (fk < band[0] || fk > band[1]) ? `  ⚠ outside the grade ${book.gradeLevel} band, ${band[0]} to ${band[1]}` : '';
  process.stdout.write(
    `${book.gradeLevel.padEnd(2)} ${book.id}: ${book.chapters.length} chapters, ${words.toLocaleString('en-US')} words, ${pictures} pictures, FK ${fk.toFixed(1)}${note}\n`
  );
}

const source = catalogSource(bookCatalog(books));
if (process.argv.includes('--write-catalog')) {
  if (problems.length === 0) writeFileSync(CATALOG, source);
} else if (readFileSync(CATALOG, 'utf8') !== source) {
  problems.push('modules/books/book-catalog.ts is stale: run npm run books:verify -- --write-catalog');
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}
process.stdout.write(`\n${books.length} books, no problems.\n`);
