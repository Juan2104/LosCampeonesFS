import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'https://loscampeonesmk.com.ar/api', // puerto de tu backend
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
