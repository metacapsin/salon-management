import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CityAutocomplete from '../../components/CityAutocomplete'
import Icon from '../../components/Icon'
import CustomerAppLink from '../../components/site/CustomerAppLink'
import { Faq } from '../../components/site/PageBlocks'
import SiteShell from '../../components/site/SiteShell'
import { SALONS } from '../../components/site/siteLinks'
import { customerBenefits, customerFaqs, customerHeroPhoto, customerServices, customerSteps, photo } from '../../data/customerContent'
import Reveal from '../landing/Reveal'
import '../../styles/customer-home.css'

// Hero ka search: shehar chuno aur seedha salon list. Khali ho to list khud location pooch leti hai.
function CitySearch() {
  const navigate = useNavigate()
  const [city, setCity] = useState('')
  return (
    <form
      className="ch-search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        navigate(city.trim() ? `${SALONS}?${new URLSearchParams({ city: city.trim() })}` : SALONS)
      }}
    >
      <div className="ch-search__field">
        <CityAutocomplete value={city} onChange={setCity} freeSolo label="Your city" />
      </div>
      <button type="submit" className="lp-btn lp-btn--gold lp-btn--lg">
        <Icon name="search" size={18} /> Find a Salon
      </button>
    </form>
  )
}

// /for-customers: sirf customers ke liye (salon khojo, compare karo, book karo).
export default function CustomerHomePage() {
  return (
    <SiteShell variant="customer">
      <section className="ch-hero" style={{ backgroundImage: `url(${customerHeroPhoto})` }}>
        <div className="lp-container">
          <p className="lp-eyebrow">Beauty salons near you</p>
          <h1>
            Your next great hair day <em>starts here.</em>
          </h1>
          <p>Discover salons, see their photos, prices and reviews, and book a time that suits you.</p>
          <CitySearch />
          <p>
            <CustomerAppLink className="lp-btn lp-btn--glass">Open in the Glamaura app</CustomerAppLink>
          </p>
        </div>
      </section>

      <section id="services" className="lp-section" aria-labelledby="ch-services-title">
        <div className="lp-container">
          <div className="ch-head">
            <h2 id="ch-services-title">What would you like today?</h2>
            <Link to={SALONS}>See all salons →</Link>
          </div>
          <ul className="ch-mosaic">
            {customerServices.map((service) => (
              <li key={service.category}>
                <Link to={`${SALONS}?category=${encodeURIComponent(service.category)}`}>
                  <img src={service.image} alt="" loading="lazy" />
                  <span>
                    <strong>{service.title}</strong>
                    {service.text}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="compare" className="lp-section lp-section--beige" aria-labelledby="ch-compare-title">
        <div className="lp-container ch-profile">
          <Reveal>
            <figure className="ch-card">
              <img className="ch-card__cover" src={photo('1633681926022-84c23e8cb2d6')} alt="Inside a bright salon" loading="lazy" />
              <div className="ch-card__body">
                <div className="ch-card__title">
                  <strong>Rose Studio</strong>
                  <span>
                    <Icon name="star" size={14} /> 4.8
                  </span>
                </div>
                <ul>
                  <li>
                    Haircut and styling <b>₹450</b>
                  </li>
                  <li>
                    Glow facial <b>₹900</b>
                  </li>
                  <li>
                    Manicure <b>₹350</b>
                  </li>
                </ul>
              </div>
              <figcaption>Sample salon profile with demo data</figcaption>
            </figure>
          </Reveal>
          <Reveal delay={100}>
            <p className="lp-eyebrow lp-eyebrow--dark">Look before you book</p>
            <h2 id="ch-compare-title">Know the salon before you walk in</h2>
            <dl className="ch-facts">
              <dt>Photos and profile</dt>
              <dd>See the space, the work and the services on offer.</dd>
              <dt>Clear prices in ₹</dt>
              <dd>Check what each service costs, plus any current offers.</dd>
              <dt>Ratings and reviews</dt>
              <dd>Read what customers wrote after completed visits, and sort salons by rating, distance or price.</dd>
            </dl>
            <Link to={SALONS} className="lp-btn lp-btn--dark">
              Explore salons
            </Link>
          </Reveal>
        </div>
      </section>

      <section id="how-it-works" className="ch-flow" aria-labelledby="ch-flow-title">
        <div className="lp-container">
          <h2 id="ch-flow-title">Booked in four easy steps</h2>
          <ol>
            {customerSteps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="manage" className="ch-manage" aria-labelledby="ch-manage-title">
        <img src={photo('1560066984-138dadb4c035', 1100)} alt="A salon ready for its next guest" loading="lazy" />
        <div className="ch-manage__text">
          <p className="lp-eyebrow lp-eyebrow--dark">My Bookings</p>
          <h2 id="ch-manage-title">Track every appointment</h2>
          <p>See upcoming and past visits with their status. Plans changed? Cancel online up to 2 hours before the start time, and rate your visit once it is done.</p>
          <Link to="/for-customers/bookings" className="lp-btn lp-btn--dark">
            Open My Bookings
          </Link>
        </div>
      </section>

      <section className="lp-section" aria-labelledby="ch-why-title">
        <div className="lp-container">
          <h2 id="ch-why-title" className="ch-why-title">
            Why book with Glamaura
          </h2>
          <ul className="ch-why">
            {customerBenefits.map((item) => (
              <li key={item.title}>
                <Icon name="check" size={18} />
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Faq items={customerFaqs} />

      <section className="ch-end" aria-labelledby="ch-end-title">
        <div className="lp-container">
          <h2 id="ch-end-title">Treat yourself this week</h2>
          <p>Look around freely. You sign in only when you are ready to book.</p>
          <Link to={SALONS} className="lp-btn lp-btn--gold lp-btn--lg">
            Find a Salon
          </Link>{' '}
          <CustomerAppLink className="lp-btn lp-btn--glass lp-btn--lg">Open in the Glamaura app</CustomerAppLink>
        </div>
      </section>
    </SiteShell>
  )
}
