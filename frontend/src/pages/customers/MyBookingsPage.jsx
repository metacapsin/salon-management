import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Alert, Box, Button, Chip, Paper, Typography } from '@mui/material'
import { friendlyError } from '../../api/client'
import { cancelMyBooking, getMyBookings } from '../../api/customerApi'
import QueryState from '../../components/QueryState'
import SiteShell from '../../components/site/SiteShell'
import ReviewDialog from '../../features/reviews/ReviewDialog'
import { formatMoney } from '../../utils/formatMoney'

const STATUS = {
  pending: { label: 'Waiting for confirmation', color: 'warning' },
  confirmed: { label: 'Confirmed', color: 'success' },
  completed: { label: 'Completed', color: 'default' },
  cancelled: { label: 'Cancelled', color: 'error' },
}
const day = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

function BookingCard({ booking, onReview }) {
  const queryClient = useQueryClient()
  const [asking, setAsking] = useState(false) // cancel se pehle ek baar poochna
  const cancel = useMutation({
    mutationFn: () => cancelMyBooking(booking.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['public', 'my-bookings'] }),
  })
  const status = STATUS[booking.status] ?? { label: booking.status, color: 'default' }

  return (
    <Paper component="li" variant="outlined" sx={{ p: { xs: 2, sm: 3 }, borderRadius: 3, display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 1 }}>
        <Typography component="h2" variant="h6" sx={{ fontWeight: 800 }}>
          {booking.salonName}
        </Typography>
        <Chip size="small" label={status.label} color={status.color} />
      </Box>
      <Typography>
        <strong>
          {day(booking.date)} at {booking.startTime}
        </strong>
        {booking.mode === 'home' && ' · At home'}
      </Typography>
      <Typography color="text.secondary">
        {booking.services.join(', ')} · {formatMoney(booking.total)}
      </Typography>
      {booking.studioAddress && (
        <Typography variant="body2">
          📍 {booking.studioAddress} ·{' '}
          <a href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(booking.studioAddress)}`} target="_blank" rel="noopener noreferrer">
            Get directions
          </a>
        </Typography>
      )}
      {cancel.isError && <Alert severity="error">{friendlyError(cancel.error)}</Alert>}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {booking.canCancel && !asking && (
          <Button variant="outlined" color="error" onClick={() => setAsking(true)}>
            Cancel appointment
          </Button>
        )}
        {booking.canCancel && asking && (
          <>
            <Button variant="contained" color="error" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              Yes, cancel it
            </Button>
            <Button onClick={() => setAsking(false)}>Keep it</Button>
          </>
        )}
        {(booking.canReview || booking.reviewId) && (
          <Button variant="outlined" onClick={() => onReview(booking.id)}>
            {booking.reviewId ? 'View / edit review' : 'Write a review'}
          </Button>
        )}
      </Box>
    </Paper>
  )
}

// /customers/bookings: customer ki apni appointments (login zaroori; server sirf usi ki deta hai).
export default function MyBookingsPage() {
  const [reviewing, setReviewing] = useState(null)
  const query = useQuery({ queryKey: ['public', 'my-bookings'], queryFn: getMyBookings, staleTime: 0 })
  const bookings = query.data ?? []

  return (
    <SiteShell variant="customer" solid>
      <div className="lp-container lp-account">
        <h1>My Bookings</h1>
        <QueryState query={query}>
          {bookings.length === 0 ? (
            <Alert severity="info" action={<Button component={Link} to="/for-customers/salons" color="inherit">Find a salon</Button>}>
              You have no appointments yet.
            </Alert>
          ) : (
            <Box component="ul" sx={{ display: 'grid', gap: 2, p: 0, m: 0, listStyle: 'none' }}>
              {bookings.map((booking) => (
                <BookingCard key={booking.id} booking={booking} onReview={setReviewing} />
              ))}
            </Box>
          )}
        </QueryState>
      </div>
      {reviewing && <ReviewDialog bookingId={reviewing} onClose={() => setReviewing(null)} />}
    </SiteShell>
  )
}
