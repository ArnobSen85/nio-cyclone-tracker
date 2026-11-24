import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' = relative links, so the built site works at any address
// (https://USER.github.io/REPO/, a department sub-folder, or a custom domain).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true },
});
