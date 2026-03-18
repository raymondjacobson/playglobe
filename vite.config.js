import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/rpc': {
        target: 'https://rpc.audius.co',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/rpc/, '/core.v1.CoreService'),
      },
    },
  },
})
