// Written by `npm run books:verify -- --write-catalog` from content/books: each
// library book's id and chapter count. A unit test fails when it's stale.
export const BOOK_CHAPTERS: Readonly<Record<string, number>> = {
  'a-christmas-carol': 5,
  'alices-adventures-in-wonderland': 12,
  'bambi': 25,
  'dorothy-and-the-wizard-in-oz': 20,
  'jataka-tales': 17,
  'the-adventures-of-pinocchio': 36,
  'the-marvelous-land-of-oz': 24,
  'the-prisoner-of-zenda': 22,
  'the-story-of-a-fierce-bad-rabbit': 1,
  'the-story-of-miss-moppet': 1,
  'the-strange-case-of-dr-jekyll-and-mr-hyde': 10,
  'the-tale-of-benjamin-bunny': 1,
  'the-tale-of-jemima-puddle-duck': 1,
  'the-tale-of-peter-rabbit': 1,
  'the-tale-of-tom-kitten': 1,
  'the-velveteen-rabbit': 1,
  'the-wonderful-wizard-of-oz': 24,
  'winnie-the-pooh': 10,
};
