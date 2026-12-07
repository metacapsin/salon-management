import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../../components/Icon'
import { dashboardPath, MENU, SALONS } from '../../components/site/siteLinks'
import { useCustomer } from '../../customer/CustomerAuthContext'
import CustomerBell from '../../features/reviews/CustomerBell'
import Logo from './Logo'

// Dahine taraf ke buttons: har hisse (home, customer, owner) ke apne.
function useActions(variant) {
  const { status, user } = useAuth()
  const customer = useCustomer()
  const owner = status === 'authenticated'
  const dashboard = { label: 'Open Dashboard', to: dashboardPath(user), kind: 'gold' }
  const find = { label: 'Find a Salon', to: SALONS, kind: variant === 'customer' ? 'gold' : 'glass' }
  const list = { label: 'List Your Salon', to: '/register', kind: 'gold' }

  if (variant === 'customer') {
    if (customer.status === 'authenticated') return [{ label: 'Log out', onClick: customer.logout, kind: 'text' }, find]
    return [{ label: 'Customer Login', to: '/for-customers/login', kind: 'text' }, find]
  }
  if (variant === 'owner') return owner ? [dashboard] : [{ label: 'Owner Login', to: '/login', kind: 'text' }, list]
  return owner ? [find, dashboard] : [{ label: 'Owner Login', to: '/login', kind: 'text' }, find, list]
}

// Upar ki patti. Photo ke upar saaf dikhti hai, scroll karte hi gehre brown me badal jaati hai.
// Chhote screen par links hamburger ke peeche chhup jaate hain.
export default function LandingNavbar({ variant = 'home', solid = false }) {
  const { pathname } = useLocation()
  const customer = useCustomer()
  const actions = useActions(variant)
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // Escape dabane par khula menu band
  useEffect(() => {
    if (!menuOpen) return undefined
    const onKey = (event) => event.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)
  const bell = variant === 'customer' && customer.status === 'authenticated'

  const action = ({ label, to, onClick, kind }, mobile) => {
    const textClass = mobile ? 'lp-btn lp-btn--outline' : 'lp-nav__login'
    const className = kind === 'text' ? textClass : `lp-btn lp-btn--${kind}${mobile ? '' : ' lp-btn--sm'}`
    if (to) {
      return (
        <Link key={label} to={to} className={className} onClick={closeMenu}>
          {label}
        </Link>
      )
    }
    return (
      <button
        key={label}
        type="button"
        className={`${className} lp-nav__button`}
        onClick={() => {
          closeMenu()
          onClick()
        }}
      >
        {label}
      </button>
    )
  }

  return (
    <header className={solid || scrolled || menuOpen ? 'lp-nav lp-nav--solid' : 'lp-nav'}>
      <div className="lp-container lp-nav__inner">
        {/* Logo hamesha pehle chunav wale homepage par le jaata hai; customer/owner ka apna "Home" menu me hai */}
        <Link to="/" className="lp-nav__brand" aria-label="Glamora home" onClick={closeMenu}>
          <Logo />
        </Link>

        <nav id="lp-menu" className={menuOpen ? 'lp-nav__links lp-nav__links--open' : 'lp-nav__links'} aria-label="Main">
          {MENU[variant].map((link) => (
            <Link key={link.label} to={link.to} onClick={closeMenu} aria-current={link.to === pathname ? 'page' : undefined}>
              {link.label}
            </Link>
          ))}
          {/* Chhote screen par menu ke andar hi buttons */}
          <div className="lp-nav__mobile-actions">{actions.map((item) => action(item, true))}</div>
        </nav>

        {bell && (
          <div className="lp-nav__bell">
            <CustomerBell />
          </div>
        )}
        <div className="lp-nav__actions">{actions.map((item) => action(item, false))}</div>

        <button type="button" className="lp-nav__toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="lp-menu">
          <Icon name={menuOpen ? 'close' : 'menu'} size={24} />
        </button>
      </div>
    </header>
  )
}
