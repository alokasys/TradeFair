/**
 * MongoDB Question Bank Seed Script
 * Populates questions for all subjects and grade levels (K–8).
 *
 * Run with:  npm run db:seed  (from apps/api)
 *   or:      MONGODB_URI=... tsx src/lib/seed.ts
 */

import { MongoClient } from 'mongodb';
import { NOW } from './seed-helpers.js';
import { planSeed, type SeedDoc } from './seed-plan.js';
import { ensureMongoIndexes } from './mongo-indexes.js';
import { generatedQuestions } from './seed-generated.js';
import { loadContentItems } from './content-items.js';
import { loadPassageItems } from './content-passages.js';

const MONGODB_URI =
  process.env.MONGODB_URI ??
  'mongodb://cognimesh:cognimesh_dev@localhost:27017/cognimesh?authSource=admin';

// ── Question bank ─────────────────────────────────────────────────────────────

// Hand-written questions (content/items/), then programmatically generated
// ones (seed-generated.ts). A generated question is skipped when its exact
// prompt text, or its id, is already in the bank: the generator produces far
// more volume than can be hand-reviewed for duplicates, and a hand-written
// item keeps its pinned id after its prompt is edited, which would otherwise
// let the generated twin of its old prompt back in under the same id. The
// skipped ones are compared against content/generated-skips.tsv by db:verify;
// a hand-written prompt repeated is an error in the loader. A reading
// passage's questions (content/passages/) need only be unique on their own
// passage, so "What is the main idea?" can be asked of every passage, and
// they don't take a prompt away from the generated questions.
const questions: Array<Record<string, unknown> & { id: string; skillId: string; prompt: { text: string } }> = loadContentItems();
const skippedGenerated: Array<{ id: string; skillId: string; prompt: { text: string } }> = [];
{
  const seenPrompts = new Set(questions.map((q) => q.prompt.text));
  questions.push(...loadPassageItems());
  const seenIds = new Set(questions.map((q) => q.id));
  for (const q of generatedQuestions) {
    if (seenPrompts.has(q.prompt.text) || seenIds.has(q.id)) {
      skippedGenerated.push(q);
      continue;
    }
    seenPrompts.add(q.prompt.text);
    seenIds.add(q.id);
    questions.push(q);
  }
}

// ── Seed runner ───────────────────────────────────────────────────────────────

async function seed() {
  console.log(`Connecting to MongoDB…`);
  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    // No explicit db name — use whatever database the connection string
    // points at (same as apps/api/src/lib/db.ts's getMongoDB()), so seeded
    // questions land in the database the running API actually reads from.
    const db = client.db();
    const col = db.collection('questions');

    await ensureMongoIndexes(db);

    // Incremental: ids are deterministic (seed-helpers.ts questionId), so a
    // reseed only touches questions whose content changed. One ordered
    // bulkWrite: inserts and replacements, then archiving, and the first
    // error stops the rest. A failed run leaves duplicate active questions
    // rather than missing ones, and rerunning the seed finishes the job.
    const bank = questions as SeedDoc[];
    const stored = (await col
      .find({ createdBy: 'seed', $or: [{ status: { $ne: 'archived' } }, { id: { $in: bank.map((q) => q.id) } }] })
      .toArray()) as unknown as SeedDoc[];
    const plan = planSeed(stored, bank, NOW);
    console.log(`Plan: ${plan.inserted} to insert, ${plan.replaced} to replace, ${plan.unchanged} unchanged, ${plan.archived} to archive`);
    if (plan.ops.length) {
      const res = await col.bulkWrite(plan.ops as any[], { ordered: true });
      if (res.insertedCount !== plan.inserted || res.modifiedCount !== plan.replaced + plan.archived) {
        throw new Error(`Wrote ${res.insertedCount} inserts and ${res.modifiedCount} modifications, which doesn't match the plan`);
      }
    }
    console.log(`✓ ${plan.inserted} inserted, ${plan.replaced} replaced, ${plan.unchanged} unchanged, ${plan.archived} archived`);

    // Print breakdown by subject
    const breakdown = questions.reduce<Record<string, number>>((acc, q) => {
      const key = `${q.subject} Grade ${q.gradeLevel}`;
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});

    console.log('\nBreakdown:');
    Object.entries(breakdown).sort().forEach(([key, count]) => {
      console.log(`  ${key}: ${count} questions`);
    });

  } finally {
    await client.close();
    console.log('\nDone!');
  }
}

export { questions, skippedGenerated };

// Only auto-run when executed directly (`tsx src/lib/seed.ts`), not when
// another module (verify-content.ts) imports `questions` for inspection —
// otherwise every import would try to open a real MongoDB connection.
if (import.meta.url === `file://${process.argv[1]}`) {
  seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
