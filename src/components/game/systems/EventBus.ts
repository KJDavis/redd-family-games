type EventCallback = (...args: unknown[]) => void;

/**
 * Lightweight event emitter for React ↔ Phaser communication.
 *
 * Phaser scenes emit events (e.g. 'npc-interact') that React overlays
 * subscribe to, and vice versa (e.g. 'dialog-closed' from React back
 * to the scene).
 */
export class EventBus {
  private readonly listeners = new Map<string, Set<EventCallback>>();

  on(event: string, callback: EventCallback): void {
    const existing = this.listeners.get(event);
    if (existing) {
      existing.add(callback);
    } else {
      this.listeners.set(event, new Set([callback]));
    }
  }

  off(event: string, callback: EventCallback): void {
    this.listeners.get(event)?.delete(callback);
  }

  emit(event: string, ...args: unknown[]): void {
    this.listeners.get(event)?.forEach((cb) => cb(...args));
  }

  removeAll(): void {
    this.listeners.clear();
  }
}
