import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@aircraft/physics': fileURLToPath(new URL('../../packages/physics/src/index.ts', import.meta.url)),
      '@aircraft/avdb': fileURLToPath(new URL('../../packages/avdb/src/index.ts', import.meta.url)),
      '@aircraft/terrain': fileURLToPath(new URL('../../packages/terrain/src/index.ts', import.meta.url)),
      '@aircraft/copilot': fileURLToPath(new URL('../../packages/copilot/src/index.ts', import.meta.url)),
      '@aircraft/registry': fileURLToPath(new URL('../../packages/registry/src/index.ts', import.meta.url)),
      '@aircraft/shared': fileURLToPath(new URL('../../packages/shared/src/index.ts', import.meta.url)),
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
  },
});
