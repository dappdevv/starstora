import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [svelte()],
  base: './', // Относительные пути для работы в IPFS
  build: {
    outDir: './dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  server: {
    port: 8080,
    strictPort: true,
 },
  preview: {
    port: 8080,
    strictPort: true,
  },
});