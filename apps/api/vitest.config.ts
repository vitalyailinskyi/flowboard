import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Set before any app code is imported; dotenv never overrides existing variables
    env: {
      DATABASE_URL: 'postgresql://app:app@localhost:5433/trello_test',
      JWT_ACCESS_SECRET: 'test-secret-that-is-only-used-by-tests',
      WEB_ORIGIN: 'http://localhost:5173',
    },
    setupFiles: ['./src/test/setup.ts'],
    // All test files share one database, so run them one at a time
    fileParallelism: false,
  },
});
