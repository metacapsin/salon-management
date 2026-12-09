import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { fetchEarnings } from '../../api/salonApi'
import { friendlyError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { Segmented } from '../../components/Chips'
import { Card, ErrorNote, Screen, SectionTitle } from '../../components/Screen'
import { LoadingState } from '../../components/States'
import { SummaryPanel } from '../../components/Summary'
import { COLORS } from '../../config/theme'
import { formatDate, formatMoney } from '../../utils/formatMoney'
import { formatPaise } from '../../utils/formatPaise'

const PERIODS = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
  { value: 'month', label: 'This month' },
]

// A freelance artist's earnings. Every number comes from real bookings and payments on the server.
// Booking revenue is in whole rupees; payments and pending amounts are in paise.
export default function EarningsScreen() {
  const { activeSalonId } = useAuth()
  const [period, setPeriod] = useState('today')
  const query = useQuery({ queryKey: ['earnings', activeSalonId], queryFn: fetchEarnings, refetchOnMount: 'always' })
  const data = query.data?.[period]
  const pending = query.data?.pending

  return (
    <Screen onRefresh={query.refetch} refreshing={query.isRefetching}>
      {query.isLoading ? <LoadingState /> : null}
      {query.isError ? <ErrorNote message={friendlyError(query.error)} onRetry={query.refetch} /> : null}
      {data ? (
        <>
          <Segmented options={PERIODS} value={period} onChange={setPeriod} />
          <Text style={styles.range}>{data.from === data.to ? formatDate(data.from) : `${formatDate(data.from)} – ${formatDate(data.to)}`}</Text>
          <SummaryPanel
            value={formatPaise(data.received)}
            label="Payments received"
            icon="cash-outline"
            tiles={[
              { icon: 'calendar-outline', label: 'Booking revenue', value: formatMoney(data.bookingRevenue), hint: `${data.completedBookings} completed` },
              { icon: 'time-outline', label: 'Pending on bills', value: formatPaise(pending.amount), hint: `${pending.count} unpaid, all dates` },
            ]}
          />
          <SectionTitle>Payments by method</SectionTitle>
          <Card>
            {[['Cash', data.byMethod.cash], ['UPI', data.byMethod.upi], ['Card', data.byMethod.card], ['Refunds (already taken off)', data.refunded]].map(([label, amount]) => (
              <View key={label} style={styles.row}>
                <Text style={styles.label}>{label}</Text>
                <Text style={styles.amount}>{formatPaise(amount)}</Text>
              </View>
            ))}
          </Card>
          <Text style={styles.note}>Booking revenue counts appointments marked completed. Payments are the money recorded on your bills, so the two can differ. Do not add them together.</Text>
        </>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  range: { textAlign: 'center', fontSize: 13, color: COLORS.muted, marginVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 7 },
  label: { flex: 1, fontSize: 14, color: COLORS.ink },
  amount: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  note: { fontSize: 12, color: COLORS.muted, marginTop: 10 },
})
