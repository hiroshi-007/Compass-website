import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Treat Three.js binary model files as static assets instead of trying to parse
  // the binary .glb contents as JavaScript during Vite import analysis.
  assetsInclude: ['**/*.glb', '**/*.gltf'],
  base: './',
  build: {
    target: 'es2019',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          gsap: ['gsap']
        }
      }
    }
  }
});
