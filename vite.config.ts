import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const modelAssetOrigin = 'https://d1ubv1fp33ooxl.cloudfront.net'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(),],
  server: {
    proxy: {
      '/remote-models': {
        target: modelAssetOrigin,
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/remote-models/, ''),
      },
    },
  },
})
