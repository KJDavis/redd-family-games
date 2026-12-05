import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));

/**
 * Every folder in games/ that has an index.html becomes its own page —
 * adding a game never requires editing this file.
 */
function gamePages(): Record<string, string> {
  return Object.fromEntries(
    readdirSync(`${root}games`, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(`${root}games/${entry.name}/index.html`))
      .map((entry) => [entry.name, `${root}games/${entry.name}/index.html`])
  );
}

// `base: './'` makes every built path relative, so the same dist/ works on
// GitHub Pages (/redd-family-games/) and on the family site (/games-app/).
export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  server: {
    port: 3090,
  },
  build: {
    outDir: 'dist',
    // Phaser alone is ~1.4 MB minified; games load it on demand, so don't warn.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        launcher: `${root}index.html`,
        ...gamePages(),
      },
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
    setupFiles: ['./test/setup.ts'],
  },
});
