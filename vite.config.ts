import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages do projeto: https://manoelvictord.github.io/mapa-vivo/
export default defineConfig({
  base: '/mapa-vivo/',
  plugins: [react()],
});
