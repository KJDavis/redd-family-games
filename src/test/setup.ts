import '@testing-library/jest-dom/vitest';

// jsdom does not provide atob/btoa with latin1 encoding needed for JWT parsing
if (typeof globalThis.atob === 'undefined' || typeof globalThis.btoa === 'undefined') {
  globalThis.atob = (data: string) => Buffer.from(data, 'base64').toString('latin1');
  globalThis.btoa = (data: string) => Buffer.from(data, 'latin1').toString('base64');
}
