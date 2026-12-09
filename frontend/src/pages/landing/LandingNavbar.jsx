import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../../components/Icon'
import { CUSTOMER_HOME, dashboardPath, OWNER_HOME, SALONS, SIDEBAR_LINKS } from '../../components/site/siteLinks'
import { useCustomer } from '../../customer/CustomerAuthContext'
import CustomerBell from '../../features/reviews/CustomerBell'
import Logo from './Logo'

// Header ke dahine wale main button: customer ko salon khojna, salon owner ko dashboard.
function useMainActions(variant) {
  const { status, user } = useAuth()
  const find = { label: 'Find a Salon', to: SALONS }
  const business = status === 'authenticated' ? { label: 'Open Dashboard', to: dashboardPath(user) } : { label: 'Get Started', to: '/register' }
  if (variant === 'customer') return [find]
  if (variant === 'owner') return [business]
  return [find, business]
}

// Sidebar ke "Account" links: customer aur salon owner ke login alag hain.
function useAccountLinks(variant) {
  const { status } = useAuth()
  const customer = useCustomer()
  const links = []
  if (variant !== 'owner') {
    if (customer.status === 'authenticated') {
      links.push(
        { label: 'My Bookings', to: '/for-customers/bookings' },
        { label: 'Profile', to: '/for-customers/profile' },
        { label: 'Log out', onClick: customer.logout },
      )
    } else {
      links.push({ label: 'Customer Login', to: '/for-customers/login' }, { label: 'My Bookings', to: '/for-customers/bookings' })
    }
  }
  if (variant !== 'customer' && status !== 'authenticated') links.push({ label: 'Salon Owner Login', to: '/login' })
  return links
}

// Upar ki patti: logo, do main links, main button aur hamburger. Baaki sab sidebar me.
// Photo ke upar saaf dikhti hai, scroll karte hi gehre brown me badal jaati hai.
export default function LandingNavbar({ variant = 'home', solid = false }) {
  const customer = useCustomer()
  const actions = useMainActions(variant)
  const account = useAccountLinks(variant)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const drawer = useRef(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // <dialog> khud focus andar rakhta hai aur Escape se band hota hai.
  const openMenu = () => {
    drawer.current.showModal()
    setMenuOpen(true)
  }
  const closeMenu = () => drawer.current.close()

  const item = ({ label, to, onClick }) =>
    to ? (
      <li key={label}>
        <Link to={to} onClick={closeMenu}>
          {label}
        </Link>
      </li>
    ) : (
      <li key={label}>
        <button
          type="button"
          onClick={() => {
            closeMenu()
            onClick()
          }}
        >
          {label}
        </button>
      </li>
    )

  const group = (title, links) =>
    links.length > 0 && (
      <nav className="sn-group" aria-label={title}>
        <h2>{title}</h2>
        <ul>{links.map(item)}</ul>
      </nav>
    )

  return (
    <header className={solid || scrolled ? 'lp-nav lp-nav--solid' : 'lp-nav'}>
      <div className="lp-container lp-nav__inner sn-bar">
        <Link to="/" className="lp-nav__brand" aria-label="Glamaura home">
          <Logo />
        </Link>

        <nav className="sn-links" aria-label="Main">
          <NavLink to={CUSTOMER_HOME}>For Customer</NavLink>
          <NavLink to={OWNER_HOME}>For Salon</NavLink>
        </nav>

        <div className="sn-right">
          {variant === 'customer' && customer.status === 'authenticated' && <CustomerBell />}
          {actions.map((action, index) => (
            <Link key={action.label} to={action.to} className={`lp-btn lp-btn--sm sn-cta ${index === actions.length - 1 ? 'lp-btn--gold' : 'lp-btn--glass'}`}>
              {action.label}
            </Link>
          ))}
          <button type="button" className="sn-toggle" onClick={openMenu} aria-label="Open menu" aria-haspopup="dialog" aria-expanded={menuOpen}>
            <Icon name="menu" size={24} />
          </button>
        </div>
      </div>

      {/* Bahar (andhere hisse) par click karne se bhi band */}
      <dialog ref={drawer} className="sn-drawer" aria-label="Menu" onClose={() => setMenuOpen(false)} onClick={(event) => event.target === drawer.current && closeMenu()}>
        <div className="sn-drawer__panel">
          <div className="sn-drawer__head">
            <Logo />
            <button type="button" className="sn-toggle" onClick={closeMenu} aria-label="Close menu">
              <Icon name="close" size={24} />
            </button>
          </div>

          <div className="sn-drawer__actions">
            {actions.map((action) => (
              <Link key={action.label} to={action.to} className="lp-btn lp-btn--gold" onClick={closeMenu}>
                {action.label}
              </Link>
            ))}
          </div>

          {group('Account', account)}
          {group('Glamaura', SIDEBAR_LINKS)}
        </div>
      </dialog>
    </header>
  )
}
