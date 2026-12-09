// Makes the permanent QR code (PNG + SVG). The QR holds only the page address, so it never changes with app updates.
// Run from the project root: node download-page/tools/make-qr.cjs
const path = require('path')
const QRCode = require('../../frontend/node_modules/qrcode')

const URL = 'https://glamora.metacaps.in/download'
const out = (name) => path.join(__dirname, '..', 'site', 'download', name)
const options = { errorCorrectionLevel: 'Q', margin: 4, color: { dark: '#2e1b0f', light: '#ffffff' } }

async function main() {
  await QRCode.toFile(out('glamaura-app-qr.png'), URL, { ...options, width: 1200 })
  await QRCode.toFile(out('glamaura-app-qr.svg'), URL, { ...options, type: 'svg' })
  console.log('QR written for', URL)
}
main()
