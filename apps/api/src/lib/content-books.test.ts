import { describe, expect, it } from 'vitest';
import { BOOK_CHAPTERS } from '../modules/books/book-catalog.js';
import { bookCatalog, bookProblems, flaggedTerms, loadBooks, type BookFile } from './content-books.js';

const TODAY = new Date('2026-12-05T00:00:00Z');

function book(overrides: Partial<BookFile> = {}): BookFile {
  return {
    id: 'the-little-test',
    title: 'The Little Test',
    author: 'A. Writer',
    gradeLevel: '3',
    layout: 'chapters',
    blurb: 'A short book that exists only to test the checker.',
    attribution: 'A. Writer, 1910. Public domain.',
    source: { licence: 'public-domain', published: 1910, edition: 'First edition', url: 'https://example.org/book' },
    review: { reviewedBy: 'Reviewer', reviewedAt: '2026-12-05', method: 'Read in full.' },
    chapters: [
      {
        title: 'The Beginning',
        blocks: [
          { type: 'p', text: 'Once there was a _very_ small test.' },
          { type: 'img', src: 'test-1.png', alt: 'A small test sits on a desk.', width: 400, height: 300 },
          { type: 'verse', lines: ['Line one,', 'line two.'] },
        ],
      },
    ],
    ...overrides,
  };
}

const where = { grade: '3', id: 'the-little-test' };
const images = new Set(['test-1.png']);
const problems = (b: BookFile, imgs = images) => bookProblems(b, where, imgs, TODAY);
const withText = (text: string) =>
  book({ chapters: [{ title: 'One', blocks: [{ type: 'p', text }, { type: 'img', src: 'test-1.png', alt: 'A test.', width: 400, height: 300 }] }] });

describe('library books in content/books', () => {
  const { books, problems: found } = loadBooks(undefined, TODAY);

  it('have no problems', () => {
    expect(found).toEqual([]);
    expect(books.length).toBeGreaterThan(0);
  });

  it('match the API catalog (run npm run books:verify -- --write-catalog after changing a book)', () => {
    expect(BOOK_CHAPTERS).toEqual(bookCatalog(books));
  });
});

describe('bookProblems', () => {
  it('passes a good book', () => {
    expect(problems(book())).toEqual([]);
  });

  it('requires the folder to match the id and grade', () => {
    expect(bookProblems(book(), { grade: '4', id: 'other' }, images, TODAY)).toEqual([
      'id "the-little-test" doesn\'t match its folder "other"',
      "gradeLevel 3 doesn't match its folder 4",
    ]);
  });

  it('rejects a book not yet public domain in the US', () => {
    const late = book({ source: { ...book().source, published: 1931 } });
    expect(problems(late)).toEqual(["published 1931 is after 1930, so it isn't public domain in the US yet"]);
    expect(problems(book({ source: { ...book().source, published: 1930 } }))).toEqual([]);
  });

  it('requires a CC BY 4.0 book to say so in its attribution', () => {
    const cc = book({ source: { ...book().source, licence: 'cc-by-4.0', published: 2019 } });
    expect(problems(cc)).toEqual(['a CC BY 4.0 book must say "CC BY 4.0" in its attribution']);
    expect(problems({ ...cc, attribution: 'By A. Writer, Example Books, CC BY 4.0.' })).toEqual([]);
  });

  it('refuses any mention of Gutenberg a reader would see', () => {
    expect(problems(book({ attribution: 'From Project Gutenberg.' }))).toEqual([
      'mentions Gutenberg: its name must be removed from everything a reader sees',
    ]);
    expect(problems(withText('End of the Project Gutenberg EBook.'))).toHaveLength(1);
  });

  it('leaves out any book with a slur, whatever the context', () => {
    expect(problems(withText('They called the colt Darkie.'))).toEqual(['uses darkie: leave this book out']);
    expect(problems(book({ title: 'Ten Little Injuns' }))).toEqual(['uses injuns: leave this book out']);
    expect(problems(withText('The children called the elephant Blackie.'))).toEqual(['uses blackie: leave this book out']);
  });

  it('makes a reviewer clear each group label, and drop a clearance no longer needed', () => {
    const savage = withText('The Queen was savage with temper.');
    expect(problems(savage)).toEqual([
      'uses savage: read each use, then clear it in review.allowedTerms or leave the book out',
    ]);
    const cleared = { ...savage, review: { ...savage.review, allowedTerms: [{ term: 'savage', reason: 'Means bad-tempered.' }] } };
    expect(problems(cleared)).toEqual([]);
    expect(problems({ ...book(), review: cleared.review })).toEqual([
      'review.allowedTerms lists savage, which the book no longer uses',
    ]);
  });

  it('counts "Turk" and "Moor" only when capitalised', () => {
    expect([...flaggedTerms(withText('They walked across the moor.')).clear]).toEqual([]);
    expect([...flaggedTerms(withText('A Moor rode by.')).clear]).toEqual(['moor']);
  });

  it('checks pictures: on disk, described, and all used', () => {
    expect(problems(book(), new Set())).toEqual(["chapter 1 block 1: picture test-1.png isn't in images/"]);
    expect(problems(book(), new Set(['test-1.png', 'spare.png']))).toEqual(["images/spare.png isn't used"]);
    const placeholder = book({
      chapters: [{ title: 'One', blocks: [{ type: 'img', src: 'test-1.png', alt: '[Illustration]', width: 400, height: 300 }] }],
    });
    expect(problems(placeholder)).toEqual(['chapter 1 block 0: alt text must describe the picture']);
  });

  it('requires italics markers in pairs', () => {
    expect(problems(withText('A _very small test.'))).toEqual(['chapter 1 block 0: unpaired _ (italics) in "A _very small test."']);
  });

  it('requires pictures in a picture book', () => {
    const noPictures = book({ layout: 'picture', chapters: [{ title: 'One', blocks: [{ type: 'p', text: 'Words only.' }] }] });
    expect(problems(noPictures, new Set())).toEqual(['a picture book needs pictures']);
  });

  it('rejects a misspelled field', () => {
    const typo = { ...book(), blrub: 'x' } as unknown as BookFile;
    expect(problems(typo)[0]).toMatch(/^schema: \/ must NOT have additional properties/);
  });
});
