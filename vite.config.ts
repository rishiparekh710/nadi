import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// `npm run dev` serves the app on :5173 and sends /api to the server on :8080 (`npm run server`)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { host: true, proxy: { '/api': { target: 'http://localhost:8080', changeOrigin: true } } },
  test: { include: ['tests/**/*.test.ts'] },
});
