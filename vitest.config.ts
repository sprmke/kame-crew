import { defineConfig } from 'vitest/config';

// Pure logic only for now (lib/). No DOM or Next.js runtime needed. Widen `include` (and add
// `environment: 'jsdom'`) when the first component test needs one.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts'],
  },
});
