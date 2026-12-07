import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { dashboardPath } from '../../components/site/siteLinks'
import Reveal from './Reveal'

// Aakhri bada "call to action": salon owner ko register, login ya apne dashboard ki taraf bhejta hai.
export default function CtaSection() {
  const { status, user } = useAuth()
  const signedIn = status === 'authenticated'
  return (
    <section className="lp-cta" aria-labelledby="lp-cta-title">
      <div className="lp-container">
        <Reveal>
          <div className="lp-cta__box">
            <h2 id="lp-cta-title">Ready to bring calm to your salon?</h2>
            <p>{signedIn ? 'Your salon is waiting for you.' : 'Create your account and set up your salon in a few minutes.'}</p>
            <div className="lp-cta__buttons">
              <Link to={signedIn ? dashboardPath(user) : '/register'} className="lp-btn lp-btn--gold lp-btn--lg">
                {signedIn ? 'Open Dashboard' : 'Register Your Salon'}
              </Link>
              {!signedIn && (
                <Link to="/login" className="lp-btn lp-btn--glass lp-btn--lg">
                  Login
                </Link>
              )}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
