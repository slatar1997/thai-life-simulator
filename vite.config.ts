import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || './',
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    exclude: ['@huggingface/transformers', 'onnxruntime-node', 'sharp'],
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: {
      external: ['onnxruntime-node', 'sharp'],
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'data-careers': ['./src/data/careers/index.ts'],
          'data-events': ['./src/data/events/index.ts'],
        },
      },
    },
  },
});
