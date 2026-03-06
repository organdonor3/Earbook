import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { TanStackRouterVite } from '@tanstack/router-plugin/vite'
import path from 'path'

export default defineConfig({
  base: '/Earbook/',
  plugins: [
    TanStackRouterVite({ routesDirectory: './src/routes', generatedRouteTree: './src/routeTree.gen.ts' }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    exclude: ['jsmediatags'],
  },
  server: {
    proxy: {
      '/api/librivox': {
        target: 'https://librivox.org',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/librivox/, '/api/feed'),
      },
      '/api/gutenberg': {
        target: 'https://www.gutenberg.org',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/gutenberg/, ''),
      },
    },
  },
})
