import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Paper } from '@mui/material'
import { getCurrentSalon } from '../api/salonApi'
import { useAuth } from '../auth/AuthContext'
import { roleCan } from '../auth/permissions'
import QueryState from '../components/QueryState'
import Portfolio from '../features/settings/Portfolio'

// Freelance artist ke kaam ki photos. Settings wala hi data aur wahi upload component.
export default function PortfolioPage() {
  const { role, activeSalonId } = useAuth()
  const queryClient = useQueryClient()
  const queryKey = ['salon', activeSalonId, 'current']
  const query = useQuery({ queryKey, queryFn: getCurrentSalon })

  return (
    <QueryState query={query}>
      {query.data?.salon && (
        <Paper sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 3, border: '1px solid #eadfd3' }}>
          <Portfolio photos={query.data.salon.portfolio ?? []} readOnly={!roleCan(role, 'settings.write')} onChanged={() => queryClient.invalidateQueries({ queryKey })} />
        </Paper>
      )}
    </QueryState>
  )
}
