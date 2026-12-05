import { defineConfig } from 'vitest/config';

// What `ng test` adds to its own Vitest configuration, for both projects.
// A test that takes a second alone can take five while the whole suite runs
// in parallel, and Vitest's default limit (5 s) then fails it for nothing. A
// test that hangs still fails, after fifteen seconds.
export default defineConfig({
  test: { testTimeout: 15_000 },
});
