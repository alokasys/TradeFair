import type { Pool } from 'pg';

export interface BookProgress {
  bookId: string;
  chapter: number;
  block: number;
  percent: number;
  startedAt: string;
  updatedAt: string;
  finishedAt: string | null;
}

export interface ProgressInput {
  chapter: number;
  block: number;
  percent: number;
  finished: boolean;
}

const COLUMNS = `book_id AS "bookId", chapter, block, percent, started_at AS "startedAt",
  updated_at AS "updatedAt", finished_at AS "finishedAt"`;

export class BookProgressService {
  constructor(private readonly pool: Pool) {}

  /** A student's books, most recently read first. */
  async list(studentId: string): Promise<BookProgress[]> {
    const { rows } = await this.pool.query<BookProgress>(
      `SELECT ${COLUMNS} FROM book_progress WHERE student_id = $1 ORDER BY updated_at DESC`,
      [studentId]
    );
    return rows;
  }

  /** Saves the student's place. Finishing is recorded once and kept, even after rereading. */
  async save(studentId: string, bookId: string, input: ProgressInput): Promise<BookProgress> {
    const { rows } = await this.pool.query<BookProgress>(
      `INSERT INTO book_progress (student_id, book_id, chapter, block, percent, finished_at)
       VALUES ($1, $2, $3, $4, $5, CASE WHEN $6::boolean THEN now() END)
       ON CONFLICT (student_id, book_id) DO UPDATE SET
         chapter = EXCLUDED.chapter,
         block = EXCLUDED.block,
         percent = EXCLUDED.percent,
         updated_at = now(),
         finished_at = COALESCE(book_progress.finished_at, EXCLUDED.finished_at)
       RETURNING ${COLUMNS}`,
      [studentId, bookId, input.chapter, input.block, input.percent, input.finished]
    );
    return rows[0]!;
  }
}
