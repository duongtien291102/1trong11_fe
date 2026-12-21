import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:3001' },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/react') || id.includes('/node_modules/zustand')) return 'vendor-react'
          if (id.includes('/node_modules/zod')) return 'vendor-zod'
          if (id.includes('/entities/game-session/data/events.json')) return 'game-events'
          if (id.includes('/entities/game-session/data/')) return 'game-data'
        },
      },
    },
  },
})
