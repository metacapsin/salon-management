import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import Icon from '../../components/Icon'
import { Faq } from '../../components/site/PageBlocks'
import SiteShell from '../../components/site/SiteShell'
import { dashboardPath } from '../../components/site/siteLinks'
import WhatsAppButton from '../../components/site/WhatsAppButton'
import { benefits, features, salonTypes } from '../../data/landingContent'
import { ownerFaqs, ownerModules, ownerProblems, ownerSteps } from '../../data/ownerContent'
import ContactSection from '../landing/ContactSection'
import '../../styles/owner-home.css'

// Asli app screen (demo data). Phone par phone wala screenshot, taaki text padha ja sake.
function Shot({ name, alt, eager }) {
  return (
    <div className="ow-window">
      <div className="ow-window__bar" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <picture key={name}>
        <source media="(max-width: 600px)" srcSet={`/images/product/${name}-phone.jpg`} width="780" height="1400" />
        <img src={`/images/product/${name}.jpg`} alt={alt} width="1600" height="1000" loading={eager ? 'eager' : 'lazy'} />
      </picture>
    </div>
  )
}

// Ek dashboard ke andar ke kaam: baayin list se chuno, dahine us kaam ki jaankari.
function Modules() {
  const [active, setActive] = useState(ownerModules[0].id)
  const module = ownerModules.find((item) => item.id === active)
  const info = features.find((item) => item.id === active)
  return (
    <div className="ow-modules">
      <div className="ow-modules__list" role="group" aria-label="Choose a feature">
        {ownerModules.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === active} onClick={() => setActive(item.id)}>
            <Icon name={features.find((feature) => feature.id === item.id).icon} size={18} />
            {item.label}
          </button>
        ))}
      </div>
      <div className="ow-modules__panel" aria-live="polite">
        <h3>{info.title}</h3>
        <p>{info.text}</p>
        <ul>
          {info.points.map((point) => (
            <li key={point}>
              <Icon name="check" size={16} /> {point}
            </li>
          ))}
        </ul>
        {module.shot ? (
          <figure>
            <Shot name={module.shot} alt={`Glamaura ${module.shot} screen`} />
            <figcaption>Real app screen with demo data.</figcaption>
          </figure>
        ) : (
          <img className="ow-modules__photo" src={module.image} alt="" />
        )}
      </div>
    </div>
  )
}

// /owners: sirf salon owners ke liye (salon ka business chalane wala software).
export default function OwnersPage() {
  const { status, user } = useAuth()
  const signedIn = status === 'authenticated'
  const start = { to: signedIn ? dashboardPath(user) : '/register', label: signedIn ? 'Open Dashboard' : 'Get Started' }
  return (
    <SiteShell variant="owner" solid>
      <section id="for-owners" className="ow-hero" aria-labelledby="ow-title">
        <div className="lp-container ow-hero__grid">
          <div>
            <p className="ow-tag">Salon management software</p>
            <h1 id="ow-title">
              Your whole salon, run from <em>one dashboard.</em>
            </h1>
            <p>Appointments, customers, staff, services, billing and business numbers in one place, so you spend less time on registers and more on clients.</p>
            <div className="ow-hero__buttons">
              <Link to={start.to} className="lp-btn lp-btn--gold lp-btn--lg">
                {start.label}
              </Link>
              {!signedIn && (
                <Link to="/login" className="lp-btn lp-btn--glass lp-btn--lg">
                  Owner Login
                </Link>
              )}
            </div>
          </div>
          <Shot name="dashboard" alt="Glamaura dashboard showing today's appointments, customers, revenue and staff" eager />
        </div>
      </section>

      <section id="services" className="ow-types" aria-label="Who Glamaura is for">
        <div className="lp-container">
          <span>Built for</span>
          <ul>
            {salonTypes.map((type) => (
              <li key={type.id}>{type.title}</li>
            ))}
          </ul>
        </div>
      </section>

      <section id="why" className="ow-section" aria-labelledby="ow-why-title">
        <div className="lp-container">
          <div className="ow-head">
            <p className="ow-tag ow-tag--dark">Why salon owners need it</p>
            <h2 id="ow-why-title">A busy salon should not run on memory</h2>
          </div>
          <table className="ow-table">
            <thead>
              <tr>
                <th scope="col">Doing it by hand</th>
                <th scope="col">With Glamaura</th>
              </tr>
            </thead>
            <tbody>
              {ownerProblems.map((item) => (
                <tr key={item.problem}>
                  <td>{item.problem}</td>
                  <td>
                    <Icon name="check" size={16} /> {item.solution}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="features" className="ow-section ow-section--tint" aria-labelledby="ow-features-title">
        <div className="lp-container">
          <div className="ow-head">
            <p className="ow-tag ow-tag--dark">One dashboard</p>
            <h2 id="ow-features-title">Manage every part of your salon</h2>
          </div>
          <Modules />
        </div>
      </section>

      <section className="ow-section ow-section--dark" aria-labelledby="ow-benefits-title">
        <div className="lp-container">
          <div className="ow-head">
            <p className="ow-tag">Business growth</p>
            <h2 id="ow-benefits-title">Less manual work, more time for clients</h2>
          </div>
          <ul className="ow-benefits">
            {benefits.map((item) => (
              <li key={item.title}>
                <Icon name={item.icon} size={22} />
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="how-it-works" className="ow-section" aria-labelledby="ow-how-title">
        <div className="lp-container ow-how">
          <img src="https://images.unsplash.com/photo-1559599101-f09722fb4948?fm=jpg&q=65&w=900&auto=format&fit=crop" alt="A salon workspace ready for the day" loading="lazy" />
          <div>
            <p className="ow-tag ow-tag--dark">How to start</p>
            <h2 id="ow-how-title">From sign up to your first booking</h2>
            <ol>
              {ownerSteps.map((step) => (
                <li key={step.title}>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <Faq items={ownerFaqs} />

      <section className="ow-end" aria-labelledby="ow-end-title">
        <div className="lp-container ow-end__row">
          <div>
            <h2 id="ow-end-title">Ready to run a calmer salon?</h2>
            <p>{signedIn ? 'Your salon is waiting for you.' : 'Request your account. Our team reviews it and emails you.'}</p>
          </div>
          <Link to={start.to} className="lp-btn lp-btn--gold lp-btn--lg">
            {start.label}
          </Link>
        </div>
      </section>
      <ContactSection />
      <WhatsAppButton />
    </SiteShell>
  )
}
