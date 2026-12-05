/**
 * What a reseed has to do, given the seeded questions already in MongoDB.
 * Pure, so it is unit-tested without a database; seed.ts runs the ops.
 */
import { createHash } from 'node:crypto';

export type SeedDoc = { id: string } & Record<string, unknown>;

// Owned by what happens after a question goes live, not by the bank.
// `status` is not among them: the bank decides it, so an item set to draft
// or review in its content file is pulled on the next reseed, and promoting
// it to active takes effect. A status changed only in the database is undone.
const RUNTIME_FIELDS = ['createdAt', 'responseCount', 'calibrationStatus', 'irt'] as const;
const NOT_CONTENT = new Set<string>(['_id', 'updatedAt', ...RUNTIME_FIELDS]);
// What grading depends on. If any of it changes, responses and calibration
// so far describe a different item. A passage's question is answered from
// the passage, so a changed passage makes a different item too.
const GRADED_FIELDS = ['questionType', 'options', 'answer', 'items', 'pairs', 'minCorrect', 'passage'] as const;

// Sorted keys, so the hash of a stored document matches the bank's version
// whatever order MongoDB returns its fields in.
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object') {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

const hashOf = (d: SeedDoc, keep: (k: string) => boolean) =>
  createHash('sha256').update(canonical(Object.fromEntries(Object.entries(d).filter(([k]) => keep(k))))).digest('hex');

export const contentHash = (d: SeedDoc) => hashOf(d, (k) => !NOT_CONTENT.has(k));
const gradedHash = (d: SeedDoc) => hashOf(d, (k) => (GRADED_FIELDS as readonly string[]).includes(k));

export type SeedPlan = {
  inserted: number;
  replaced: number;
  unchanged: number;
  archived: number;
  /** For one ordered bulkWrite: inserts, then replacements, then archiving. */
  ops: Record<string, unknown>[];
};

/**
 * `stored` is every seeded document that is active, plus any archived one
 * whose id is back in the bank. A changed question is replaced whole, so
 * fields its new version no longer has (an old `answer` after a type
 * change) don't linger and reach students. A removed question is archived,
 * not deleted, so answers recorded against it still resolve.
 */
export function planSeed(stored: SeedDoc[], bank: SeedDoc[], now: string): SeedPlan {
  const byId = new Map(stored.map((d) => [d.id, d]));
  const seen = new Set<string>();
  const plan: SeedPlan = { inserted: 0, replaced: 0, unchanged: 0, archived: 0, ops: [] };
  const replacements: Record<string, unknown>[] = [];

  for (const q of bank) {
    if (seen.has(q.id)) throw new Error(`Duplicate question id ${q.id}`);
    seen.add(q.id);
    const s = byId.get(q.id);
    if (!s) {
      plan.ops.push({ insertOne: { document: q } });
      plan.inserted++;
      continue;
    }
    const calibrated = s['calibrationStatus'] === 'calibrated';
    const recalibrate = calibrated && gradedHash(s) !== gradedHash(q);
    const changed = contentHash(s) !== contentHash(q) || (!calibrated && canonical(s['irt']) !== canonical(q['irt']));
    if (!changed) {
      plan.unchanged++;
      continue;
    }
    const kept = recalibrate
      ? { createdAt: s['createdAt'] ?? q['createdAt'] }
      : {
          createdAt: s['createdAt'] ?? q['createdAt'],
          responseCount: s['responseCount'] ?? q['responseCount'],
          calibrationStatus: s['calibrationStatus'] ?? q['calibrationStatus'],
          irt: calibrated ? s['irt'] : q['irt'],
        };
    replacements.push({ replaceOne: { filter: { id: q.id }, replacement: { ...q, ...kept, updatedAt: now } } });
    plan.replaced++;
  }

  const toArchive = stored.filter((d) => !seen.has(d.id) && d['status'] !== 'archived').map((d) => d.id);
  plan.ops.push(...replacements);
  if (toArchive.length) {
    plan.ops.push({ updateMany: { filter: { id: { $in: toArchive } }, update: { $set: { status: 'archived', updatedAt: now } } } });
  }
  plan.archived = toArchive.length;
  return plan;
}
