const { getDefaultConfig } = require('expo/metro-config')

// The browser preview talks to the backend through scripts/dev-proxy.js (port 3001). Starting it here means it runs with
// every way of starting Expo ("npx expo start --web", "npm start", pressing "w"). Only for "expo start", never for builds.
if (process.argv.includes('start')) require('./scripts/dev-proxy')

module.exports = getDefaultConfig(__dirname)
