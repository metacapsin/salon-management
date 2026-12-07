import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

// Naya page upar se khule; link me #hissa ho to us hisse tak scroll ho. Har click par chalta hai (location.key),
// isliye same link dobara dabane par bhi kaam karta hai. Sirf filter badalne (?city=) par scroll nahi hota.
export default function ScrollManager() {
  const { pathname, hash, key, search } = useLocation()
  useEffect(() => {
    if (search && !hash) return undefined
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
      return undefined
    }
    const timer = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView(), 60)
    return () => clearTimeout(timer)
    // search jaan-boojhkar dependency me nahi: filter badalne par page na uchhle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hash, key])
  return null
}
