// "For Customer" ka link: Android phone/tablet par Glamaura app kholta hai, app na ho to
// Play Store (jab release.json me ho) warna /download page. Desktop aur iPhone par seedha /download
// page khulta hai (QR code + download button). Salon wale links is se nahi judte.

export const APP_PACKAGE = 'com.glamora.salon' // mobile/app.json -> android.package
export const APP_SCHEME = 'glamora' // mobile/app.json -> scheme
export const DOWNLOAD_PATH = '/download'

let releasePromise = null
let playStoreUrl = ''

// release.json sirf ek baar padhte hain (hover/focus par), taaki click par fallback turant mile.
export function preloadRelease() {
  if (releasePromise) return releasePromise
  releasePromise = fetch('/download/release.json', { cache: 'no-store' })
    .then((res) => (res.ok ? res.json() : {}))
    .then((release) => {
      if (typeof release.playStoreUrl === 'string' && release.playStoreUrl.startsWith('https://play.google.com/')) playStoreUrl = release.playStoreUrl
    })
    .catch(() => {})
  return releasePromise
}

export const isAndroid = (ua = navigator.userAgent) => /Android/i.test(ua)

// Chrome ka intent link: app installed ho to khulta hai, nahi to browser_fallback_url par jaata hai.
export function buildIntentUrl(fallbackUrl) {
  return `intent://open#Intent;scheme=${APP_SCHEME};package=${APP_PACKAGE};S.browser_fallback_url=${encodeURIComponent(fallbackUrl)};end`
}

export function openCustomerApp(event) {
  if (!isAndroid()) return // desktop / iPhone: normal link /download par le jaata hai
  event.preventDefault()
  const downloadPage = `${window.location.origin}${DOWNLOAD_PATH}`
  window.location.href = buildIntentUrl(playStoreUrl || downloadPage)
  // Agar browser intent samajhta hi nahi (page wahi rahe), to download page dikhao.
  window.setTimeout(() => {
    if (document.visibilityState === 'visible') window.location.href = playStoreUrl || downloadPage
  }, 2000)
}

export default function CustomerAppLink({ children, onClick, ...rest }) {
  return (
    <a
      href={DOWNLOAD_PATH}
      onMouseEnter={preloadRelease}
      onFocus={preloadRelease}
      onTouchStart={preloadRelease}
      onClick={(event) => {
        onClick?.(event)
        openCustomerApp(event)
      }}
      {...rest}
    >
      {children}
    </a>
  )
}
