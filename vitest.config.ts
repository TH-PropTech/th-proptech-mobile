import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Mirrors tsconfig.json's "paths": { "@/*": ["./src/*"] }.
// Vitest/Vite do not read tsconfig paths on their own; without this alias
// any `@/...` import resolves as a bare package specifier and fails with
// "Cannot find package '@/...'" at runtime. Tests that happened to pass
// despite missing this either never actually loaded the aliased module
// (type-only import, erased at transpile) or stubbed it via vi.mock, which
// replaces the specifier before real resolution runs.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    setupFiles: ['./src/test/mocks/keyboard-controller.ts'],
  },
})
