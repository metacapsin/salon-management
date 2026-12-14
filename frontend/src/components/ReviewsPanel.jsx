import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { listReviews } from '../api/reviewsApi'
import { useAuth } from '../auth/AuthContext'
import { roleCan } from '../auth/permissions'
import Stars from '../features/reviews/Stars'

// Dashboard par "Customer reviews": average, total, 5..1 breakdown aur 3 sabse naye reviews. Sab asli, owner/manager ko hi dikhta he.
export default function ReviewsPanel() {
  const { role, activeSalonId } = useAuth()
  const allowed = roleCan(role, 'reviews.read')
  const query = useQuery({ queryKey: ['salon', activeSalonId, 'reviews', 'dashboard'], queryFn: () => listReviews({ page: 1, pageSize: 3 }), enabled: allowed && Boolean(activeSalonId) })
  if (!allowed) return null
  const data = query.data

  return (
    <section className="gl-card gl-panel gl-fade-up" style={{ '--delay': '440ms' }} aria-labelledby="gl-reviews-title">
      <h3 id="gl-reviews-title">Customer reviews</h3>
      {query.isError && <p className="gl-empty">Could not load reviews.</p>}
      {data && data.summary.count === 0 && <p className="gl-empty">No reviews yet. Customers get a review request after an appointment is completed.</p>}
      {data && data.summary.count > 0 && (
        <div className="gl-reviews">
          <div className="gl-reviews__score">
            <strong>{data.summary.average.toFixed(1)}</strong>
            <div>
              <Stars value={data.summary.average} size={16} />
              <span>
                {data.summary.count} {data.summary.count === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          </div>
          <div className="gl-reviews__bars">
            {[5, 4, 3, 2, 1].map((star) => {
              const n = data.summary.breakdown[star] ?? 0
              return (
                <div key={star} className="gl-reviews__bar">
                  <span>{star} ★</span>
                  <span className="gl-reviews__track">
                    <span style={{ width: `${(n / data.summary.count) * 100}%` }} />
                  </span>
                  <span>{n}</span>
                </div>
              )
            })}
          </div>
          <ul className="gl-reviews__list">
            {data.reviews.map((r) => (
              <li key={r.id}>
                <div>
                  <strong>{r.customerName}</strong>
                  <Stars value={r.rating} size={13} />
                </div>
                {r.comment && <p>{r.comment.length > 110 ? `${r.comment.slice(0, 110)}…` : r.comment}</p>}
              </li>
            ))}
          </ul>
          <Link to="/reviews" className="gl-link">
            See all reviews and reply
          </Link>
        </div>
      )}
    </section>
  )
}
