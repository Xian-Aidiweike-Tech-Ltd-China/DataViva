// Mock import.meta for Vite-specific features
// This must run BEFORE any modules are loaded, so it's in setupFiles (not setupFilesAfterEnv)
// This is needed because Jest doesn't support import.meta natively

// Create a mock glob function that returns an empty object (for test environment)
const mockGlob = () => ({});

// Define import.meta mock on globalThis BEFORE any modules are loaded
Object.defineProperty(globalThis, 'import', {
  value: {
    meta: {
      env: {
        DEV: process.env.NODE_ENV === 'development' || process.env.NODE_ENV !== 'production',
        PROD: process.env.NODE_ENV === 'production',
        MODE: process.env.NODE_ENV || 'development',
        VITE_APP_TITLE: 'DataViva',
      },
      glob: mockGlob,
    }
  },
  writable: true,
  configurable: true
});

// Also set it on global for compatibility
(global as any).import = {
  meta: {
    env: {
      DEV: process.env.NODE_ENV === 'development' || process.env.NODE_ENV !== 'production',
      PROD: process.env.NODE_ENV === 'production',
      MODE: process.env.NODE_ENV || 'development',
      VITE_APP_TITLE: 'DataViva',
    },
    glob: mockGlob,
  }
};
