import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'native-html',
    transformIndexHtml(html) {
      return process.env.VITE_APP_NATIVE === '1' ? html.replace(/<link rel="manifest"[^>]*>/, '') : html
    },
  }],
})
