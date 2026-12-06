import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Auth and booking tests share one SQLite file and reset it before each file.
    fileParallelism: false,
    hookTimeout: 30_000,
    testTimeout: 15_000,
  },
});
