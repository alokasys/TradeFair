import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { listMigrations, MIGRATIONS_DIR, runMigrations, type Migration } from './migrate.js';

/** In-memory stand-in for a pg client: tracks schema_migrations and which SQL ran. */
function fakeClient(opts: { historyTable?: boolean; usersTable?: boolean; applied?: number[]; failOn?: string } = {}) {
  let historyTable = opts.historyTable ?? false;
  const applied = new Set(opts.applied ?? []);
  const executed: string[] = [];
  let pending: number | null = null;
  return {
    executed,
    applied,
    async query(text: string, values?: unknown[]) {
      if (text.includes("to_regclass('public.schema_migrations')")) return { rows: [{ present: historyTable }] };
      if (text.includes("to_regclass('public.users')")) return { rows: [{ present: opts.usersTable ?? false }] };
      if (text.startsWith('CREATE TABLE IF NOT EXISTS schema_migrations')) { historyTable = true; return { rows: [] }; }
      if (text.startsWith('INSERT INTO schema_migrations')) {
        const v = values![0] as number;
        if (text.includes('ON CONFLICT')) applied.add(v);
        else pending = v;
        return { rows: [] };
      }
      if (text === 'SELECT version FROM schema_migrations') return { rows: [...applied].map((version) => ({ version })) };
      if (text === 'SELECT COUNT(*)::int AS n FROM schema_migrations') return { rows: [{ n: applied.size }] };
      if (text === 'BEGIN') { pending = null; return { rows: [] }; }
      if (text === 'COMMIT') { if (pending !== null) applied.add(pending); return { rows: [] }; }
      if (text === 'ROLLBACK') { pending = null; return { rows: [] }; }
      if (opts.failOn && text === opts.failOn) throw new Error('syntax error');
      executed.push(text);
      return { rows: [] };
    },
  };
}

const m = (version: number): Migration => ({ version, name: `m${version}`, sql: () => `-- sql ${version}` });
const quiet = { log: () => {} };

describe('listMigrations', () => {
  it('orders numerically, so V10 comes after V9 rather than before V1', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'mig-'));
    for (const f of ['V10__ten.sql', 'V1__one.sql', 'V2__two.sql', 'V9__nine.sql', 'README.md']) writeFileSync(path.join(dir, f), '');
    expect(listMigrations(dir).map((x) => x.version)).toEqual([1, 2, 9, 10]);
  });

  it('finds the repo migrations, V1 through the latest, with no gaps', () => {
    const versions = listMigrations(MIGRATIONS_DIR).map((x) => x.version);
    expect(versions[0]).toBe(1);
    expect(versions).toEqual(versions.map((_, i) => i + 1));
  });
});

describe('runMigrations', () => {
  it('applies everything in order on an empty database', async () => {
    const c = fakeClient();
    expect(await runMigrations(c, [m(1), m(2), m(10)], quiet)).toEqual([1, 2, 10]);
    expect(c.executed).toEqual(['-- sql 1', '-- sql 2', '-- sql 10']);
  });

  it('skips migrations already recorded', async () => {
    const c = fakeClient({ historyTable: true, applied: [1, 2] });
    expect(await runMigrations(c, [m(1), m(2), m(3)], quiet)).toEqual([3]);
    expect(c.executed).toEqual(['-- sql 3']);
  });

  it('refuses an existing database with no history instead of re-running V1 on it', async () => {
    const c = fakeClient({ usersTable: true });
    await expect(runMigrations(c, [m(1)], quiet)).rejects.toThrow(/--baseline-through/);
    expect(c.executed).toEqual([]);
  });

  it('baselines without executing, then applies only what is newer', async () => {
    const c = fakeClient({ usersTable: true });
    expect(await runMigrations(c, [m(1), m(2), m(3)], { ...quiet, baselineThrough: 2 })).toEqual([3]);
    expect(c.executed).toEqual(['-- sql 3']);
  });

  describe('baseline guards (a wrong baseline silently skips migrations forever)', () => {
    it('refuses a second baseline once history exists, so a later V11 can never be marked applied unrun', async () => {
      const c = fakeClient({ usersTable: true, historyTable: true, applied: [1, 2] });
      await expect(runMigrations(c, [m(1), m(2), m(3)], { ...quiet, baselineThrough: 3 })).rejects.toThrow(/already has history/);
      expect([...c.applied]).toEqual([1, 2]);
      expect(c.executed).toEqual([]);
    });

    it('refuses 0, which would otherwise disable the "existing tables, no history" refusal', async () => {
      const c = fakeClient({ usersTable: true });
      await expect(runMigrations(c, [m(1), m(2)], { ...quiet, baselineThrough: 0 })).rejects.toThrow(/between 1 and 2/);
      expect(c.executed).toEqual([]);
    });

    it('refuses a version beyond the newest migration on disk', async () => {
      const c = fakeClient({ usersTable: true });
      await expect(runMigrations(c, [m(1), m(2)], { ...quiet, baselineThrough: 5 })).rejects.toThrow(/between 1 and 2/);
    });

    it('refuses to baseline an empty database, which really needs the migrations run', async () => {
      const c = fakeClient();
      await expect(runMigrations(c, [m(1), m(2)], { ...quiet, baselineThrough: 2 })).rejects.toThrow(/empty database/);
      expect(c.executed).toEqual([]);
    });

    it('allows a baseline when the history table exists but is still empty', async () => {
      const c = fakeClient({ usersTable: true, historyTable: true });
      expect(await runMigrations(c, [m(1), m(2), m(3)], { ...quiet, baselineThrough: 2 })).toEqual([3]);
    });
  });

  it('rolls back a failing migration, records nothing for it, and stops', async () => {
    const c = fakeClient({ failOn: '-- sql 2' });
    await expect(runMigrations(c, [m(1), m(2), m(3)], quiet)).rejects.toThrow(/V2__m2 failed and was rolled back/);
    expect([...c.applied]).toEqual([1]);
    expect(c.executed).toEqual(['-- sql 1']);
  });
});
