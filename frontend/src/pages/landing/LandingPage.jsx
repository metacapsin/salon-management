import { Navigate, useLocation } from 'react-router-dom'
import SiteShell from '../../components/site/SiteShell'
import AboutSection from './AboutSection'
import ContactSection from './ContactSection'
import Hero from './Hero'

// Purane "/#..." links ab alag pages par jaate hain.
const MOVED = {
  '#find-salon': { pathname: '/for-customers/salons' },
  '#for-customers': { pathname: '/for-customers' },
  '#for-owners': { pathname: '/owners' },
  '#features': { pathname: '/owners', hash: '#features' },
  '#services': { pathname: '/owners', hash: '#services' },
}

// Website ka pehla page: yahan sirf chunna hai (customer ya salon owner), saath me About aur Contact.
export default function LandingPage() {
  const { hash, search } = useLocation()
  if (MOVED[hash]) return <Navigate to={{ ...MOVED[hash], search }} replace />
  return (
    <SiteShell variant="home">
      <Hero />
      <AboutSection />
      <ContactSection />
    </SiteShell>
  )
}
