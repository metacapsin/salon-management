import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../../components/Icon'
import ImageCarousel from '../../components/ImageCarousel'
import { dashboardPath } from '../../components/site/siteLinks'
import { heroSlides } from '../../data/landingContent'
import HeroDashboard from './HeroDashboard'

// Sabse upar ka bada hissa: peeche salon photos ka slider, left me heading aur do saaf raaste
// (customer: booking, salon owner: registration), right me dashboard ki jhalak.
export default function Hero() {
  const { status, user } = useAuth()
  const signedIn = status === 'authenticated'

  return (
    <section id="home" className="lp-hero">
      <ImageCarousel className="ic--fill" images={heroSlides} label="Salon photos" />
      <div className="lp-hero__shade" />

      <div className="lp-container lp-hero__inner">
        <div className="lp-hero__copy">
          <p className="lp-eyebrow">Salon booking &amp; management</p>
          <h1>
            Run your salon <em>beautifully.</em>
          </h1>
          <p className="lp-hero__text">Customers find a salon and book a time online. Owners manage bookings, staff, billing and memberships in one calm workspace.</p>

          <div className="lp-paths">
            <Link to="/for-customers/salons" className="lp-path">
              <span className="lp-path__icon">
                <Icon name="search" size={20} />
              </span>
              <small>For customers</small>
              <strong>Book an appointment</strong>
            </Link>
            <Link to={signedIn ? dashboardPath(user) : '/register'} className="lp-path lp-path--gold">
              <span className="lp-path__icon">
                <Icon name="store" size={20} />
              </span>
              <small>For salon owners</small>
              <strong>{signedIn ? 'Open your dashboard' : 'List your salon'}</strong>
            </Link>
          </div>

          <ul className="lp-hero__ticks">
            <li>
              <Icon name="check" size={16} /> Works on any phone
            </li>
            <li>
              <Icon name="check" size={16} /> Prices in ₹
            </li>
            <li>
              <Icon name="check" size={16} /> No app to install
            </li>
          </ul>
        </div>

        <HeroDashboard />
      </div>
    </section>
  )
}
