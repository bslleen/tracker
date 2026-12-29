import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Separate from vite.config.ts's jsdom-based unit test run: these tests hit
// a real Firestore emulator over the network (see firestore-rules/), so they
// default to Node, not jsdom, and must never run as part of the default
// `npm test` (which shouldn't require the emulator to be up). Invoked via
// `npm run test:rules`, which starts/stops the emulator around this run.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    globals: true,
    include: ['firestore-rules/**/*.test.{ts,tsx}'],
    testTimeout: 20_000,
    // Both files share one emulator, and each clears its own project between tests.
    fileParallelism: false,
  },
})
