import { NavLink } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getMyNotifications } from '../../api/customerApi'
import Icon from '../Icon'
import { useCustomer } from '../../customer/CustomerAuthContext'
import useUpcomingCount from '../../features/explore/useUpcomingCount'
import { SALONS } from './siteLinks'
import '../../styles/customer-nav.css'

const ITEMS = [
  { to: SALONS, label: 'Home', long: 'Find Salon', icon: 'search' },
  { to: '/for-customers/bookings', label: 'Bookings', long: 'My Bookings', icon: 'calendar', badge: 'upcoming' },
  { to: '/for-customers/favourites', label: 'Favourites', long: 'Favourites', icon: 'heart' },
  { to: '/for-customers/notifications', label: 'Alerts', long: 'Notifications', icon: 'bell', badge: 'unread' },
  { to: '/for-customers/profile', label: 'Profile', long: 'My Profile', icon: 'user' },
]

// Customer ka navigation: mobile par neeche fixed bar (app jaisa), desktop par header ke neeche chhoti patti.
// Ek hi list dono jagah; koi dashboard ya sidebar nahi.
export default function CustomerNav() {
  const { status } = useCustomer()
  const signedIn = status === 'authenticated'
  const upcoming = useUpcomingCount(signedIn)
  const unreadQuery = useQuery({ queryKey: ['public', 'notifications'], queryFn: getMyNotifications, enabled: signedIn, refetchInterval: 60_000 })
  const counts = { upcoming, unread: unreadQuery.data?.unreadCount ?? 0 }

  const links = (long) =>
    ITEMS.map((item) => {
      const n = item.badge ? counts[item.badge] : 0
      return (
        <NavLink key={item.to} to={item.to} end className={({ isActive }) => (isActive ? 'cn-link is-active' : 'cn-link')}>
          <span className="cn-icon">
            <Icon name={item.icon} size={22} />
            {n > 0 && <span className="cn-badge" aria-label={`${n} new`}>{n > 9 ? '9+' : n}</span>}
          </span>
          <span className="cn-label">{long ? item.long : item.label}</span>
        </NavLink>
      )
    })

  return (
    <>
      <nav className="cn-top" aria-label="Customer">
        <div className="lp-container cn-top__inner">{links(true)}</div>
      </nav>
      <nav className="cn-bottom" aria-label="Customer">
        {links(false)}
      </nav>
    </>
  )
}
