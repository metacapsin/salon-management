// LOCAL TESTING ONLY. Serves the download page the way nginx would.
// node download-page/tools/serve-local.cjs [path/to/test.apk]
// With an APK path, release.json is answered with that file's details (the real release.json is not changed).
const http = require('http')
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..', 'site', 'download')
const apk = process.argv[2]
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' }

http
  .createServer((req, res) => {
    const url = req.url.split('?')[0]
    if (apk && url === '/download/release.json') {
      const release = JSON.parse(fs.readFileSync(path.join(root, 'release.json')))
      res.writeHead(200, { 'Content-Type': types['.json'] })
      return res.end(JSON.stringify({ ...release, version: '1.0.0 (local test)', apkUrl: '/downloads/test.apk', sizeBytes: fs.statSync(apk).size }))
    }
    if (apk && url === '/downloads/test.apk') {
      res.writeHead(200, { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Length': fs.statSync(apk).size, 'Content-Disposition': 'attachment; filename="glamaura.apk"' })
      return fs.createReadStream(apk).pipe(res)
    }
    const name = url === '/download' || url === '/download/' ? 'index.html' : url.startsWith('/download/') ? path.basename(url) : null
    const file = name && path.join(root, name)
    if (!file || !fs.existsSync(file)) {
      res.writeHead(404)
      return res.end('Not found')
    }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  .listen(4180, '127.0.0.1', () => console.log('http://localhost:4180/download'))
