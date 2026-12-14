import { useCallback, useState } from 'react'
import { Linking, Pressable, Share, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchBillingSummary } from '../../api/dashboardApi'
import { fetchBookings, fetchCustomers, fetchNotifications, fetchReviews, fetchSalonSettings, fetchStaff } from '../../api/salonApi'
import { friendlyError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { ROLE_LABELS, roleCan } from '../../auth/permissions'
import { Stars } from '../../components/Reviews'
import { BrandMark } from '../../components/Brand'
import Button from '../../components/Button'
import { Card, ErrorNote, Screen, SectionTitle, StatCard } from '../../components/Screen'
import { webUrl } from '../../config/env'
import { COLORS, FONT, RADIUS, SHADOW, SOFT_SHADOW } from '../../config/theme'
import { formatPaise } from '../../utils/formatPaise'

// Local date as YYYY-MM-DD (the server reads it in the salon's own timezone).
function todayString() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const STATUS = {
  pending: { label: 'Waiting', color: COLORS.warn, bg: COLORS.warnSoft },
  confirmed: { label: 'Confirmed', color: COLORS.info, bg: COLORS.infoSoft },
  completed: { label: 'Completed', color: COLORS.success, bg: COLORS.successSoft },
}

// "14:30" -> "2:30 PM"
function clock12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

// "2026-12-16" -> "16 Dec"
const shortDate = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

function ago(iso) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return `${mins} min ago`
  if (mins < 1440) return `${Math.round(mins / 60)} hr ago`
  return `${Math.round(mins / 1440)} d ago`
}

function QuickAction({ icon, label, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.action, pressed && { opacity: 0.85 }]}>
      <View style={styles.actionIcon}>
        <Ionicons name={icon} size={19} color={COLORS.gold} />
      </View>
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  )
}

// Salon dashboard: the same blocks, numbers and order as the website's dashboard (DashboardOverview.jsx).
// Each block is fetched only if the role may read it, so a receptionist or staff member never even asks
// for numbers they cannot see (and the server would answer 403 anyway).
export default function DashboardScreen({ navigation }) {
  const { user, role, activeSalon, activeSalonId } = useAuth()
  const freelancer = activeSalon?.businessType === 'freelancer'
  const word = freelancer ? 'business' : 'salon'
  const canBilling = roleCan(role, 'billing.read')
  const canAppointments = roleCan(role, 'appointments.read')
  const canCustomers = roleCan(role, 'customers.read')
  const canStaff = !freelancer && roleCan(role, 'staff.read')
  const canNew = roleCan(role, 'appointments.write')
  const canBill = roleCan(role, 'billing.write')
  const canReviews = roleCan(role, 'reviews.read')
  const canSettings = roleCan(role, 'settings.read')
  const canActivity = roleCan(role, 'notifications.read')
  const today = todayString()
  const key = (name) => ['dashboard', activeSalonId, name]

  const todayQuery = useQuery({ queryKey: key(today), queryFn: () => fetchBillingSummary({ from: today, to: today }), enabled: canBilling })
  const allQuery = useQuery({ queryKey: key('billing-all'), queryFn: () => fetchBillingSummary(), enabled: canBilling })
  const bookingsQuery = useQuery({ queryKey: key('bookings'), queryFn: () => fetchBookings({ pageSize: 100 }), enabled: canAppointments })
  const customersQuery = useQuery({ queryKey: key('customers'), queryFn: () => fetchCustomers({ pageSize: 1 }), enabled: canCustomers })
  const staffQuery = useQuery({ queryKey: key('staff'), queryFn: () => fetchStaff({ includeInactive: true }), enabled: canStaff })
  const reviewsQuery = useQuery({ queryKey: key('reviews'), queryFn: () => fetchReviews({ page: 1, pageSize: 3 }), enabled: canReviews })
  const salonQuery = useQuery({ queryKey: key('salon'), queryFn: fetchSalonSettings, enabled: canSettings })
  const activityQuery = useQuery({ queryKey: key('activity'), queryFn: fetchNotifications, enabled: canActivity })

  const queries = [
    [canBilling, todayQuery],
    [canBilling, allQuery],
    [canAppointments, bookingsQuery],
    [canCustomers, customersQuery],
    [canStaff, staffQuery],
    [canReviews, reviewsQuery],
    [canSettings, salonQuery],
    [canActivity, activityQuery],
  ].flatMap(([allowed, query]) => (allowed ? [query] : []))
  const failed = queries.find((q) => q.isError)

  // The spinner shows only for a pull-to-refresh, not for the quiet reload when coming back to this tab.
  const [refreshing, setRefreshing] = useState(false)
  const queryClient = useQueryClient()
  const reload = useCallback(() => queryClient.refetchQueries({ queryKey: ['dashboard', activeSalonId], type: 'active' }), [queryClient, activeSalonId])
  const refetchAll = async () => {
    setRefreshing(true)
    await reload()
    setRefreshing(false)
  }
  // Numbers change on other screens (and on the website), so load them again each time the dashboard opens.
  useFocusEffect(
    useCallback(() => {
      reload()
    }, [reload]),
  )

  const bookings = bookingsQuery.data?.items ?? []
  const todays = bookings.filter((b) => b.date === today && b.status !== 'cancelled')
  const upcoming = bookings
    .filter((b) => b.date >= today && (b.status === 'pending' || b.status === 'confirmed'))
    .sort((a, b) => `${a.date}-${a.startTime}`.localeCompare(`${b.date}-${b.startTime}`))
  const schedule = ['completed', 'confirmed', 'pending'].map((status) => ({ status, count: todays.filter((b) => b.status === status).length })).filter((x) => x.count > 0)
  const staff = staffQuery.data ?? []
  const reviews = reviewsQuery.data
  const salon = salonQuery.data?.salon
  const activity = (activityQuery.data?.notifications ?? []).slice(0, 5)

  const bookingUrl = webUrl(`/book/${activeSalonId}`)
  const message = `Book your appointment at ${salon?.name}: ${bookingUrl}`
  const shareLink = () => Share.share({ message }).catch(() => {})
  const whatsApp = () => Linking.openURL(`https://wa.me/?text=${encodeURIComponent(message)}`)

  const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const value = (query, pick) => (query.data === undefined ? '—' : pick(query.data))

  return (
    <Screen onRefresh={refetchAll} refreshing={refreshing}>
      <View style={styles.hero}>
        <View style={styles.heroRing} pointerEvents="none" />
        <View style={styles.heroMark}>
          <BrandMark size={54} />
        </View>
        <Text style={styles.heroDate}>{dateLabel}</Text>
        <Text style={styles.heroTitle}>{greeting()}, {user?.name?.split(' ')[0]}</Text>
        <Text style={styles.heroText}>Here is how your {word} is doing today.</Text>
        <View style={styles.rolePill}>
          <Ionicons name="shield-checkmark-outline" size={14} color={COLORS.gold} />
          <Text style={styles.roleText} numberOfLines={1}>{activeSalon?.salonName} · {ROLE_LABELS[role] ?? role}</Text>
        </View>
      </View>

      {canNew || canBill ? (
        <View style={styles.quick}>
          {canNew ? <QuickAction icon="calendar-outline" label="New appointment" onPress={() => navigation.navigate('NewAppointment')} /> : null}
          {canBill ? <QuickAction icon="receipt-outline" label="New bill" onPress={() => navigation.navigate('CreateBill')} /> : null}
        </View>
      ) : null}

      {activeSalon?.salonStatus === 'suspended' ? (
        <Card style={styles.warning}>
          <Text style={styles.warningText}>This {word} is suspended. You can view data, but changes are not allowed.</Text>
        </Card>
      ) : null}

      {failed ? <ErrorNote message={friendlyError(failed.error)} onRetry={refetchAll} /> : null}

      <View style={[styles.grid, { marginTop: 12 }]}>
        {canAppointments ? <StatCard icon="calendar-outline" label="Today's appointments" value={value(bookingsQuery, () => todays.length)} loading={bookingsQuery.isLoading} hint={`${todays.filter((b) => b.status === 'pending').length} waiting for confirmation`} /> : null}
        {canCustomers ? <StatCard icon="people-outline" label="Total customers" value={value(customersQuery, (d) => d.meta?.total ?? 0)} loading={customersQuery.isLoading} hint="In your customer list" /> : null}
        {canBilling ? <StatCard icon="cash-outline" label="Today's revenue" value={value(todayQuery, (d) => formatPaise(d.received))} loading={todayQuery.isLoading} hint="Received after refunds" /> : null}
        {canStaff ? <StatCard icon="person-outline" label="Active staff" value={value(staffQuery, () => `${staff.filter((p) => p.active).length} of ${staff.length}`)} loading={staffQuery.isLoading} hint="Marked active" /> : null}
      </View>

      {canAppointments ? (
        <>
          <SectionTitle>Upcoming appointments</SectionTitle>
          <Card>
            {upcoming.length === 0 ? <Text style={styles.muted}>{bookingsQuery.isLoading ? 'Loading…' : 'No upcoming appointments.'}</Text> : null}
            {upcoming.slice(0, 5).map((b, i) => (
              <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Appointment of ${b.customerName}`} onPress={() => navigation.navigate('Appointments')} style={[styles.row, i > 0 && styles.divider]}>
                <View style={styles.when}>
                  <Text style={styles.time}>{clock12(b.startTime)}</Text>
                  <Text style={styles.small}>{b.date === today ? 'Today' : shortDate(b.date)}</Text>
                </View>
                <View style={styles.flex}>
                  <Text style={styles.name} numberOfLines={1}>{b.customerName}</Text>
                  <Text style={styles.small} numberOfLines={1}>{b.services.map((s) => s.name).join(', ')}{!freelancer ? ` · ${b.staffName || 'Any staff'}` : ''}</Text>
                </View>
                <Text style={[styles.badge, { color: STATUS[b.status].color, backgroundColor: STATUS[b.status].bg }]}>{STATUS[b.status].label}</Text>
              </Pressable>
            ))}
            {upcoming.length > 0 ? (
              <Pressable accessibilityRole="button" onPress={() => navigation.navigate('Appointments')} style={styles.more}>
                <Text style={styles.link}>See all appointments{upcoming.length > 5 ? ` (${upcoming.length} upcoming)` : ''}</Text>
              </Pressable>
            ) : null}
          </Card>

          <SectionTitle>Today&apos;s schedule</SectionTitle>
          <Card>
            {schedule.length === 0 ? (
              <Text style={styles.muted}>No appointments today.</Text>
            ) : (
              <>
                <Text style={styles.total}>{todays.length} <Text style={styles.muted}>{todays.length === 1 ? 'appointment' : 'appointments'} today</Text></Text>
                <View style={styles.track}>
                  {schedule.map((x) => <View key={x.status} style={{ flex: x.count, backgroundColor: STATUS[x.status].color }} />)}
                </View>
                {schedule.map((x) => (
                  <View key={x.status} style={styles.legend}>
                    <View style={[styles.dot, { backgroundColor: STATUS[x.status].color }]} />
                    <Text style={[styles.flex, styles.small]}>{STATUS[x.status].label}</Text>
                    <Text style={styles.name}>{x.count}</Text>
                  </View>
                ))}
              </>
            )}
          </Card>
        </>
      ) : null}

      {canStaff ? (
        <>
          <SectionTitle>Staff</SectionTitle>
          <Card>
            {staff.length === 0 ? <Text style={styles.muted}>{staffQuery.isLoading ? 'Loading…' : 'No staff added yet.'}</Text> : null}
            {staff.map((p, i) => (
              <View key={p.id} style={[styles.row, i > 0 && styles.divider]}>
                <View style={styles.flex}>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.small}>{p.title || 'Staff'}</Text>
                </View>
                <Text style={[styles.badge, p.active ? { color: COLORS.success, backgroundColor: COLORS.successSoft } : { color: COLORS.muted, backgroundColor: COLORS.creamDeep }]}>{p.active ? 'Available' : 'On leave'}</Text>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {canReviews ? (
        <>
          <SectionTitle>Customer reviews</SectionTitle>
          <Pressable accessibilityRole="button" accessibilityLabel="Open reviews" onPress={() => navigation.navigate('Reviews')}>
            <Card>
              {reviews && reviews.summary.count > 0 ? (
                <>
                  <View style={styles.score}>
                    <Text style={styles.reviewAvg}>{reviews.summary.average.toFixed(1)}</Text>
                    <View>
                      <Stars value={reviews.summary.average} size={16} />
                      <Text style={styles.small}>{reviews.summary.count} {reviews.summary.count === 1 ? 'review' : 'reviews'}</Text>
                    </View>
                  </View>
                  {[5, 4, 3, 2, 1].map((star) => {
                    const n = reviews.summary.breakdown[star] ?? 0
                    return (
                      <View key={star} style={styles.barRow}>
                        <Text style={styles.barLabel}>{star} ★</Text>
                        <View style={styles.bar}>
                          <View style={[styles.barFill, { width: `${(n / reviews.summary.count) * 100}%` }]} />
                        </View>
                        <Text style={styles.barLabel}>{n}</Text>
                      </View>
                    )
                  })}
                  {reviews.reviews.map((r) => (
                    <View key={r.id} style={[styles.review, styles.divider]}>
                      <View style={styles.reviewHead}>
                        <Text style={styles.name}>{r.customerName}</Text>
                        <Stars value={r.rating} size={13} />
                      </View>
                      {r.comment ? <Text style={styles.small} numberOfLines={2}>{r.comment}</Text> : null}
                    </View>
                  ))}
                  <Text style={[styles.link, styles.more]}>See all reviews and reply</Text>
                </>
              ) : (
                <Text style={styles.muted}>{reviewsQuery.isLoading ? 'Loading…' : 'No reviews yet. Customers get a review request after an appointment is completed.'}</Text>
              )}
            </Card>
          </Pressable>
        </>
      ) : null}

      {salon ? (
        <>
          <SectionTitle>Your booking link</SectionTitle>
          <Card>
            {salon.publicBookingEnabled ? (
              <>
                <Text style={styles.muted}>Share it with customers on WhatsApp or Instagram so they can book online.</Text>
                <Text style={styles.url} selectable>{bookingUrl}</Text>
                <View style={styles.buttons}>
                  <Button title="Share link" icon="share-social-outline" onPress={shareLink} />
                  <Button title="Share on WhatsApp" icon="logo-whatsapp" variant="secondary" onPress={whatsApp} />
                </View>
              </>
            ) : (
              <>
                <Text style={styles.muted}>Publish your booking page to get a link you can share.</Text>
                <Button title="Open settings" variant="secondary" icon="settings-outline" onPress={() => navigation.navigate('Settings')} />
              </>
            )}
          </Card>
        </>
      ) : null}

      {canActivity ? (
        <>
          <SectionTitle>Recent activity</SectionTitle>
          <Card>
            {activity.length === 0 ? <Text style={styles.muted}>{activityQuery.isLoading ? 'Loading…' : 'No recent activity.'}</Text> : null}
            {activity.map((n, i) => (
              <View key={n.id} style={[styles.row, i > 0 && styles.divider]}>
                <Ionicons name="calendar-outline" size={18} color={COLORS.goldDeep} />
                <View style={styles.flex}>
                  <Text style={styles.activity}>{n.title}</Text>
                  <Text style={styles.small}>{ago(n.createdAt)}</Text>
                </View>
              </View>
            ))}
          </Card>
        </>
      ) : null}

      {canBilling ? (
        <>
          <SectionTitle>Billing overall</SectionTitle>
          <View style={styles.grid}>
            <StatCard icon="hourglass-outline" label="Amount pending" value={value(allQuery, (d) => formatPaise(d.pending))} loading={allQuery.isLoading} hint={allQuery.data ? `${allQuery.data.pendingCount} unpaid bills` : undefined} />
            <StatCard icon="trending-up-outline" label="Total billed" value={value(allQuery, (d) => formatPaise(d.billed))} loading={allQuery.isLoading} />
          </View>
        </>
      ) : null}

      {!canBilling && !canAppointments ? (
        <Card>
          <Text style={styles.muted}>Use the More tab to open the sections available to your role.</Text>
        </Card>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: { backgroundColor: COLORS.espresso, borderRadius: RADIUS.xl, padding: 20, marginBottom: 16, borderWidth: 1, borderColor: COLORS.goldLine, overflow: 'hidden', ...SHADOW },
  heroRing: { position: 'absolute', top: -70, right: -60, width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: 'rgba(230,199,103,0.22)' },
  heroMark: { position: 'absolute', top: 18, right: 18 },
  heroDate: { color: COLORS.gold, fontSize: 11, letterSpacing: 1.5, textTransform: 'uppercase', paddingRight: 62 },
  heroTitle: { color: COLORS.cream, fontSize: 25, paddingRight: 62, fontWeight: '700', fontFamily: FONT.heading, marginTop: 6 },
  heroText: { color: COLORS.cream, opacity: 0.85, fontSize: 14, marginTop: 6 },
  rolePill: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', maxWidth: '100%', marginTop: 12, paddingHorizontal: 12, paddingVertical: 5, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: 'rgba(230,199,103,0.5)' },
  roleText: { flexShrink: 1, color: COLORS.gold, fontSize: 13, fontWeight: '600' },
  quick: { flexDirection: 'row', gap: 12, marginBottom: 4 },
  reviewAvg: { fontSize: 30, fontWeight: '700', color: COLORS.espresso, fontFamily: FONT.heading },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.line, padding: 10, ...SOFT_SHADOW },
  actionIcon: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.espresso, alignItems: 'center', justifyContent: 'center' },
  actionText: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.ink },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  divider: { borderTopWidth: 1, borderTopColor: COLORS.line },
  when: { width: 68 },
  time: { fontSize: 13, fontWeight: '700', color: COLORS.ink },
  name: { fontSize: 14, fontWeight: '700', color: COLORS.ink },
  small: { fontSize: 12, color: COLORS.muted, marginTop: 1 },
  badge: { fontSize: 11, fontWeight: '700', paddingHorizontal: 9, paddingVertical: 4, borderRadius: RADIUS.pill, overflow: 'hidden' },
  more: { alignSelf: 'center', paddingTop: 10 },
  link: { color: COLORS.brown, fontWeight: '700', fontSize: 13 },
  total: { fontSize: 24, fontWeight: '700', color: COLORS.espresso, fontFamily: FONT.heading },
  track: { flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginVertical: 10 },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 3 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  score: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 8 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 2 },
  barLabel: { width: 28, fontSize: 12, color: COLORS.muted },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: COLORS.creamDeep, overflow: 'hidden' },
  barFill: { height: 6, backgroundColor: COLORS.gold },
  review: { paddingVertical: 8, marginTop: 6 },
  reviewHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  url: { fontSize: 13, color: COLORS.ink, backgroundColor: COLORS.cream, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.line, padding: 10, marginBottom: 12 },
  buttons: { gap: 10 },
  activity: { fontSize: 14, color: COLORS.ink },
  muted: { fontSize: 14, color: COLORS.muted, marginBottom: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  warning: { borderColor: COLORS.gold, backgroundColor: COLORS.goldSoft },
  warningText: { color: COLORS.ink },
})
