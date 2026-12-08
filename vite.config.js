import { defineConfig } from 'vite';

// Relative base so the build works from any folder (CrazyGames uploads a zip).
export default defineConfig({
  base: './',
  build: { target: 'es2020', chunkSizeWarningLimit: 2000, assetsInlineLimit: 0 },
  server: { host: true },
});
