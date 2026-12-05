// MongoDB first-start init. Intentionally creates nothing.
//
// Indexes live in apps/api/src/lib/mongo-indexes.ts and are created by the API
// at startup and by every content seed, in the database MONGODB_URI names
// (`cognimesh`). This script used to create them, plus a validator, in a
// database called `mindmesh` that nothing reads, which hid the fact that the
// app's collections had no indexes at all (fixed in v1.37.8).
