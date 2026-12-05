import Phaser from 'phaser';

/** Short screens (like a phone held sideways) get smaller titles and buttons. */
export function isShortScreen(scene: Phaser.Scene): boolean {
  return scene.scale.height < 500;
}

/**
 * A big clickable button for the menu screens.
 * Works with a mouse or a finger. It never gets wider than the screen.
 */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  width = 280,
  fontSize = 28,
): Phaser.GameObjects.Text {
  const fitWidth = Math.min(width, scene.scale.width - 24);
  // Narrow buttons get smaller words so they still fit.
  const fitFont = fitWidth < width ? Math.min(fontSize, 20) : fontSize;
  const button = scene.add
    .text(x, y, label, {
      fontSize: `${fitFont}px`,
      color: '#1a1a1a',
      backgroundColor: '#facc15',
      align: 'center',
      fixedWidth: fitWidth,
      padding: { x: 12, y: Math.round(fitFont * 0.4) },
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  // Light up when the mouse is over it.
  button.on('pointerover', () => button.setBackgroundColor('#fde68a'));
  button.on('pointerout', () => button.setBackgroundColor('#facc15'));
  button.on('pointerup', onClick);
  return button;
}

export interface ButtonInfo {
  label: string;
  onClick: () => void;
}

/**
 * A column of buttons from `top` down to the bottom of the screen.
 * On short screens they squeeze closer together and get smaller.
 */
export function stackButtons(scene: Phaser.Scene, top: number, buttons: ButtonInfo[], width = 280): void {
  const { width: screenWidth, height } = scene.scale;
  const gap = Math.min(80, (height - top - 12) / buttons.length);
  const fontSize = gap < 64 ? Math.max(16, Math.floor(gap * 0.4)) : 28;
  buttons.forEach((button, i) => {
    makeButton(scene, screenWidth / 2, top + gap * (i + 0.5), button.label, button.onClick, width, fontSize);
  });
}

/** A big title at the top of a menu screen. Returns where the buttons can start. */
export function makeTitle(scene: Phaser.Scene, words: string, size = 56): number {
  const short = isShortScreen(scene);
  const title = scene.add
    .text(scene.scale.width / 2, short ? 36 : Math.max(60, scene.scale.height * 0.12), words, {
      fontSize: `${short ? Math.round(size * 0.6) : size}px`,
      color: '#facc15',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: short ? 6 : 8,
      align: 'center',
    })
    .setOrigin(0.5);
  return title.y + title.height / 2 + (short ? 8 : 24);
}

/** Menu screens redraw themselves when the window changes size. */
export function redrawOnResize(scene: Phaser.Scene): void {
  const redraw = () => scene.scene.restart();
  scene.scale.on('resize', redraw);
  scene.events.once('shutdown', () => scene.scale.off('resize', redraw));
}

