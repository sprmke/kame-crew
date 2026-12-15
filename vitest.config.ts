import { defineConfig } from 'vitest/config';

// Pure logic only for now (lib/). No DOM or Next.js runtime needed; add
// `environment: 'jsdom'` per-file if a future test needs to render a component.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['lib/**/*.test.ts'],
  },
});
