import LandingFooter from '../../pages/landing/LandingFooter'
import LandingNavbar from '../../pages/landing/LandingNavbar'
import '../../styles/landing.css'
import '../../styles/landing-hero.css'
import '../../styles/landing-sections.css'
import '../../styles/landing-content.css'
import '../../styles/explore.css'
import '../../styles/experiences.css'
import '../../styles/audience.css'
import '../../styles/site-nav.css'

// Public pages ka dhancha: navbar + content + footer. variant = 'home' | 'customer' | 'owner'.
// solid: jin pages par upar badi photo nahi, wahan navbar shuru se gehra aur content uske neeche.
export default function SiteShell({ variant, solid = false, children }) {
  return (
    <div className={solid ? 'lp lp--solid' : 'lp'}>
      <a className="lp-skip" href="#main">
        Skip to content
      </a>
      <LandingNavbar variant={variant} solid={solid} />
      <main id="main">{children}</main>
      <LandingFooter variant={variant} />
    </div>
  )
}
