import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@agents': path.resolve(__dirname, './agents'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // Endres sjelden, så telefonen slipper å hente dem på nytt ved hver ny versjon.
        manualChunks: {
          react: ['react', 'react-dom', 'scheduler'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
});
