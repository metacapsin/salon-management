import { Box, Button, Typography } from '@mui/material'

export function timeAgo(iso) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hr ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

// Customer ki khabrein ki list (ghanti ke popup aur Notifications page dono me wahi).
export default function NotificationList({ items, onOpen }) {
  return (
    <>
      {items.length === 0 ? (
                <Typography color="text.secondary" sx={{ p: 2.5 }}>
                  No notifications yet. After a salon completes your appointment, you can rate your visit here.
                </Typography>
              ) : (
                <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                  {items.map((n) => (
                    <Box component="li" key={n.id} sx={{ px: 2, py: 1.5, borderBottom: '1px solid #f3ebe0', bgcolor: n.unread ? '#fff8e6' : 'transparent', display: 'grid', gap: 0.5 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: '0.95rem' }}>{n.title}</Typography>
                      <Typography variant="body2" color="text.secondary">
                        {n.body}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, mt: 0.5 }}>
                        <Typography variant="caption" color="text.secondary">
                          {timeAgo(n.createdAt)}
                        </Typography>
                        {n.canReview && (
                          <Button size="small" variant="contained" onClick={() => onOpen(n)} sx={{ '&&': { color: '#fff' }, textTransform: 'none', fontWeight: 700 }}>
                            Write a review
                          </Button>
                        )}
                        {n.type === 'review_submitted' && (
                          <Button size="small" variant="outlined" onClick={() => onOpen(n)} sx={{ textTransform: 'none' }}>
                            View / edit
                          </Button>
                        )}
                        {n.type === 'review_request' && !n.canReview && (
                          <Typography variant="caption" sx={{ color: '#2f7d32', fontWeight: 700 }}>
                            Reviewed ✓
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}

    </>
  )
}
