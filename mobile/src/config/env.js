// API address comes from .env (EXPO_PUBLIC_API_URL). Nothing is hardcoded for the phone / APK.
import { Platform } from 'react-native'

// Browser preview only (expo start --web, development): a browser sends an Origin header, which the backend refuses on the
// mobile endpoints, so it must go through the local dev proxy (npm run dev-proxy, port 3001). This never applies to the
// Android app or to a release build. Override with EXPO_PUBLIC_API_WEB_URL if the proxy uses another port.
const WEB_DEV_API = process.env.EXPO_PUBLIC_API_WEB_URL || 'http://localhost:3001'
const configured = Platform.OS === 'web' && __DEV__ ? WEB_DEV_API : (process.env.EXPO_PUBLIC_API_URL ?? '')

export const API_URL = configured.replace(/\/+$/, '')
export const API_BASE = `${API_URL}/api/v1`

// On a real phone "localhost" is the phone itself, not your PC, so the app can never reach the backend with it.
if (Platform.OS !== 'web' && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(API_URL)) {
  console.warn(`EXPO_PUBLIC_API_URL is ${API_URL}. On a phone, use your PC's Wi-Fi IP (http://<PC-IP>:3000) or a deployed https address.`)
}

if (__DEV__ && !API_URL) {
  console.warn('EXPO_PUBLIC_API_URL is not set. Copy mobile/.env.example to mobile/.env, then restart with: npx expo start --web -c')
}
