import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const SERVER = 'http://127.0.0.1:5001'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The components of shadcn import each other as "@/…".
  resolve: { alias: { '@': `${import.meta.dirname}/src` } },
  // Relative, so that the page also works behind BUKUSERVER_REVERSE_PROXY_PATH.
  base: './',
  build: {
    outDir: '../static/app',
    emptyOutDir: true,
    license: { fileName: 'licenses.txt' },
    rollupOptions: {
      // The build is committed: fixed names keep its history readable.
      output: { entryFileNames: 'app.js', chunkFileNames: '[name].js', assetFileNames: '[name][extname]' },
    },
  },
  server: {
    proxy: { '/api': SERVER, '/app/changes': SERVER, '/home': SERVER, '/static': SERVER },
  },
})
