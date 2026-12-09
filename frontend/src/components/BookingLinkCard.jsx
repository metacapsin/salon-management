import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { getCurrentSalon } from '../api/salonApi'
import { useAuth } from '../auth/AuthContext'

// Dashboard par salon ka apna booking link: copy karke ya WhatsApp se customers ko bhejne ke liye.
export default function BookingLinkCard() {
  const { activeSalonId } = useAuth()
  const [message, setMessage] = useState('')
  const query = useQuery({ queryKey: ['salon', activeSalonId, 'current'], queryFn: getCurrentSalon })
  const salon = query.data?.salon
  // Copy, WhatsApp aur QR teeno isi ek link ko use karte hain (localhost ho ya live website)
  const url = `${window.location.origin}/book/${activeSalonId}`
  const [qr, setQr] = useState('')

  useEffect(() => {
    let current = true
    QRCode.toDataURL(url, { width: 600, margin: 4, color: { dark: '#2e1b0f', light: '#ffffff' } })
      .then((data) => current && setQr(data))
      .catch(() => current && setQr(''))
    return () => {
      current = false
    }
  }, [url])

  if (!salon) return null
  const share = `https://wa.me/?text=${encodeURIComponent(`Book your appointment at ${salon.name}: ${url}`)}`

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setMessage('Link copied.')
    } catch {
      setMessage('Could not copy. Please select the link and copy it.')
    }
  }

  return (
    <section className="gl-card gl-panel gl-booklink" aria-labelledby="gl-booklink-title">
      <div className="gl-booklink__main">
        <h3 id="gl-booklink-title">Your booking link</h3>
        {salon.publicBookingEnabled ? (
          <>
            <p>Share it with customers on WhatsApp or Instagram so they can book online.</p>
            <input readOnly value={url} aria-label="Booking link" onFocus={(e) => e.target.select()} />
            <div className="gl-booklink__buttons">
              <button type="button" className="gl-btn gl-btn--gold" onClick={copy}>
                Copy link
              </button>
              <a className="gl-btn gl-btn--ghost" href={share} target="_blank" rel="noopener noreferrer">
                Share on WhatsApp
              </a>
            </div>
            <p role="status">{message}</p>
          </>
        ) : (
          <p>
            Publish your booking page to get a link you can share. <Link to="/settings">Open settings</Link>
          </p>
        )}
      </div>
      {salon.publicBookingEnabled && qr && (
        <div className="gl-booklink__qr">
          <img src={qr} width="180" height="180" alt={`QR code for the booking page of ${salon.name}`} />
          <div>
            <p>Print it for your {salon.businessType === 'freelancer' ? 'business' : 'salon'}. Customers scan to open your booking page.</p>
            <a className="gl-btn gl-btn--ghost" href={qr} download="salon-booking-qr.png">
              Download QR (PNG)
            </a>
          </div>
        </div>
      )}
    </section>
  )
}
