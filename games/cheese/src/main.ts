import Phaser from 'phaser';
import '@shared/theme.css';
import { LevelsScene } from './LevelsScene';
import { MenuScene } from './MenuScene';
import { PlayScene } from './PlayScene';
import { SettingsScene } from './SettingsScene';

// This starts the game. Phaser draws everything inside <div id="game">.
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#7dd3fc',
  // RESIZE = the game fills the whole browser window, whatever its size.
  scale: { mode: Phaser.Scale.RESIZE, width: '100%', height: '100%' },
  // Arcade physics gives things speed and lets us check when they touch.
  physics: { default: 'arcade' },
  // The first scene in the list is the one that starts. That's the menu!
  scene: [MenuScene, PlayScene, LevelsScene, SettingsScene],
});
