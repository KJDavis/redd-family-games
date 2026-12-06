#!/usr/bin/env node

/**
 * Make a new game from the starter template.
 *
 *   npm run new-game -- space-dodge "Space Dodge" --author "Sariah D"
 *
 * Copies templates/phaser-starter/ to games/<slug>/ and sets its title and author.
 * The launcher and the build pick it up automatically.
 */

import { cpSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { fileURLToPath } from 'url';

const SLUG_PATTERN = /^[a-z][a-z0-9-]{1,39}$/;

/** "space-dodge" -> "Space Dodge" */
export function titleFromSlug(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Splits the command-line words into { slug, title, author }.
 * "--author <name>" can go anywhere; the first other word is the folder name
 * and the rest make the title.
 */
export function parseArgs(args) {
  const words = [...args];
  const flag = words.indexOf('--author');
  const author = flag === -1 ? '' : (words[flag + 1] ?? '').trim();
  const rest = flag === -1 ? words : words.filter((_, i) => i !== flag && i !== flag + 1);
  const [slug = '', ...titleWords] = rest;
  return { slug, title: titleWords.join(' '), author };
}

function escapeHtml(text) {
  return text.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
}

/**
 * Creates games/<slug>/ from the template. Returns the new folder's path.
 * Throws with a friendly message if the name is bad or already taken.
 */
export function createGame({ root, slug, title, author, template = 'phaser-starter' }) {
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(
      `"${slug}" can't be a folder name. Use lowercase letters, numbers, and dashes, like "space-dodge".`
    );
  }
  const templateDir = join(root, 'templates', template);
  if (!existsSync(templateDir)) {
    throw new Error(`There's no template called "${template}" in templates/.`);
  }
  const gameDir = join(root, 'games', slug);
  if (existsSync(gameDir)) {
    throw new Error(`games/${slug} already exists. Pick a different name.`);
  }

  const finalTitle = (title ?? '').trim() || titleFromSlug(slug);
  cpSync(templateDir, gameDir, { recursive: true });

  const infoPath = join(gameDir, 'game.json');
  const info = JSON.parse(readFileSync(infoPath, 'utf8'));
  writeFileSync(
    infoPath,
    `${JSON.stringify(
      { ...info, title: finalTitle, description: '', emoji: '🎮', author: (author ?? '').trim(), draft: true },
      null,
      2
    )}\n`
  );

  const htmlPath = join(gameDir, 'index.html');
  const html = readFileSync(htmlPath, 'utf8');
  writeFileSync(htmlPath, html.replace(/<title>.*<\/title>/, `<title>${escapeHtml(finalTitle)}</title>`));

  return gameDir;
}

function main() {
  const { slug, title, author } = parseArgs(process.argv.slice(2));
  if (!slug) {
    console.error('Usage: npm run new-game -- <folder-name> ["Game Title"] [--author "Name"]');
    process.exit(1);
  }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  try {
    createGame({ root, slug, title, author });
    console.log(`🎮 Made games/${slug}/`);
    console.log(`   Run "npm run dev" and open http://localhost:3090/games/${slug}/`);
  } catch (error) {
    console.error(`❌ ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
