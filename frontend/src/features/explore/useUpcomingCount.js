import { useQuery } from '@tanstack/react-query'
import { getMyBookings } from '../../api/customerApi'
import { tabOf } from '../../utils/bookingTabs'

// Customer ki aane wali (upcoming) appointments ki ginti, "My Bookings" link par dikhane ke liye.
// Ginti customer ki apni bookings se hi aati hai (wahi server call jo My Bookings page karta hai). enabled=false ho to kuch nahi mangta.
export default function useUpcomingCount(enabled) {
  const query = useQuery({ queryKey: ['public', 'my-bookings'], queryFn: getMyBookings, staleTime: 30_000, enabled })
  return enabled ? (query.data ?? []).filter((b) => tabOf(b) === 'upcoming').length : 0
}
