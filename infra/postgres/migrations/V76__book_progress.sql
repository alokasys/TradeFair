-- V76: Library reading progress (v1.104.0). One row per student and book.
-- The place is a chapter and a block within it, not a page number: pages
-- change with the screen and the text size, so a block lets a book reopen at
-- the same spot on a phone or a laptop. Book ids come from content/books, and
-- the API checks them against its catalog before writing. Only additions, so
-- it's safe while the previous API is still serving.

CREATE TABLE book_progress (
  student_id  UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  book_id     TEXT NOT NULL CHECK (book_id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  chapter     INTEGER NOT NULL CHECK (chapter >= 0),
  block       INTEGER NOT NULL CHECK (block >= 0),
  percent     SMALLINT NOT NULL CHECK (percent BETWEEN 0 AND 100),
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ,
  PRIMARY KEY (student_id, book_id)
);
