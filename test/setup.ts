import '@testing-library/jest-dom/vitest';

// Node 25+ has its own built-in localStorage, which is `undefined` unless Node is
// started with --localstorage-file. Vitest sees that Node "already has" localStorage
// and skips copying jsdom's working one, so code that saves (like Quest's gameStore)
// crashes. When that happens, put in a simple in-memory storage instead.
class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() {
    return this.data.size;
  }
  clear() {
    this.data.clear();
  }
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  key(index: number) {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
  setItem(key: string, value: string) {
    this.data.set(key, String(value));
  }
}
for (const name of ['localStorage', 'sessionStorage'] as const) {
  if (globalThis[name] === undefined) {
    Object.defineProperty(globalThis, name, { value: new MemoryStorage(), configurable: true, writable: true });
  }
}

// jsdom does not provide atob/btoa with latin1 encoding needed for JWT parsing
if (typeof globalThis.atob === 'undefined' || typeof globalThis.btoa === 'undefined') {
  globalThis.atob = (data: string) => Buffer.from(data, 'base64').toString('latin1');
  globalThis.btoa = (data: string) => Buffer.from(data, 'latin1').toString('base64');
}
