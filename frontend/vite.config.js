import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'

// Sirf dev: /download page (../download-page/site) ko production jaisa hi dikhata hai.
// Build me isse kuch nahi judta; production me ise nginx serve karta hai.
const downloadRoot = path.resolve(import.meta.dirname, '../download-page/site')
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }
const serveDownloadPage = {
  name: 'serve-download-page',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = (req.url || '').split('?')[0]
      if (url !== '/download' && !url.startsWith('/download/')) return next()
      const rel = url === '/download' || url === '/download/' ? 'download/index.html' : decodeURIComponent(url.slice(1))
      const file = path.resolve(downloadRoot, rel)
      if (!file.startsWith(downloadRoot + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next()
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream')
      res.setHeader('Cache-Control', 'no-cache')
      fs.createReadStream(file).pipe(res)
    })
  },
}

// Frontend ki /api requests backend ko forward hongi.
export default defineConfig({
  plugins: [react(), serveDownloadPage],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
    },
  },
})