import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createPredictShelfLifeHandler } from './server/predictShelfLife.js';

function shelfLifeApiPlugin(apiKey) {
  return {
    name: 'rasoilink-shelf-life-api',
    configureServer(server) {
      server.middlewares.use(
        '/api/predict-shelf-life',
        createPredictShelfLifeHandler({ apiKey })
      );
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiKey = env.MODE_API_KEY || process.env.MODE_API_KEY;

  return {
    plugins: [react(), shelfLifeApiPlugin(apiKey)],
    server: {
      port: 5173,
      host: true
    },
    build: {
      chunkSizeWarningLimit: 1000,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
            leaflet: ['leaflet', 'react-leaflet'],
            supabase: ['@supabase/supabase-js'],
            firebase: ['firebase/app', 'firebase/auth']
          }
        }
      }
    }
  };
});
