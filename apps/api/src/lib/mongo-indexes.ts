/**
 * Indexes the API's MongoDB queries need, in the database MONGODB_URI names.
 * Idempotent. Default index names, so an equivalent index that already
 * exists counts as present instead of conflicting on its name.
 */
import type { Db } from 'mongodb';

export async function ensureMongoIndexes(db: Db): Promise<void> {
  await db.collection('questions').createIndexes([
    { key: { id: 1 }, unique: true },
    { key: { skillId: 1, status: 1 } },
    // Partial, so asking whether a math skill has passages costs nothing.
    { key: { skillId: 1, 'passage.id': 1 }, partialFilterExpression: { 'passage.id': { $exists: true } } },
  ]);
  // Covers hasResponse ({sessionId, questionId}) and a session's responses ({sessionId}).
  await db.collection('session_responses').createIndexes([{ key: { sessionId: 1, questionId: 1 } }]);
}
