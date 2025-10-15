import { defineConfig } from 'vite'
import legacy from '@vitejs/plugin-legacy'

export default defineConfig({
  plugins: [
    legacy({
      targets: ['defaults', 'not IE 11']
    })
  ],
  root: 'public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: 'public/index.html'
      }
    },
    minify: 'terser',
    sourcemap: false
  },
  server: {
    port: 3000,
    open: true,
    host: true
  },
  preview: {
    port: 3001,
    open: true
  }
})