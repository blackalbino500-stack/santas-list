import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { createApiMiddleware } from './server/api.mjs'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'santas-list-api',
      configureServer(server) {
        server.middlewares.use(createApiMiddleware())
      },
    },
  ],
})
