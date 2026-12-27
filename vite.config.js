import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],

  server: {
    port: 5173,
    strictPort: true,

    allowedHosts: ['.trycloudflare.com'],

    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,

        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.removeHeader('origin')
          })
        },
      },
    },
  },
})