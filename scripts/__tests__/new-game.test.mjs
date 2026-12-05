import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { createGame, titleFromSlug } from '../new-game.mjs';

describe('titleFromSlug', () => {
  it('turns a folder name into a title', () => {
    expect(titleFromSlug('space-dodge')).toBe('Space Dodge');
  });
});

describe('createGame', () => {
  let root;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'games-'));
    const template = join(root, 'templates', 'phaser-starter');
    mkdirSync(join(template, 'src'), { recursive: true });
    mkdirSync(join(root, 'games'));
    writeFileSync(join(template, 'game.json'), JSON.stringify({ title: 'Star Catcher', emoji: '⭐' }));
    writeFileSync(join(template, 'index.html'), '<title>Star Catcher</title>');
    writeFileSync(join(template, 'src', 'main.ts'), '// game');
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('copies the template and sets the title', () => {
    const dir = createGame({ root, slug: 'space-dodge', title: 'Space <Dodge>' });
    expect(existsSync(join(dir, 'src', 'main.ts'))).toBe(true);
    expect(JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8'))).toMatchObject({
      title: 'Space <Dodge>',
      draft: true,
    });
    expect(readFileSync(join(dir, 'index.html'), 'utf8')).toBe('<title>Space &lt;Dodge&gt;</title>');
  });

  it('makes a title from the folder name when none is given', () => {
    const dir = createGame({ root, slug: 'space-dodge' });
    expect(JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8')).title).toBe('Space Dodge');
  });

  it('rejects bad folder names', () => {
    expect(() => createGame({ root, slug: 'Space Dodge' })).toThrow(/lowercase/);
    expect(() => createGame({ root, slug: '../escape' })).toThrow(/lowercase/);
  });

  it('refuses to overwrite an existing game', () => {
    createGame({ root, slug: 'space-dodge' });
    expect(() => createGame({ root, slug: 'space-dodge' })).toThrow(/already exists/);
  });
});
