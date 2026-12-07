import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    strictPort: false,
    watch: {
      ignored: [
        '**/android/**',
        '**/public/assets/**',
        '**/shots/**',
        '**/assets-src/**',
        '**/reference/**',
        '**/node_modules/**',
        '**/.git/**',
      ],
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  preview: {
    port: 4173,
    strictPort: false,
  },
});
