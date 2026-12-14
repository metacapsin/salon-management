// API address comes from .env (EXPO_PUBLIC_API_URL). Nothing is hardcoded for the phone / APK.
import Constants from 'expo-constants'
import { Platform } from 'react-native'

// Browser preview only (expo start --web, development): a browser sends an Origin header, which the backend refuses on the
// mobile endpoints, so it must go through the local dev proxy (npm run dev-proxy, port 3001). This never applies to the
// Android app or to a release build. Override with EXPO_PUBLIC_API_WEB_URL if the proxy uses another port.
const WEB_DEV_API = process.env.EXPO_PUBLIC_API_WEB_URL || 'http://localhost:3001'
const fromEnv = process.env.EXPO_PUBLIC_API_URL ?? ''

// Phone / emulator in development: the PC's Wi-Fi IP changes, so a LAN address written in .env goes stale and no data loads.
// Expo already knows the PC's current IP (the app was loaded from it), so use that, with the port from .env.
// Only replaces an empty or private-network http address; a deployed https address is always kept.
const PRIVATE_IP = /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/
function devApi() {
  const pcHost = Constants.expoConfig?.hostUri?.split(':')[0]
  const lan = fromEnv.match(/^http:\/\/([^/:]+)(?::(\d+))?\/?$/)
  if (!pcHost || !PRIVATE_IP.test(pcHost) || (fromEnv && !(lan && PRIVATE_IP.test(lan[1])))) return fromEnv
  return `http://${pcHost}:${lan?.[2] ?? 3000}`
}

const configured = !__DEV__ ? fromEnv : Platform.OS === 'web' ? WEB_DEV_API : devApi()

export const API_URL = configured.replace(/\/+$/, '')
export const API_BASE = `${API_URL}/api/v1`

// A page of the website, for links people share. Deployed: same https address as the API. Development: the website runs on port 5173.
export const webUrl = (path) => `${API_URL.startsWith('https://') ? API_URL : API_URL.replace(/:\d+$/, ':5173')}${path}`

// On a real phone "localhost" is the phone itself, not your PC, so the app can never reach the backend with it.
if (Platform.OS !== 'web' && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(API_URL)) {
  console.warn(`EXPO_PUBLIC_API_URL is ${API_URL}. On a phone, use your PC's Wi-Fi IP (http://<PC-IP>:3000) or a deployed https address.`)
}

if (__DEV__ && !API_URL) {
  console.warn('EXPO_PUBLIC_API_URL is not set. Copy mobile/.env.example to mobile/.env, then restart with: npx expo start --web -c')
}
