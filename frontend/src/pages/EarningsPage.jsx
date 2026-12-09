import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getEarnings } from '../api/earningsApi'
import { useAuth } from '../auth/AuthContext'
import QueryState from '../components/QueryState'
import StatCard from '../components/StatCard'
import { formatMoney, formatPaise } from '../utils/formatMoney'

const PERIODS = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
]

const day = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// Freelancer ki kamaai. Saare numbers server ke asli bookings aur payments se aate hain.
export default function EarningsPage() {
  const { activeSalonId } = useAuth()
  const query = useQuery({ queryKey: ['salon', activeSalonId, 'earnings'], queryFn: getEarnings, refetchOnMount: 'always' })
  const [period, setPeriod] = useState('today')
  const data = query.data?.[period]

  return (
    <QueryState query={query}>
      {data && (
        <div className="gl-dashboard">
          <div className="gl-periods" role="group" aria-label="Period">
            {PERIODS.map((p) => (
              <button key={p.id} type="button" className={p.id === period ? 'gl-btn gl-btn--gold' : 'gl-btn gl-btn--ghost'} aria-pressed={p.id === period} onClick={() => setPeriod(p.id)}>
                {p.label}
              </button>
            ))}
            <span className="gl-panel__sub">{data.from === data.to ? day(data.from) : `${day(data.from)} – ${day(data.to)}`}</span>
          </div>

          <section className="gl-stats gl-stats--3" aria-label="Earnings summary">
            <StatCard icon="calendar" label="Booking revenue" value={formatMoney(data.bookingRevenue)} note={`${data.completedBookings} completed booking${data.completedBookings === 1 ? '' : 's'}`} />
            <StatCard icon="rupee" label="Payments received" value={formatPaise(data.received)} note={`After refunds of ${formatPaise(data.refunded)}`} />
            <StatCard icon="clock" label="Pending on bills" value={formatPaise(query.data.pending.amount)} note={`${query.data.pending.count} unpaid bill${query.data.pending.count === 1 ? '' : 's'}, all dates`} />
          </section>

          <section className="gl-card gl-panel" aria-labelledby="gl-methods-title">
            <h3 id="gl-methods-title">Payments by method</h3>
            <dl className="gl-methods">
              {[['Cash', data.byMethod.cash], ['UPI', data.byMethod.upi], ['Card', data.byMethod.card]].map(([label, amount]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{formatPaise(amount)}</dd>
                </div>
              ))}
            </dl>
            <p className="gl-panel__sub">
              Booking revenue counts appointments marked completed. Payments are the money recorded on your bills, so the two can differ. Do not add them together. <Link to="/billing">Open billing</Link>
            </p>
          </section>
        </div>
      )}
    </QueryState>
  )
}
