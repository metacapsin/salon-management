/* global __dirname */
// Browser preview: starts the dev proxy (port 3001) together with Expo, so the preview never runs without it.
// If the proxy is already running, the second copy simply exits and Expo carries on.
const { spawn } = require('node:child_process')
const path = require('node:path')

const run = (args) => spawn(process.execPath, args, { stdio: 'inherit' })

const proxy = run([path.join(__dirname, 'dev-proxy.js')])
const expo = run([require.resolve('expo/bin/cli'), 'start', '--web', ...process.argv.slice(2)])
expo.on('exit', (code) => {
  proxy.kill()
  process.exit(code ?? 0)
})
