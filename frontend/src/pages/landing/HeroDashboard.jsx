import Icon from '../../components/Icon'

// Hero me dashboard ki jhalak. Asli dashboard (DashboardOverview) jaise hi naam, par data namune ka hai,
// isliye neeche saaf likha hai aur screen reader ko sirf ek chhota label milta hai.
const STATS = [
  { icon: 'calendar', label: "Today's appointments", value: '12' },
  { icon: 'users', label: 'Total customers', value: '248' },
  { icon: 'rupee', label: "Today's revenue", value: '₹18,450' },
  { icon: 'user', label: 'Active staff', value: '6 of 8' },
]
const ROWS = [
  { time: '11:30', name: 'Priya Sharma', service: 'Hair spa · Meera', status: 'Confirmed' },
  { time: '12:15', name: 'Anjali Verma', service: 'Party makeup · Kavita', status: 'Confirmed' },
  { time: '01:00', name: 'Neha Gupta', service: 'Gold facial · Riya', status: 'Waiting' },
]

export default function HeroDashboard() {
  return (
    <figure className="lp-dash">
      <div className="lp-dash__frame" role="img" aria-label="Sample view of the Glamaura salon dashboard">
        <div className="lp-dash__top" aria-hidden="true">
          <img src="/brand/glamora-symbol.svg" alt="" width="26" height="26" />
          <strong>Salon dashboard</strong>
          <span>Today</span>
        </div>
        <div className="lp-dash__body" aria-hidden="true">
          <div className="lp-dash__stats">
            {STATS.map((stat) => (
              <div key={stat.label} className="lp-dash__stat">
                <Icon name={stat.icon} size={16} />
                <b>{stat.value}</b>
                <small>{stat.label}</small>
              </div>
            ))}
          </div>
          <p className="lp-dash__title">Upcoming appointments</p>
          <ul>
            {ROWS.map((row) => (
              <li key={row.time}>
                <time>{row.time}</time>
                <div>
                  <strong>{row.name}</strong>
                  <small>{row.service}</small>
                </div>
                <em className={row.status === 'Waiting' ? 'is-waiting' : ''}>{row.status}</em>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption>Sample preview with demo data</figcaption>
    </figure>
  )
}
