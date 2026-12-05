import Phaser from 'phaser';
import { REUNION_NPCS } from '../data/npcs';
import { REUNION_COLLECTIBLES } from '../data/collectibles';
import { REUNION_ZONES } from '../data/zones';
import { MAP_CONFIG } from '../data/map-config';
import type { EventBus } from '../systems/EventBus';
import type { GameNPC, PhotoFrameCollectible } from '../data/types';

interface NPCSprite extends Phaser.Physics.Arcade.Sprite {
  npcData: GameNPC;
}

interface CollectibleSprite extends Phaser.Physics.Arcade.Sprite {
  collectibleData: PhotoFrameCollectible;
  /** True once the corresponding puzzle has been solved (frame dims, no re-open) */
  collected: boolean;
}

/**
 * Main gameplay scene for the Reunion Grounds map.
 *
 * Handles tilemap rendering, player movement, NPC interaction zones,
 * and collectible pickups. Communicates with React via the EventBus.
 */
export class ReunionGroundsScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key>;
  private interactKey!: Phaser.Input.Keyboard.Key;
  private eventBus!: EventBus;
  private npcGroup!: Phaser.Physics.Arcade.Group;
  private collectibleGroup!: Phaser.Physics.Arcade.Group;
  private nearbyNpc: NPCSprite | null = null;
  private interactionLocked = false;
  private playerDirection = 'down';
  private interactPrompt!: Phaser.GameObjects.Text;
  private touchDirection = { x: 0, y: 0 };
  private currentZone: string | null = null;
  private zoneCheckTimer = 0;
  // WS-D: throttle footstep emission while walking
  private lastFootstepAt = 0;
  // WS-D: track which collectible has already emitted its enter-radius chime
  private nearbyCollectibleId: string | null = null;

  constructor() {
    super({ key: 'ReunionGroundsScene' });
  }

  create(): void {
    this.eventBus = this.registry.get('eventBus') as EventBus;

    this.createMap();
    this.createPlayer();
    this.createNPCs();
    this.createCollectibles();
    this.createInteractPrompt();
    this.setupInput();
    this.setupEventListeners();
    this.setupCamera();

    this.eventBus.emit('scene-ready');
  }

  override update(time: number, delta: number): void {
    if (this.interactionLocked) {
      this.player.setVelocity(0);
      return;
    }

    this.handleMovement(time);
    this.checkNPCProximity();
    this.checkCollectibleProximity();
    this.updateInteractPrompt();
    this.checkZoneEntry(delta);
  }

  // --- Map ---

  private createMap(): void {
    const map = this.make.tilemap({ key: MAP_CONFIG.assets.tilemap });
    const tileset = map.addTilesetImage('outdoor-tiles', MAP_CONFIG.assets.tileset);

    if (!tileset) return;

    // Ground layer
    const groundLayer = map.createLayer('Ground', tileset, 0, 0);
    groundLayer?.setDepth(0);

    // Decoration layer (trees, buildings, etc.)
    const decorLayer = map.createLayer('Decorations', tileset, 0, 0);
    decorLayer?.setDepth(1);

    // Collision layer
    const collisionLayer = map.createLayer('Collisions', tileset, 0, 0);
    if (collisionLayer) {
      collisionLayer.setCollisionByExclusion([-1]);
      collisionLayer.setVisible(false);
      collisionLayer.setDepth(0);

      // Store for physics setup after player creation
      this.data.set('collisionLayer', collisionLayer);
    }

    // Set world bounds
    this.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
  }

  // --- Player ---

  private createPlayer(): void {
    const { x, y } = MAP_CONFIG.playerStart;
    this.player = this.physics.add.sprite(x, y, 'player', 0);
    this.player.setCollideWorldBounds(true);
    this.player.setDepth(2);
    this.player.setSize(20, 20);
    this.player.setOffset(6, 12);

    // Add collision with tilemap
    const collisionLayer = this.data.get('collisionLayer') as Phaser.Tilemaps.TilemapLayer | undefined;
    if (collisionLayer) {
      this.physics.add.collider(this.player, collisionLayer);
    }
  }

  // --- NPCs ---

  private createNPCs(): void {
    this.npcGroup = this.physics.add.group({ immovable: true });

    for (const npcData of REUNION_NPCS) {
      const sprite = this.physics.add.sprite(
        npcData.position.x,
        npcData.position.y,
        npcData.spriteKey,
        0
      ) as NPCSprite;

      sprite.npcData = npcData;
      sprite.setImmovable(true);
      sprite.setDepth(2);
      this.npcGroup.add(sprite);
      this.addNpcIdleAnimations(sprite);
    }

    // NPC collision with player
    this.physics.add.collider(this.player, this.npcGroup);
  }

  /**
   * WS-D — Subtle idle bob (sin, ~4px, 1.2s) + occasional scale-pop wave
   * every 8–15s (jittered per NPC). Tweens target visual position/scale only
   * via the Phaser Tween Manager — physics body bounds are unaffected so
   * collision continues to work.
   */
  private addNpcIdleAnimations(sprite: NPCSprite): void {
    const baseY = sprite.y;
    this.tweens.add({
      targets: sprite,
      y: baseY - 4,
      duration: 600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const scheduleWave = () => {
      // Random delay 8-15s for each successive wave (jittered per NPC).
      const delay = Phaser.Math.Between(8000, 15000);
      this.time.delayedCall(delay, () => {
        if (!sprite.active || !sprite.scene) return;
        this.tweens.add({
          targets: sprite,
          scaleX: 1.1,
          scaleY: 1.1,
          duration: 200,
          yoyo: true,
          ease: 'Sine.easeOut',
          onComplete: () => {
            // Reset just in case ease overshoots minutely.
            sprite.setScale(1, 1);
            scheduleWave();
          },
        });
      });
    };
    scheduleWave();
  }

  // --- Collectibles ---

  private createCollectibles(): void {
    this.collectibleGroup = this.physics.add.group();

    for (const collectibleData of REUNION_COLLECTIBLES) {
      const sprite = this.physics.add.sprite(
        collectibleData.position.x,
        collectibleData.position.y,
        'collectible',
        0
      ) as CollectibleSprite;

      sprite.collectibleData = collectibleData;
      sprite.collected = false;
      sprite.setDepth(1);
      sprite.play('collectible-glow');

      // Gentle floating animation (WS-D will amp up when player is within 96px)
      this.tweens.add({
        targets: sprite,
        y: sprite.y - 4,
        duration: 1000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.collectibleGroup.add(sprite);
    }

    // Overlap detection — opens the puzzle scene instead of immediate pickup
    this.physics.add.overlap(
      this.player,
      this.collectibleGroup,
      (_player, collectible) => {
        const sprite = collectible as CollectibleSprite;
        this.openFramePuzzle(sprite);
      },
      undefined,
      this
    );
  }

  /**
   * Called when the player overlaps a photo-frame collectible.
   * Emits puzzle:open to open the React puzzle overlay.
   * Locks Phaser input until puzzle:solved or puzzle:skipped.
   * Frames that are already collected are silently skipped.
   *
   * WS-D — Fires a small particle burst at the frame location so the
   * pickup feels tactile before the overlay opens.
   */
  private openFramePuzzle(sprite: CollectibleSprite): void {
    if (sprite.collected || this.interactionLocked) return;
    this.interactionLocked = true;
    this.spawnFrameBurst(sprite.x, sprite.y);
    this.eventBus.emit('puzzle:open', { puzzleId: sprite.collectibleData.puzzleId });
  }

  /**
   * WS-D — Small particle burst (5–8 amber sparkles) that fades over 400ms.
   * Implemented as a handful of `Phaser.GameObjects.Arc` circles tweened
   * outward from the origin, which works without a dedicated particle
   * texture asset.
   */
  private spawnFrameBurst(x: number, y: number): void {
    const count = Phaser.Math.Between(5, 8);
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.2, 0.2);
      const distance = Phaser.Math.Between(18, 28);
      const sparkle = this.add.circle(x, y, 3, 0xffd166, 1);
      sparkle.setDepth(5);
      this.tweens.add({
        targets: sparkle,
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        alpha: 0,
        scale: 0.3,
        duration: 400,
        ease: 'Cubic.easeOut',
        onComplete: () => sparkle.destroy(),
      });
    }
  }

  /**
   * WS-D — Check each non-collected collectible for enter-radius (≤96px).
   * Emits `frame:approached` ONCE per enter event (debounced); SfxBridge
   * plays the chime.
   */
  private checkCollectibleProximity(): void {
    if (!this.collectibleGroup) return;
    const radius = 96;
    let inside: CollectibleSprite | null = null;

    for (const child of this.collectibleGroup.getChildren()) {
      const sprite = child as CollectibleSprite;
      if (sprite.collected) continue;
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        sprite.x,
        sprite.y
      );
      if (dist <= radius) {
        inside = sprite;
        break;
      }
    }

    const newId = inside?.collectibleData.id ?? null;
    if (newId !== this.nearbyCollectibleId) {
      // Fire chime only on enter (transition from null/other → this id).
      if (newId !== null) {
        this.eventBus.emit('frame:approached', { puzzleId: newId });
      }
      this.nearbyCollectibleId = newId;
    }
  }

  // --- Interact Prompt ---

  private createInteractPrompt(): void {
    const isTouchDevice =
      'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const promptText = isTouchDevice ? 'Tap Talk button' : 'Press SPACE to talk';

    this.interactPrompt = this.add.text(0, 0, promptText, {
      fontFamily: 'Inter, sans-serif',
      fontSize: '12px',
      color: '#ffffff',
      backgroundColor: '#8b4513cc',
      padding: { x: 6, y: 3 },
    });
    this.interactPrompt.setOrigin(0.5);
    this.interactPrompt.setDepth(10);
    this.interactPrompt.setVisible(false);
  }

  private updateInteractPrompt(): void {
    if (this.nearbyNpc && !this.interactionLocked) {
      this.interactPrompt.setPosition(
        this.nearbyNpc.x,
        this.nearbyNpc.y - 28
      );
      this.interactPrompt.setVisible(true);
    } else {
      this.interactPrompt.setVisible(false);
    }
  }

  // --- Input ---

  private setupInput(): void {
    if (!this.input.keyboard) return;

    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = {
      W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };
    this.interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.interactKey.on('down', () => {
      // NPC interaction is non-blocking (WS-C): emit, do not lock movement.
      // The puzzle gauntlet that used to lock here was deleted with DialogSystem.
      if (this.nearbyNpc && !this.interactionLocked) {
        this.eventBus.emit('npc-interact', this.nearbyNpc.npcData);
      }
    });
  }

  private handleMovement(time: number): void {
    const speed = MAP_CONFIG.playerSpeed;
    let vx = 0;
    let vy = 0;

    // Keyboard input
    const left = this.cursors.left.isDown || this.wasd.A.isDown;
    const right = this.cursors.right.isDown || this.wasd.D.isDown;
    const up = this.cursors.up.isDown || this.wasd.W.isDown;
    const down = this.cursors.down.isDown || this.wasd.S.isDown;

    if (left) vx = -speed;
    else if (right) vx = speed;

    if (up) vy = -speed;
    else if (down) vy = speed;

    // Touch input — overrides keyboard if active
    if (this.touchDirection.x !== 0 || this.touchDirection.y !== 0) {
      vx = this.touchDirection.x * speed;
      vy = this.touchDirection.y * speed;
    }

    // Normalize diagonal movement
    if (vx !== 0 && vy !== 0) {
      const factor = Math.SQRT1_2;
      vx *= factor;
      vy *= factor;
    }

    this.player.setVelocity(vx, vy);

    // Animation
    const isMoving = vx !== 0 || vy !== 0;
    if (vx < 0) {
      this.player.anims.play('player-walk-left', true);
      this.playerDirection = 'left';
    } else if (vx > 0) {
      this.player.anims.play('player-walk-right', true);
      this.playerDirection = 'right';
    } else if (vy < 0) {
      this.player.anims.play('player-walk-up', true);
      this.playerDirection = 'up';
    } else if (vy > 0) {
      this.player.anims.play('player-walk-down', true);
      this.playerDirection = 'down';
    } else {
      this.player.anims.play(`player-idle-${this.playerDirection}`, true);
    }

    // WS-D — emit a throttled `footstep` event while moving (350ms cadence).
    // SfxBridge in React listens and plays the SFX.
    if (isMoving && time - this.lastFootstepAt > 350) {
      this.lastFootstepAt = time;
      this.eventBus.emit('footstep');
    }
  }

  // --- NPC Proximity ---

  private checkNPCProximity(): void {
    const range = MAP_CONFIG.interactionRange;
    let closest: NPCSprite | null = null;
    let closestDist = Infinity;

    for (const child of this.npcGroup.getChildren()) {
      const npc = child as NPCSprite;
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        npc.x,
        npc.y
      );
      if (dist < range && dist < closestDist) {
        closest = npc;
        closestDist = dist;
      }
    }

    const hadNearby = this.nearbyNpc !== null;
    const hasNearby = closest !== null;
    this.nearbyNpc = closest;

    // Notify React when NPC proximity changes (for touch interact button)
    if (hadNearby !== hasNearby) {
      this.eventBus.emit('nearby-npc-changed', hasNearby);
    }
  }

  // --- Zone Detection ---

  private checkZoneEntry(delta: number): void {
    this.zoneCheckTimer += delta;
    if (this.zoneCheckTimer < 500) return;
    this.zoneCheckTimer = 0;

    const px = this.player.x;
    const py = this.player.y;

    let newZone: string | null = null;
    for (const zone of REUNION_ZONES) {
      const { x, y, width, height } = zone.bounds;
      if (px >= x && px <= x + width && py >= y && py <= y + height) {
        newZone = zone.id;
        break;
      }
    }

    if (newZone !== null && newZone !== this.currentZone) {
      this.currentZone = newZone;
      const zone = REUNION_ZONES.find((z) => z.id === newZone);
      if (zone) {
        this.eventBus.emit('zone-entered', { id: zone.id, name: zone.name });
      }
    }
  }

  // --- Event Listeners (React → Phaser) ---

  private setupEventListeners(): void {
    // puzzle:solved — dim the collected frame and unlock Phaser input
    const onPuzzleSolved = (payload: unknown) => {
      const { puzzleId } = payload as { puzzleId: string };
      for (const child of this.collectibleGroup.getChildren()) {
        const sprite = child as CollectibleSprite;
        if (sprite.collectibleData.puzzleId === puzzleId) {
          sprite.collected = true;
          // Dim the frame so kids know it's collected (WS-D will add particles)
          sprite.setAlpha(0.35);
          sprite.setTint(0x888888);
          this.tweens.killTweensOf(sprite);
          break;
        }
      }
      this.interactionLocked = false;
      this.touchDirection = { x: 0, y: 0 };
    };

    // puzzle:skipped — player closed the puzzle without solving; frame stays glowing
    const onPuzzleSkipped = () => {
      this.interactionLocked = false;
      this.touchDirection = { x: 0, y: 0 };
    };

    const onTouchMove = (dir: unknown) => {
      const d = dir as { x: number; y: number };
      this.touchDirection = { x: d.x, y: d.y };
    };

    const onTouchInteract = () => {
      // NPC interaction is non-blocking (WS-C). Emit only; do not lock movement.
      if (this.nearbyNpc && !this.interactionLocked) {
        this.eventBus.emit('npc-interact', this.nearbyNpc.npcData);
      }
    };

    // WS-D — Album completion shakes the camera briefly when the 6th
    // card lands. ≤200ms, magnitude ~0.005 (subtle, kid-friendly).
    const onAlbumUnlocked = (payload: unknown) => {
      const { total } = payload as { total: number };
      if (total >= 6) {
        this.cameras.main.shake(200, 0.005);
      }
    };

    this.eventBus.on('puzzle:solved', onPuzzleSolved);
    this.eventBus.on('puzzle:skipped', onPuzzleSkipped);
    this.eventBus.on('touch-move', onTouchMove);
    this.eventBus.on('touch-interact', onTouchInteract);
    this.eventBus.on('album:unlocked', onAlbumUnlocked);

    // Clean up on scene shutdown
    this.events.on('shutdown', () => {
      this.eventBus.off('puzzle:solved', onPuzzleSolved);
      this.eventBus.off('puzzle:skipped', onPuzzleSkipped);
      this.eventBus.off('touch-move', onTouchMove);
      this.eventBus.off('touch-interact', onTouchInteract);
      this.eventBus.off('album:unlocked', onAlbumUnlocked);
    });
  }

  // --- Camera ---

  private setupCamera(): void {
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setZoom(2);
    this.cameras.main.setBounds(
      0,
      0,
      MAP_CONFIG.widthInTiles * MAP_CONFIG.tileSize,
      MAP_CONFIG.heightInTiles * MAP_CONFIG.tileSize
    );
  }
}
