import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'happy-dom',
    globals: true,
    setupFiles: './setupTests.ts',
    include: ['tests/**/*.test.{ts,tsx}']
  }
});
