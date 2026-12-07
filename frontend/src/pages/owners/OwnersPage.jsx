import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { Faq, SplitRows, Steps } from '../../components/site/PageBlocks'
import SiteShell from '../../components/site/SiteShell'
import WhatsAppButton from '../../components/site/WhatsAppButton'
import { ownerFaqs, ownerProblems, ownerRows, ownerSteps } from '../../data/ownerContent'
import { dashboardPath } from '../../components/site/siteLinks'
import BenefitsSection from '../landing/BenefitsSection'
import ContactSection from '../landing/ContactSection'
import CtaSection from '../landing/CtaSection'
import FeaturesSection from '../landing/FeaturesSection'
import ProductPreview from '../landing/ProductPreview'
import ServicesSection from '../landing/ServicesSection'

// /owners: sirf salon owners ke liye.
export default function OwnersPage() {
  const { status, user } = useAuth()
  const signedIn = status === 'authenticated'
  return (
    <SiteShell variant="owner">
      <section className="lp-banner">
        <div className="lp-container">
          <p className="lp-eyebrow">For Salon Owners</p>
          <h1>
            Run your salon <em>beautifully.</em>
          </h1>
          <p>Glamora is salon management software for salons and beauty parlours: appointments, customers, staff, services, billing and memberships in one place.</p>
          <div className="lp-banner__buttons">
            <Link to={signedIn ? dashboardPath(user) : '/register'} className="lp-btn lp-btn--gold lp-btn--lg">
              {signedIn ? 'Open Dashboard' : 'Register Your Salon'}
            </Link>
            {!signedIn && (
              <Link to="/login" className="lp-btn lp-btn--glass lp-btn--lg">
                Owner Login
              </Link>
            )}
          </div>
        </div>
      </section>
      <section id="why" className="lp-section" aria-labelledby="au-why-title">
        <div className="lp-container">
          <div className="lp-section-head lp-section-head--center">
            <p className="lp-eyebrow lp-eyebrow--dark">Why your salon needs it</p>
            <h2 id="au-why-title">A busy salon should not run on memory</h2>
            <p>Without management software, small slips cost you time, money and clients. Here is how Glamora helps.</p>
          </div>
          <ul className="au-compare">
            {ownerProblems.map((item) => (
              <li key={item.problem}>
                <p>
                  <strong>The problem</strong>
                  {item.problem}
                </p>
                <p>
                  <strong>With Glamora</strong>
                  {item.solution}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ProductPreview />
      <FeaturesSection />
      <BenefitsSection />
      <SplitRows rows={ownerRows} />
      <Steps id="how-it-works" eyebrow="How it works" title="From sign up to your first booking" steps={ownerSteps} />
      <ServicesSection />
      <Faq items={ownerFaqs} />
      <CtaSection />
      <ContactSection />
      <WhatsAppButton />
    </SiteShell>
  )
}
