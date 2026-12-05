import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// `base: './'` makes every built asset path relative, so the same `dist/`
// works on GitHub Pages (/<repo>/) and inside the family site (/quest-app/).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 3090,
  },
  build: {
    outDir: 'dist',
    // Phaser alone is ~1.2 MB minified; it's lazy-loaded, so don't warn.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
