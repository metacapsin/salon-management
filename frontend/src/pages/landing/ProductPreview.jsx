import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../../components/Icon'
import { dashboardPath } from '../../components/site/siteLinks'
import Reveal from './Reveal'

// "For Salon Owners": app ke asli screens ke screenshots (demo salon, demo data) aur register button.
// Screenshots public/images/product/ me hain; app ka design badle to naye lene honge.
const VIEWS = [
  { id: 'dashboard', label: 'Dashboard', alt: "Glamora dashboard showing today's appointments, customers, revenue and staff", text: "Today's bookings, revenue and team at a glance." },
  { id: 'appointments', label: 'Appointments', alt: 'Glamora appointments screen with new booking requests to confirm or decline', text: 'Confirm or decline new booking requests.' },
  { id: 'billing', label: 'Billing', alt: 'Glamora billing screen with totals, pending payments and invoices', text: 'See what is billed, received and still due.' },
]
const POINTS = ['Online and walk-in bookings in one list', 'Staff, services, offers and memberships', 'Bills with cash, UPI and card records']

export default function ProductPreview() {
  const { status, user } = useAuth()
  const signedIn = status === 'authenticated'
  const [active, setActive] = useState(VIEWS[0].id)
  const view = VIEWS.find((item) => item.id === active)

  return (
    <section id="for-owners" className="lp-section lp-section--dark lp-owners" aria-labelledby="lp-owners-title">
      <div className="lp-container">
        <Reveal>
          <div className="lp-section-head lp-section-head--center">
            <p className="lp-eyebrow">For Salon Owners</p>
            <h2 id="lp-owners-title">See your whole salon day on one screen</h2>
            <ul className="lp-owners__points">
              {POINTS.map((point) => (
                <li key={point}>
                  <Icon name="check" size={16} /> {point}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <div className="lp-owners__tabs" role="group" aria-label="Choose a screen to preview">
            {VIEWS.map((item) => (
              <button key={item.id} type="button" aria-pressed={item.id === active} onClick={() => setActive(item.id)}>
                {item.label}
              </button>
            ))}
          </div>

          <figure className="lp-shot">
            <div className="lp-shot__bar" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            {/* Phone par app ka phone-wala screen, taaki text padha ja sake */}
            <picture key={view.id}>
              <source media="(max-width: 600px)" srcSet={`/images/product/${view.id}-phone.jpg`} width="780" height="1400" />
              <img src={`/images/product/${view.id}.jpg`} alt={view.alt} width="1600" height="1000" loading="lazy" />
            </picture>
            <figcaption>{view.text} Real app screen with demo data.</figcaption>
          </figure>

          <div className="lp-owners__action">
            <Link to={signedIn ? dashboardPath(user) : '/register'} className="lp-btn lp-btn--gold lp-btn--lg">
              {signedIn ? 'Open your dashboard' : 'List your salon'}
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
