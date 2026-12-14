import { Link } from 'react-router-dom'
import { CONTACT, MENU, SALONS } from '../../components/site/siteLinks'
import { LEGAL_PAGES } from '../../data/legalContent'
import Icon from '../../components/Icon'
import useShowCustomerNav from '../../customer/useShowCustomerNav'
import Logo from './Logo'

const ACCOUNT = {
  home: [
    { label: 'Customer login', to: '/for-customers/login' },
    { label: 'Salon owner login', to: '/login' },
    { label: 'List your salon', to: '/register' },
  ],
  customer: [
    { label: 'Customer login', to: '/for-customers/login' },
    { label: 'My bookings', to: '/for-customers/bookings' },
  ],
  owner: [
    { label: 'Owner login', to: '/login' },
    { label: 'Create an account', to: '/register' },
    { label: 'Forgot password', to: '/forgot-password' },
  ],
}

// Madad wale links: customer ko sirf booking ke, salon owner ko sirf salon ke.
const HELP = {
  home: [{ label: 'Contact us', to: '/#contact' }],
  customer: [
    { label: 'How booking works', to: '/for-customers#how-it-works' },
    { label: 'Booking FAQ', to: '/for-customers#faq' },
  ],
  owner: [
    { label: 'Contact us', to: '/owners#contact' },
    { label: 'Salon owner FAQ', to: '/owners#faq' },
  ],
}

const PUBLIC_CUSTOMER_PAGES = [SALONS, '/for-customers/login']

// Sabse neeche ka hissa. Sirf wahi links jo sach me kaam karte hain.
export default function LandingFooter({ variant = 'home' }) {
  const year = new Date().getFullYear()
  const showCustomerNav = useShowCustomerNav()
  // Customer ke account wale links (My Bookings, Profile) sirf login wale customer ko
  const visible = (links) => links.filter((link) => showCustomerNav || !link.to.startsWith('/for-customers/') || PUBLIC_CUSTOMER_PAGES.includes(link.to))
  const column = (title, links) => (
    <nav aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {links.map((link) => (
          <li key={link.label}>
            <Link to={link.to}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  )

  return (
    <footer className="lp-footer">
      <div className="lp-container lp-footer__grid">
        <div className="lp-footer__brand">
          <Logo />
          <p>{variant === 'customer' ? 'Find a salon you like and book your visit online.' : 'Calm, simple software for independent salons and beauty parlours.'}</p>
        </div>
        {column('Explore', visible(MENU[variant]))}
        {column('Account', visible(ACCOUNT[variant]))}
        {column('Help', HELP[variant])}
          <div className="lp-footer__contactcol">
          <h3>Contact</h3>
          <address className="lp-footer__contact">
            <a href={`mailto:${CONTACT.email}`}>
              <Icon name="mail" size={16} /> {CONTACT.email}
            </a>
            <a href={CONTACT.phoneHref}>
              <Icon name="phone" size={16} /> {CONTACT.phone}
            </a>
            <a href={CONTACT.instagramHref} target="_blank" rel="noopener noreferrer" aria-label={`Instagram: ${CONTACT.instagram}`}>
              <Icon name="instagram" size={16} /> {CONTACT.instagram}
            </a>
            <span>
              <Icon name="pin" size={16} /> {CONTACT.city}
            </span>
          </address>
        </div>
      </div>

      <div className="lp-container lp-footer__bottom">
        <p>© {year} Glamaura. All rights reserved.</p>
        <nav className="lp-footer__legal" aria-label="Legal">
          {LEGAL_PAGES.map((page) => (
            <Link key={page.path} to={page.path}>
              {page.title}
            </Link>
          ))}
        </nav>
        <button type="button" className="lp-footer__top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          Back to top ↑
        </button>
      </div>
    </footer>
  )
}
