import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button, Paper } from '@mui/material'
import { getMyNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/customerApi'
import SiteShell from '../../components/site/SiteShell'
import NotificationList from '../../features/reviews/NotificationList'
import ReviewDialog from '../../features/reviews/ReviewDialog'
import QueryState from '../../components/QueryState'

// /for-customers/notifications: wahi khabrein jo ghanti me aati hain (review request, thanks), poore page par.
export default function NotificationsPage() {
  const queryClient = useQueryClient()
  const [reviewing, setReviewing] = useState(null)
  const key = ['public', 'notifications']
  const query = useQuery({ queryKey: key, queryFn: getMyNotifications, refetchInterval: 60_000 })
  const refresh = () => queryClient.invalidateQueries({ queryKey: key })
  const markOne = useMutation({ mutationFn: markNotificationRead, onSuccess: refresh })
  const markAll = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: refresh })
  const unread = query.data?.unreadCount ?? 0

  return (
    <SiteShell variant="customer" solid>
      <div className="lp-container lp-account">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h1>Notifications</h1>
          {unread > 0 && (
            <Button size="small" onClick={() => markAll.mutate()} sx={{ textTransform: 'none' }}>
              Mark all as read
            </Button>
          )}
        </div>
        <QueryState query={query}>
          <Paper variant="outlined" sx={{ borderRadius: 3, overflow: 'hidden' }}>
            <NotificationList
              items={query.data?.notifications ?? []}
              onOpen={(n) => {
                if (n.unread) markOne.mutate(n.id)
                setReviewing(n.bookingId)
              }}
            />
          </Paper>
        </QueryState>
        {reviewing && <ReviewDialog bookingId={reviewing} onClose={() => setReviewing(null)} />}
      </div>
    </SiteShell>
  )
}
