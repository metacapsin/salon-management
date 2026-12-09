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
    // Page der se load hota hai (lazy), isliye hissa milne tak intezaar karte hain (zyada se zyada 5 second).
    // Milne ke thodi der baad ek baar aur scroll: upar ki tasveerein load hone se jagah khisak sakti hai.
    let tries = 0
    let timer
    const scroll = () => {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'instant' })
        timer = setTimeout(() => target.scrollIntoView({ behavior: 'instant' }), 500)
      } else if (++tries < 50) {
        timer = setTimeout(scroll, 100)
      }
    }
    timer = setTimeout(scroll, 60)
    return () => clearTimeout(timer)
    // search jaan-boojhkar dependency me nahi: filter badalne par page na uchhle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, hash, key])
  return null
}
