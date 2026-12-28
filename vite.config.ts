import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

const version = `${new Date().toISOString().slice(0, 10)} ${(process.env.VERCEL_GIT_COMMIT_SHA ?? '').slice(0, 7)}`.trim();

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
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
