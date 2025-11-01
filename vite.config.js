import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // Proxy permintaan API ke backend Flask
      '/api': {
        target: 'http://127.0.0.1:5000', // Alamat backend Flask Anda
        changeOrigin: true,
        secure: false,
      },
    },
  },
})