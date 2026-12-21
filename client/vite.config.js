import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // O front chama /api/... e o Vite repassa para o Express, então não precisa de CORS
    proxy: {
      '/api': process.env.API_URL || 'http://127.0.0.1:3333',
    },
  },
});
