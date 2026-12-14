import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Box, Button, Paper, Typography } from '@mui/material'
import { getSalonDetail } from '../../api/publicApi'
import { useCustomer } from '../../customer/CustomerAuthContext'
import QueryState from '../../components/QueryState'
import BookingForm from '../../features/explore/BookingForm'
import SalonCover from '../../features/explore/SalonCover'
import SalonMap from '../../features/explore/SalonMap'
import PortfolioGallery from '../../features/explore/PortfolioGallery'
import useUpcomingCount from '../../features/explore/useUpcomingCount'
import useShowCustomerNav from '../../customer/useShowCustomerNav'
import CustomerBell from '../../features/reviews/CustomerBell'
import { formatMoney } from '../../utils/formatMoney'
import Logo from '../landing/Logo'
import '../../styles/landing.css'
import '../../styles/explore.css'
import '../../styles/experiences.css'

function Booked({ booking }) {
  const when = new Date(`${booking.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  return (
    <Paper variant="outlined" sx={{ p: { xs: 3, md: 5 }, textAlign: 'center', display: 'grid', gap: 1.5, justifyItems: 'center' }}>
      <Typography sx={{ fontSize: '3.5rem' }} aria-hidden>
        🎉
      </Typography>
      <Typography variant="h5" component="h1" sx={{ fontWeight: 800 }}>
        Appointment requested
      </Typography>
      <Typography>
        {booking.salonName}
        <br />
        <strong>
          {when} at {booking.startTime}
        </strong>
      </Typography>
      {booking.offer && (
        <Typography sx={{ px: 2, py: 1, borderRadius: 2, bgcolor: '#fff8e6', border: '1px dashed #e6c767', fontWeight: 600 }}>
          🏷️ Offer applied: {booking.offer.title}. You saved {formatMoney(booking.offer.discount)} (was {formatMoney(booking.subtotal)}).
        </Typography>
      )}
      <Typography color="text.secondary">Total {formatMoney(booking.total)}{booking.travelCharge > 0 && ` including ${formatMoney(booking.travelCharge)} travel charge`}, {booking.mode === 'home' ? 'pay at your home' : 'pay at the salon'}. You will get a call to confirm.</Typography>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 1.5 }}>
        <Button component={Link} to="/for-customers/bookings" variant="contained" sx={{ '&&': { color: '#fff' } }}>
          View My Bookings
        </Button>
        <Button component={Link} to="/for-customers/salons" variant="outlined">
          Back to salons
        </Button>
      </Box>
    </Paper>
  )
}

// Login se pehle: services aur prices dikhao, aur booking ke liye login (login ke baad isi page par wapas).
function LoginToBook({ salon }) {
  const location = useLocation()
  return (
    <Box sx={{ display: 'grid', gap: 1.5 }}>
      <Typography variant="h6" component="h2" sx={{ fontWeight: 800 }}>
        {salon.name}
      </Typography>
      {salon.services.length === 0 && <Typography color="text.secondary">No services listed yet.</Typography>}
      {salon.services.map((service) => (
        <Box key={service.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 1, borderBottom: '1px solid #eadfd3' }}>
          <Typography>
            {service.name}
            <Typography component="span" variant="body2" color="text.secondary">
              {' '}
              · {service.durationMin} min
            </Typography>
          </Typography>
          <Typography sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{formatMoney(service.price)}</Typography>
        </Box>
      ))}
      <Typography color="text.secondary">To choose a date and time, verify your mobile number and email with a one time code.</Typography>
      <Button component={Link} to="/for-customers/login" state={{ from: location }} variant="contained" size="large" sx={{ '&&': { color: '#fff' } }}>
        Log in to book
      </Button>
    </Box>
  )
}

// Appointment book karne ka alag page (/book/:salonId): left me form, right me salon aur uska map.
export default function BookingPage() {
  const { salonId } = useParams()
  const { customer, logout } = useCustomer()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const showCustomerNav = useShowCustomerNav()
  const upcoming = useUpcomingCount(showCustomerNav)
  const [booking, setBooking] = useState(null)
  // Booking ban jaane par My Bookings ki list aur header ka count turant naya ho jaye
  const onBooked = (created) => {
    setBooking(created)
    queryClient.invalidateQueries({ queryKey: ['public', 'my-bookings'] })
  }
  // Naya page hamesha upar se dikhe (Explore ki scroll position yahan na aaye)
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  const query = useQuery({ queryKey: ['public', 'salon', salonId], queryFn: () => getSalonDetail(salonId) })
  const salon = query.data
  // Pichla page (Explore, filters ke saath) hota to wahin wapas, nahi to Explore
  const goBack = () => (window.history.length > 1 ? navigate(-1) : navigate('/for-customers/salons'))

  return (
    <div className="lp ex">
      <header className="ex-header">
        <div className="lp-container ex-header__inner">
          <Link to="/" aria-label="Glamaura home">
            <Logo />
          </Link>
          <div className="ex-header__user">
            <Link to="/for-customers/salons" style={{ color: "#fff", textDecoration: "none" }}>
              All salons
            </Link>
            {showCustomerNav && (
              <>
                <Link to="/for-customers/bookings" style={{ color: '#fff', textDecoration: 'none' }}>
                  My bookings{upcoming > 0 ? ` (${upcoming})` : ''}
                </Link>
                <CustomerBell />
                <Link to="/for-customers/profile" className="ex-header__name" style={{ color: '#fff', textDecoration: 'none' }}>
                  {customer.name}
                </Link>
                <button type="button" className="ex-header__logout" onClick={logout}>
                  Log out
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Title wali patti: header ke neeche ek jagah tiki rehti hai, form scroll karne par ye nahi hilti */}
      {salon && !booking && (
        <div className="ex-titlebar">
          <div className="lp-container ex-titlebar__inner">
            <Button onClick={goBack} size="small" sx={{ textTransform: 'none', color: 'var(--lp-brown)' }}>
              ← Back
            </Button>
            <h1 className="ex-titlebar__title">Book an appointment</h1>
          </div>
        </div>
      )}

      <main className="lp-container ex-main">
        {[400, 404].includes(query.error?.status) ? (
          <Alert severity="info">This salon is not available. The link may be wrong or old.</Alert>
        ) : (
        <QueryState query={query}>
          {salon && booking && <Booked booking={booking} />}
          {salon && !booking && (
            <>
              <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 360px' }, alignItems: 'start' }}>
                <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3, order: { xs: 2, md: 1 } }}>
                  {customer ? <BookingForm salon={salon} onBooked={onBooked} /> : <LoginToBook salon={salon} />}
                  <PortfolioGallery photos={salon.portfolio} />
                </Paper>

                <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden', position: { md: 'sticky' }, top: { md: 150 }, order: { xs: 1, md: 2 } }}>
                  <SalonCover salon={salon} sx={{ height: 190 }} />
                  <Box sx={{ p: 2, display: 'grid', gap: 1 }}>
                    <Typography variant="body2" color="text.secondary">
                      Owner: <strong>{salon.owner.name}</strong>
                      {salon.owner.phone && <> · {salon.owner.phone}</>}
                    </Typography>
                    <SalonMap name={salon.name} address={salon.address} location={salon.location} height={160} />
                  </Box>
                </Paper>
              </Box>
            </>
          )}
        </QueryState>
        )}
      </main>
    </div>
  )
}
