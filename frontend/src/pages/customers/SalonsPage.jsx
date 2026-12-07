import SiteShell from '../../components/site/SiteShell'
import ExploreSection from '../../features/explore/ExploreSection'

// /customers/salons: salon search, details aur booking ki shuruaat (wahi purana ExploreSection).
export default function SalonsPage() {
  return (
    <SiteShell variant="customer" solid>
      <ExploreSection />
    </SiteShell>
  )
}
