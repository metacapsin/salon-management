import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Alert, Dialog } from '@mui/material'
import { friendlyError } from '../../api/client'
import { cancelMyBooking, getMyBookings } from '../../api/customerApi'
import QueryState from '../../components/QueryState'
import SiteShell from '../../components/site/SiteShell'
import ReviewDialog from '../../features/reviews/ReviewDialog'
import { isActiveBooking, tabOf } from '../../utils/bookingTabs'
import { formatMoney } from '../../utils/formatMoney'
import '../../styles/my-bookings.css'

const STATUS_LABEL = { pending: 'Awaiting confirmation', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' }
const TABS = [
  { key: 'all', label: 'All' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'cancelled', label: 'Cancelled' },
]
// Upcoming = aane wali (pending/confirmed, tareekh nikli nahi). Past = completed ya tareekh nikal gayi. Cancelled alag.
const inTab = (b, key) => (key === 'all' ? true : tabOf(b) === key)

const isActive = isActiveBooking
const longDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const dayLabel = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const duration = (min) => (min >= 60 ? `${Math.floor(min / 60)} hr${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`)

function SalonThumb({ booking }) {
  const [broken, setBroken] = useState(false)
  if (booking.salonImage && !broken) return <img className="mb-card__img" src={booking.salonImage} alt="" loading="lazy" onError={() => setBroken(true)} />
  return <div className="mb-card__logo" aria-hidden="true">{booking.salonName.charAt(0).toUpperCase()}</div>
}

function Fact({ label, children, price }) {
  return (
    <div className={price ? 'mb-fact mb-fact--price' : 'mb-fact'}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

// Cancel ka kaam: server me status badalta hai, phir list dobara aati hai.
function useCancel(booking) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => cancelMyBooking(booking.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['public', 'my-bookings'] }),
  })
}

function CancelControls({ booking, cancel }) {
  const [asking, setAsking] = useState(false) // cancel se pehle ek baar poochna
  if (!asking) {
    return (
      <button type="button" className="mb-btn mb-btn--danger" onClick={() => setAsking(true)}>
        Cancel Appointment
      </button>
    )
  }
  return (
    <>
      <button type="button" className="mb-btn mb-btn--danger" disabled={cancel.isPending} onClick={() => cancel.mutate(booking.id)}>
        {cancel.isPending ? 'Cancelling…' : 'Yes, cancel it'}
      </button>
      <button type="button" className="mb-btn" onClick={() => setAsking(false)}>
        Keep it
      </button>
    </>
  )
}

function BookingCard({ booking, onDetails, onReview }) {
  const cancel = useCancel(booking)
  const status = booking.status
  const active = isActive(booking)

  return (
    <li className="mb-card">
      <SalonThumb booking={booking} />
      <div className="mb-card__body">
        <div className="mb-card__top">
          <h2 className="mb-card__salon">{booking.salonName}</h2>
          <span className={`mb-badge mb-badge--${status}`}>{STATUS_LABEL[status] ?? status}</span>
        </div>

        <dl className="mb-facts">
          <Fact label="Date">{dayLabel(booking.date)}</Fact>
          <Fact label="Time">{booking.startTime}</Fact>
          <Fact label="Service">{booking.services.join(', ')}</Fact>
          {booking.staffName ? <Fact label="Stylist">{booking.staffName}</Fact> : null}
          <Fact label="Duration">{duration(booking.durationMin)}</Fact>
          <Fact label="Total" price>{formatMoney(booking.total)}</Fact>
        </dl>

        {booking.mode === 'home' ? <p className="mb-note mb-note--muted">At-home service</p> : null}
        {booking.studioAddress ? (
          <p className="mb-note mb-note--muted">
            📍 {booking.studioAddress} ·{' '}
            <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(booking.studioAddress)}`} target="_blank" rel="noopener noreferrer">
              Get directions
            </a>
          </p>
        ) : null}
        {status === 'cancelled' ? <p className="mb-note">This appointment was cancelled.{booking.cancelReason ? ` Reason: ${booking.cancelReason}` : ''}</p> : null}
        {active && !booking.canCancel ? <p className="mb-note mb-note--muted">Too close to the start time to cancel online. Please call the salon.</p> : null}
        {cancel.isError ? <Alert severity="error">{friendlyError(cancel.error)}</Alert> : null}

        <div className="mb-card__foot">
          <span className="mb-ref">
            Booking ID <b>#{booking.bookingRef}</b>
          </span>
          <div className="mb-actions">
            <button type="button" className="mb-btn" onClick={() => onDetails(booking)}>
              View Details
            </button>
            {active && booking.canCancel ? <CancelControls booking={booking} cancel={cancel} /> : null}
            {status === 'completed' ? (
              <Link className="mb-btn mb-btn--gold" to={`/book/${booking.salonId}`}>
                Book Again
              </Link>
            ) : null}
            {booking.canReview || booking.reviewId ? (
              <button type="button" className="mb-btn" onClick={() => onReview(booking.id)}>
                {booking.reviewId ? 'View / edit review' : 'Write a review'}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </li>
  )
}

function Row({ label, children, total }) {
  return (
    <div className={total ? 'mb-dialog__row mb-dialog__row--total' : 'mb-dialog__row'}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function DetailsDialog({ booking, onClose }) {
  const cancel = useCancel(booking)
  const status = booking.status
  const active = isActive(booking)
  const items = booking.serviceItems ?? []
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="mb-details-title" slotProps={{ paper: { sx: { borderRadius: 3, overflow: 'hidden' } } }}>
      <div className="mb-dialog__head">
        <h2 id="mb-details-title">Booking details</h2>
        <button type="button" className="mb-dialog__close" onClick={onClose} aria-label="Close">
          ×
        </button>
      </div>
      <div className="mb-dialog__body">
        <div className="mb-card__top">
          <h3 className="mb-card__salon">{booking.salonName}</h3>
          <span className={`mb-badge mb-badge--${status}`}>{STATUS_LABEL[status] ?? status}</span>
        </div>
        <dl className="mb-dialog__rows">
          <Row label="Booking ID">#{booking.bookingRef}</Row>
          <Row label="Date">{longDate(booking.date)}</Row>
          <Row label="Time">{booking.startTime}</Row>
          <Row label="Duration">{duration(booking.durationMin)}</Row>
          {booking.staffName ? <Row label="Stylist">{booking.staffName}</Row> : null}
          <Row label="Service type">{booking.mode === 'home' ? 'At home' : 'At the salon'}</Row>
          {booking.homeAddress ? <Row label="Your address">{booking.homeAddress}</Row> : null}
          {booking.studioAddress ? <Row label="Studio address">{booking.studioAddress}</Row> : null}
          {items.map((s, i) => (
            <Row key={`${s.name}-${i}`} label={s.name}>
              {formatMoney(s.price)}
            </Row>
          ))}
          {booking.travelCharge > 0 ? <Row label="Travel charge">{formatMoney(booking.travelCharge)}</Row> : null}
          {booking.offer ? <Row label={`Offer: ${booking.offer.title}`}>− {formatMoney(booking.offer.discount)}</Row> : null}
          {booking.membership ? <Row label={`Membership: ${booking.membership.planName}`}>− {formatMoney(booking.membership.discount)}</Row> : null}
          <Row label="Total" total>
            {formatMoney(booking.total)}
          </Row>
          {booking.note ? <Row label="Your note">{booking.note}</Row> : null}
          {booking.createdAt ? <Row label="Booked on">{new Date(booking.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Row> : null}
        </dl>
        {status === 'cancelled' ? <p className="mb-note">This appointment was cancelled.{booking.cancelReason ? ` Reason: ${booking.cancelReason}` : ''}</p> : null}
        {cancel.isError ? <Alert severity="error">{friendlyError(cancel.error)}</Alert> : null}
      </div>
      <div className="mb-dialog__foot">
        {active && booking.canCancel ? <CancelControls booking={booking} cancel={cancel} /> : null}
        {status === 'completed' ? (
          <Link className="mb-btn mb-btn--gold" to={`/book/${booking.salonId}`}>
            Book Again
          </Link>
        ) : null}
        <button type="button" className="mb-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </Dialog>
  )
}

const EMPTY = {
  all: ['No appointments yet', 'Find a salon you like and book your first visit.'],
  upcoming: ['No upcoming appointments', 'Book a salon to see your next visit here.'],
  past: ['No past appointments', 'Your completed visits will show up here.'],
  cancelled: ['No cancelled appointments', 'Appointments you cancel will be listed here.'],
}

// /for-customers/bookings: customer ki apni appointments (login zaroori; server sirf usi ki deta hai).
export default function MyBookingsPage() {
  const [tab, setTab] = useState('all')
  const [reviewing, setReviewing] = useState(null)
  const [detailsId, setDetailsId] = useState(null)
  const query = useQuery({ queryKey: ['public', 'my-bookings'], queryFn: getMyBookings, staleTime: 0 })
  const bookings = useMemo(() => query.data ?? [], [query.data])

  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, bookings.filter((b) => inTab(b, t.key)).length])), [bookings])
  const shown = useMemo(() => {
    const rows = bookings.filter((b) => inTab(b, tab))
    // Upcoming: sabse paas wali pehle. Baaki: nayi pehle (server ki order).
    return tab === 'upcoming' ? [...rows].sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)) : rows
  }, [bookings, tab])
  const details = detailsId ? bookings.find((b) => b.id === detailsId) : null

  return (
    <SiteShell variant="customer" solid>
      <div className="lp-container mb">
        <div className="mb__head">
          <div>
            <h1>My Bookings</h1>
            <p>Track, manage and rebook your salon appointments.</p>
          </div>
          <Link className="mb-btn mb-btn--gold" to="/for-customers/salons">
            + Book a salon
          </Link>
        </div>

        <QueryState query={query}>
          <div className="mb-tabs" role="tablist" aria-label="Filter bookings">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" className="mb-tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label}
                <span className="mb-tab__count">{counts[t.key]}</span>
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <div className="mb-empty">
              <h2>{EMPTY[tab][0]}</h2>
              <p>{EMPTY[tab][1]}</p>
              <Link className="mb-btn mb-btn--gold" to="/for-customers/salons">
                Find a salon
              </Link>
            </div>
          ) : (
            <ul className="mb-list">
              {shown.map((booking) => (
                <BookingCard key={booking.id} booking={booking} onDetails={(b) => setDetailsId(b.id)} onReview={setReviewing} />
              ))}
            </ul>
          )}
        </QueryState>
      </div>
      {details && <DetailsDialog booking={details} onClose={() => setDetailsId(null)} />}
      {reviewing && <ReviewDialog bookingId={reviewing} onClose={() => setReviewing(null)} />}
    </SiteShell>
  )
}
