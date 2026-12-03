import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom)\//.test(id)) return 'react'
          if (/node_modules\/(recharts|victory-vendor|d3-[^/]+|decimal.js-light)\//.test(id)) return 'charts'
          if (/node_modules\/(zod|react-hook-form|@hookform)\//.test(id)) return 'forms'
        },
      },
    },
  },
  test: { environment: 'jsdom' },
})
