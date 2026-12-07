import { Link } from 'react-router-dom'
import Icon from '../../components/Icon'
import SiteShell from '../../components/site/SiteShell'
import { Faq, SplitRows, Steps } from '../../components/site/PageBlocks'
import { customerFaqs, customerRows, customerSteps } from '../../data/customerContent'

const HIGHLIGHTS = [
  { icon: 'scissors', title: 'Services and prices', text: 'See what a salon offers before you go.' },
  { icon: 'star', title: 'Ratings and reviews', text: 'Read what other customers say.' },
]

// /for-customers: sirf customers ke liye.
export default function CustomerHomePage() {
  return (
    <SiteShell variant="customer">
      <section className="lp-chero">
        <div className="lp-container lp-chero__grid">
          <div className="lp-chero__text">
            <p className="lp-eyebrow">Glamora for Customers</p>
            <h1>
              Discover and book <em>your favourite salon.</em>
            </h1>
            <p className="lp-chero__lead">Explore salons near you, compare services, prices and reviews, and book your visit online.</p>
            <div className="lp-chero__buttons">
              <Link to="/for-customers/salons" className="lp-btn lp-btn--gold lp-btn--lg">
                Book an Appointment
              </Link>
              <Link to="/for-customers/bookings" className="lp-btn lp-btn--glass lp-btn--lg">
                My Bookings
              </Link>
            </div>
          </div>

          <aside className="lp-visit" aria-label="Booking with Glamora">
            <div className="lp-visit__head">
              <span className="lp-visit__badge" aria-hidden="true">
                <Icon name="sparkle" size={20} />
              </span>
              <div>
                <strong>Your Glamora visit</strong>
                <small>Discover · Choose · Book</small>
              </div>
            </div>
            <div className="lp-visit__note">
              <h2>A better way to book beauty.</h2>
              <p>Find the right salon and service, then pick a free time without the back-and-forth.</p>
            </div>
            <ul className="lp-visit__tiles">
              {HIGHLIGHTS.map((item) => (
                <li key={item.title}>
                  <Icon name={item.icon} size={20} />
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
            <Link to="/for-customers/salons" className="lp-btn lp-btn--dark lp-visit__button">
              Browse salons and services
            </Link>
          </aside>
        </div>
      </section>
      <SplitRows rows={customerRows} />
      <Steps id="how-it-works" eyebrow="How it works" title="Book your visit in four steps" steps={customerSteps} />
      <Faq items={customerFaqs} />
      <section className="lp-cta" aria-labelledby="au-cta-title">
        <div className="lp-container">
          <div className="lp-cta__box">
            <h2 id="au-cta-title">Your next appointment is a few taps away</h2>
            <p>Look around freely. You only sign in when you open a salon to book.</p>
            <div className="lp-cta__buttons">
              <Link to="/for-customers/salons" className="lp-btn lp-btn--gold lp-btn--lg">
                Explore Salons
              </Link>
              <Link to="/for-customers/bookings" className="lp-btn lp-btn--glass lp-btn--lg">
                My Bookings
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SiteShell>
  )
}
