import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Vite config.
//
// Dev:
//   - Proxies /api → http://localhost:4000 so the admin app can call the
//     backend without CORS dance and without hardcoding URLs.
//   - Listens on :5173 (the backend's CORS_ORIGINS already permits this).
// Prod:
//   - Builds a static bundle under `dist/`. Nginx serves it behind
//     `/admin/` (see Step 8 infra work).
//
// The `@route-buddy/contracts` alias resolves into the workspace package
// so we share schemas with backend + mobile without publishing.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@route-buddy/contracts': path.resolve(__dirname, '../packages/contracts/src/index.ts'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
