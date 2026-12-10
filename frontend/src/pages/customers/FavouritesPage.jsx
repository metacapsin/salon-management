import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SiteShell from '../../components/site/SiteShell'
import SalonCard from '../../features/explore/SalonCard'
import SalonDialog from '../../features/explore/SalonDialog'
import useFavourites from '../../features/favourites/useFavourites'
import { SALONS } from '../../components/site/siteLinks'

// /for-customers/favourites: customer ke pasandida salons (wahi SalonCard aur salon popup, naya kuch nahi).
export default function FavouritesPage() {
  const navigate = useNavigate()
  const fav = useFavourites()
  const [open, setOpen] = useState(null)
  const book = (salon) => navigate(`/book/${salon.id}`)

  return (
    <SiteShell variant="customer" solid>
      <div className="lp-container lp-account ex" style={{ maxWidth: 1100 }}>
        <h1>Favourites</h1>
        {fav.loading ? (
          <p>Loading…</p>
        ) : fav.error ? (
          <p role="alert">Could not load your favourites. Please try again.</p>
        ) : fav.salons.length === 0 ? (
          <div className="ex-empty">
            <p>No favourite salons yet. Tap the heart on a salon to save it here.</p>
            <Link className="lp-btn lp-btn--gold" to={SALONS}>
              Find a Salon
            </Link>
          </div>
        ) : (
          <div className="ex-grid">
            {fav.salons.map((salon) => (
              <SalonCard key={salon.id} salon={salon} onOpen={setOpen} onBook={book} />
            ))}
          </div>
        )}
        {open && <SalonDialog salon={open} onClose={() => setOpen(null)} onBook={(salon) => { setOpen(null); book(salon) }} />}
      </div>
    </SiteShell>
  )
}
