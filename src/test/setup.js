import '@testing-library/jest-dom/vitest';

// jsdom has no IntersectionObserver, which the Deals page uses
globalThis.IntersectionObserver = class {
  observe() {}
  disconnect() {}
};
