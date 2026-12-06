import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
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

/**
 * A short label like "63406d1 · Dec 6" naming the commit this build came from,
 * so you can tell which version a phone has loaded. Games read it as __BUILD__.
 */
function buildLabel(command: string): string {
  let commit = 'unknown';
  try {
    commit = execSync('git rev-parse --short HEAD', { cwd: root }).toString().trim();
  } catch {
    // not a git checkout (e.g. a zip download) — keep "unknown"
  }
  const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' });
  return command === 'serve' ? `${commit} · dev` : `${commit} · ${date}`;
}

// `base: './'` makes every built path relative, so the same dist/ works on
// GitHub Pages (/redd-family-games/) and on the family site (/games-app/).
export default defineConfig(({ command }) => ({
  base: './',
  define: {
    __BUILD__: JSON.stringify(buildLabel(command)),
  },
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
}));
