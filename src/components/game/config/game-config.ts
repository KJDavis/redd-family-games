import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { ReunionGroundsScene } from '../scenes/ReunionGroundsScene';
import type { EventBus } from '../systems/EventBus';

export function createGameConfig(
  parent: HTMLDivElement,
  width: number,
  height: number,
  eventBus: EventBus
): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width,
    height,
    pixelArt: true,
    backgroundColor: '#f5f0e8',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, ReunionGroundsScene],
    callbacks: {
      preBoot: (game) => {
        // Attach the event bus to the game registry so scenes can access it
        game.registry.set('eventBus', eventBus);
      },
    },
  };
}
