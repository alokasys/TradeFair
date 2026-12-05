/**
 * Applies infra/postgres/migrations/V<n>__*.sql in numeric order, each in
 * its own transaction, recording applied versions in schema_migrations.
 *
 *   npm run db:migrate                          # apply pending migrations
 *   npm run db:migrate -- --baseline-through=10 # existing DB: record V1..V10 as applied without running them
 *
 * Uses DATABASE_URL directly rather than lib/db.ts, which would require
 * every API env var and open MongoDB/Redis connections.
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export const MIGRATIONS_DIR = fileURLToPath(new URL('../../../../infra/postgres/migrations', import.meta.url));

export type Migration = { version: number; name: string; sql: () => string };

export function listMigrations(dir: string): Migration[] {
  return readdirSync(dir)
    .map((file) => ({ file, match: /^V(\d+)__(.+)\.sql$/.exec(file) }))
    .filter((f): f is { file: string; match: RegExpExecArray } => f.match !== null)
    .map(({ file, match }) => ({
      version: Number(match[1]),
      name: match[2]!,
      sql: () => readFileSync(path.join(dir, file), 'utf8'),
    }))
    // Numeric, not lexical: V10 must run after V9, not before V1.
    .sort((a, b) => a.version - b.version);
}

type Queryable = { query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

export async function runMigrations(
  client: Queryable,
  migrations: Migration[],
  options: { baselineThrough?: number; log?: (msg: string) => void } = {}
): Promise<number[]> {
  const log = options.log ?? ((msg: string) => process.stdout.write(`${msg}\n`));

  const history = await client.query(`SELECT to_regclass('public.schema_migrations') IS NOT NULL AS present`);
  const hasHistoryTable = Boolean(history.rows[0]!['present']);
  const existing = await client.query(`SELECT to_regclass('public.users') IS NOT NULL AS present`);
  const hasTables = Boolean(existing.rows[0]!['present']);

  if (options.baselineThrough === undefined) {
    if (!hasHistoryTable && hasTables) {
      throw new Error(
        'This database already has tables but no schema_migrations history. ' +
          'Record what it already has once with --baseline-through=<last applied version>.'
      );
    }
  } else {
    // A baseline marks migrations applied without running them, so it is
    // only safe once, on a database that really has them and no history yet.
    // Anything else would silently skip a migration forever.
    const n = options.baselineThrough;
    const highest = migrations.at(-1)?.version ?? 0;
    if (!Number.isInteger(n) || n < 1 || n > highest) {
      throw new Error(`--baseline-through must be between 1 and ${highest}, got ${n}`);
    }
    if (!hasTables) {
      throw new Error('Refusing to baseline an empty database; run plain migrations instead.');
    }
    if (hasHistoryTable) {
      const recorded = await client.query('SELECT COUNT(*)::int AS n FROM schema_migrations');
      if (Number(recorded.rows[0]!['n']) > 0) {
        throw new Error('schema_migrations already has history; --baseline-through is only for the first run.');
      }
    }
  }

  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version    INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);

  if (options.baselineThrough !== undefined) {
    for (const m of migrations.filter((m) => m.version <= options.baselineThrough!)) {
      await client.query(
        'INSERT INTO schema_migrations (version, name) VALUES ($1, $2) ON CONFLICT (version) DO NOTHING',
        [m.version, m.name]
      );
    }
    log(`Baselined through V${options.baselineThrough}`);
  }

  const applied = new Set(
    (await client.query('SELECT version FROM schema_migrations')).rows.map((r) => Number(r['version']))
  );

  const ran: number[] = [];
  for (const m of migrations.filter((m) => !applied.has(m.version))) {
    await client.query('BEGIN');
    try {
      await client.query(m.sql());
      await client.query('INSERT INTO schema_migrations (version, name) VALUES ($1, $2)', [m.version, m.name]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw new Error(`V${m.version}__${m.name} failed and was rolled back: ${(err as Error).message}`);
    }
    log(`Applied V${m.version}__${m.name}`);
    ran.push(m.version);
  }
  if (ran.length === 0) log('No pending migrations');
  return ran;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const baselineArg = process.argv.find((a) => a.startsWith('--baseline-through='));
  const baselineThrough = baselineArg ? Number(baselineArg.split('=')[1]) : undefined;
  if (baselineArg && !Number.isInteger(baselineThrough)) throw new Error(`Bad ${baselineArg}`);
  if (!process.env['DATABASE_URL']) throw new Error('DATABASE_URL is required');

  const client = new pg.Client({ connectionString: process.env['DATABASE_URL'] });
  await client.connect();
  try {
    await runMigrations(client, listMigrations(MIGRATIONS_DIR), baselineThrough === undefined ? {} : { baselineThrough });
  } finally {
    await client.end();
  }
}
