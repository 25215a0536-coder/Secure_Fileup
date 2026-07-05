import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  base: '/dashboard/',
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/frontend': 'http://localhost:3000',
      '/landing': 'http://localhost:3000',
      '/login': 'http://localhost:3000',
      '/assets': 'http://localhost:3000',
    },
  },
})
