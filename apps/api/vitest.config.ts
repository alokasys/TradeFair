import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    exclude: ['src/**/*.integration.test.ts'],
    environment: 'node',
    reporters: ['verbose'],
    testTimeout: 10000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.ts'],
      exclude: [
        'src/**/*.test.ts',
        'src/**/*.integration.test.ts',
        'src/test/**/*.ts',
        // CLI scripts — infrastructure, not business logic
        'src/lib/migrate.ts',
        'src/lib/seed.ts',
        'src/lib/seed-plan.ts',
        'src/lib/seed-generated.ts',
        'src/lib/verify-content.ts',
        'src/lib/standards-coverage.ts',
        'src/lib/content-pin-ids.ts',
        // External service clients — require live database/SMTP connections
        'src/lib/db.ts',
        'src/lib/email.ts',
        'src/lib/mongo-indexes.ts',
        // Entry-points
        'src/server.ts',
        'src/app.ts',
        // Startup validation — runs at import time, calls process.exit on failure
        'src/config/env.ts',
        // Type declarations
        'src/types/**/*.d.ts',
      ],
      threshold: {
        lines: 95,
        functions: 95,
        branches: 95,
        statements: 95,
      },
    },
  },
});
