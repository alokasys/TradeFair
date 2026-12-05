import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/test/**/*.integration.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 30_000,
    reporters: ['verbose'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://cognimesh:cognimesh_dev@localhost:5432/cognimesh',
      MONGODB_URI: 'mongodb://cognimesh:cognimesh_dev@localhost:27017/cognimesh?authSource=admin',
      REDIS_URL: 'redis://:cognimesh_dev@localhost:6379',
      JWT_SECRET: 'cognimesh-integration-test-secret-change-in-prod-xx',
      JWT_EXPIRY: '15m',
      REFRESH_TOKEN_EXPIRY: '30d',
      ADAPTIVE_ENGINE_URL: 'http://localhost:8000',
      SMTP_FROM: 'noreply@cognimesh.local',
    },
  },
});
