import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { handleApiRequest } from './api/handler.js';

function portfolioApiPlugin() {
  return {
    name: 'portfolio-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.startsWith('/api/')) {
          handleApiRequest(req, res);
          return;
        }
        next();
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), portfolioApiPlugin()],
  server: {
    port: 5179,
    strictPort: true,
    host: true,
    watch: {
      ignored: ['**/data/**', '**/public/uploads/**']
    }
  }
});
