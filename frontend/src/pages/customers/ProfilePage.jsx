import { Link } from 'react-router-dom'
import { Box, Button, Paper, Typography } from '@mui/material'
import SiteShell from '../../components/site/SiteShell'
import { useCustomer } from '../../customer/CustomerAuthContext'

// /customers/profile: naam aur mobile (badalne ki API abhi nahi hai, isliye sirf dikhate hain).
export default function ProfilePage() {
  const { customer, logout } = useCustomer()
  const rows = [
    ['Name', customer.name],
    ['Mobile number', customer.phone],
  ]
  return (
    <SiteShell variant="customer" solid>
      <div className="lp-container lp-account">
        <h1>My Profile</h1>
        <Paper variant="outlined" sx={{ p: { xs: 2.5, sm: 4 }, borderRadius: 3, display: 'grid', gap: 2 }}>
          {rows.map(([label, value]) => (
            <div key={label}>
              <Typography variant="body2" color="text.secondary">
                {label}
              </Typography>
              <Typography sx={{ fontWeight: 700 }}>{value}</Typography>
            </div>
          ))}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1 }}>
            <Button component={Link} to="/for-customers/bookings" variant="contained" sx={{ '&&': { color: '#fff' } }}>
              My bookings
            </Button>
            <Button component={Link} to="/for-customers/salons" variant="outlined">
              Find a salon
            </Button>
            <Button color="error" onClick={logout}>
              Log out
            </Button>
          </Box>
        </Paper>
      </div>
    </SiteShell>
  )
}
