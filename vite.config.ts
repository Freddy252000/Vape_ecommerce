import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// In development the Express API runs on :4000 and Vite proxies /api to it, so the browser sees one origin.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { proxy: { '/api': { target: `http://localhost:${process.env.API_PORT ?? 4000}`, changeOrigin: false } } },
  preview: { proxy: { '/api': { target: `http://localhost:${process.env.API_PORT ?? 4000}` } } },
});
