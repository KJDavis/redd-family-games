import Phaser from 'phaser';

/**
 * A big clickable button for the menu screens.
 * Works with a mouse or a finger.
 */
export function makeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  width = 280,
): Phaser.GameObjects.Text {
  const button = scene.add
    .text(x, y, label, {
      fontSize: '28px',
      color: '#1a1a1a',
      backgroundColor: '#facc15',
      align: 'center',
      fixedWidth: width,
      padding: { x: 16, y: 12 },
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  // Light up when the mouse is over it.
  button.on('pointerover', () => button.setBackgroundColor('#fde68a'));
  button.on('pointerout', () => button.setBackgroundColor('#facc15'));
  button.on('pointerup', onClick);
  return button;
}

/** A big title at the top of a menu screen. */
export function makeTitle(scene: Phaser.Scene, words: string, size = 56): Phaser.GameObjects.Text {
  return scene.add
    .text(scene.scale.width / 2, Math.max(60, scene.scale.height * 0.15), words, {
      fontSize: `${size}px`,
      color: '#facc15',
      fontStyle: 'bold',
      stroke: '#000000',
      strokeThickness: 8,
      align: 'center',
    })
    .setOrigin(0.5);
}

/** Menu screens redraw themselves when the window changes size. */
export function redrawOnResize(scene: Phaser.Scene): void {
  const redraw = () => scene.scene.restart();
  scene.scale.on('resize', redraw);
  scene.events.once('shutdown', () => scene.scale.off('resize', redraw));
}
