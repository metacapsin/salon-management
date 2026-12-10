// Customer ki booking ko "Upcoming / Past / Cancelled" me bantne ke niyam. My Bookings page aur header ka count, dono yahi use karte hain.
export const todayString = () => new Date().toLocaleDateString('en-CA') // YYYY-MM-DD (customer ke device ke hisaab se aaj)
export const isActiveBooking = (b) => b.status === 'pending' || b.status === 'confirmed'

// Upcoming = abhi chalu (pending/confirmed) aur tareekh nikli nahi. Past = completed, ya jiski tareekh nikal gayi. Cancelled alag.
export function tabOf(b) {
  if (b.status === 'cancelled') return 'cancelled'
  if (isActiveBooking(b) && b.date >= todayString()) return 'upcoming'
  return 'past'
}
