import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { saveHours } from '../../api/salonApi'
import { friendlyError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import Button from '../../components/Button'
import { Card, Screen, SectionTitle } from '../../components/Screen'
import TextField from '../../components/TextField'
import { COLORS } from '../../config/theme'
import { formatDate } from '../../utils/formatMoney'
import { dateError } from '../../utils/validators'

const DAYS = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
]
const MAX_INTERVALS = 6

// "9:30" / "930" / "09:30" -> "09:30". Anything else -> null.
export function cleanTime(text) {
  const m = String(text ?? '').trim().match(/^(\d{1,2}):?(\d{2})$/)
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return `${String(h).padStart(2, '0')}:${m[2]}`
}
const toMinutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))

// Returns { weeklyHours, problems }. Same rules as the server: 5 minute steps, closing after opening, no overlap, at most 6 a day.
export function buildHours(weekly) {
  const weeklyHours = {}
  const problems = []
  for (const [day, label] of DAYS) {
    const list = []
    for (const it of weekly[day]) {
      const start = cleanTime(it.start)
      const end = cleanTime(it.end)
      if (!start || !end) problems.push(`${label}: enter times like 10:00 and 20:00.`)
      else if (toMinutes(start) % 5 !== 0 || toMinutes(end) % 5 !== 0) problems.push(`${label}: times must be in 5 minute steps.`)
      else if (toMinutes(start) >= toMinutes(end)) problems.push(`${label}: closing time must be after opening time.`)
      else list.push({ start, end })
    }
    list.sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
    for (let i = 1; i < list.length; i++) {
      if (toMinutes(list[i].start) < toMinutes(list[i - 1].end)) {
        problems.push(`${label}: opening intervals cannot overlap.`)
        break
      }
    }
    weeklyHours[day] = list
  }
  return { weeklyHours, problems }
}

// Owner only. Edit the weekly opening hours (a day with no interval is closed) and the holidays; the server checks every rule again.
export default function HoursFormScreen({ navigation, route }) {
  const salon = route.params.salon
  const { activeSalonId } = useAuth()
  const queryClient = useQueryClient()
  const [weekly, setWeekly] = useState(() => Object.fromEntries(DAYS.map(([d]) => [d, (salon.weeklyHours?.[d] ?? []).map((i) => ({ start: i.start, end: i.end }))])))
  const [holidays, setHolidays] = useState(() => (salon.holidays ?? []).map((h) => ({ date: h.date, name: h.name ?? '' })))
  const [newDate, setNewDate] = useState('')
  const [newName, setNewName] = useState('')
  const [problems, setProblems] = useState([])

  const save = useMutation({
    mutationFn: saveHours,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings', activeSalonId] })
      navigation.goBack()
    },
    onError: (error) => {
      const fields = Object.values(error?.fieldErrors ?? {})
      setProblems(fields.length ? fields : [friendlyError(error)])
    },
  })

  const setDay = (day, fn) => setWeekly((w) => ({ ...w, [day]: fn(w[day]) }))
  const update = (day, index, patch) => setDay(day, (list) => list.map((it, i) => (i === index ? { ...it, ...patch } : it)))
  const add = (day) => setDay(day, (list) => [...list, { start: '10:00', end: '20:00' }])
  const remove = (day, index) => setDay(day, (list) => list.filter((_, i) => i !== index))
  // Handy on a phone: copy Monday's hours onto Tuesday to Saturday.
  const copyMonday = () => setWeekly((w) => ({ ...w, ...Object.fromEntries(['tue', 'wed', 'thu', 'fri', 'sat'].map((d) => [d, w.mon.map((i) => ({ ...i }))])) }))

  function addHoliday() {
    const problem = dateError(newDate)
    if (problem) return setProblems([problem])
    if (holidays.some((h) => h.date === newDate.trim())) return setProblems(['That holiday date is already added.'])
    setProblems([])
    setHolidays((list) => [...list, { date: newDate.trim(), name: newName.trim() }].sort((a, b) => a.date.localeCompare(b.date)))
    setNewDate('')
    setNewName('')
  }

  function submit() {
    const { weeklyHours, problems: found } = buildHours(weekly)
    setProblems(found)
    if (found.length) return
    save.mutate({ weeklyHours, holidays })
  }

  return (
    <Screen>
      <SectionTitle>Weekly opening hours</SectionTitle>
      <Card>
        {DAYS.map(([day, label]) => (
          <View key={day} style={styles.day}>
            <Text style={styles.dayName}>{label}</Text>
            {weekly[day].length === 0 ? <Text style={styles.closed}>Closed</Text> : null}
            {weekly[day].map((it, index) => (
              <View key={index} style={styles.interval}>
                <View style={styles.time}>
                  <TextField label="Opens" value={it.start} onChangeText={(v) => update(day, index, { start: v })} placeholder="10:00" keyboardType="numbers-and-punctuation" maxLength={5} />
                </View>
                <View style={styles.time}>
                  <TextField label="Closes" value={it.end} onChangeText={(v) => update(day, index, { end: v })} placeholder="20:00" keyboardType="numbers-and-punctuation" maxLength={5} />
                </View>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${label} hours`} onPress={() => remove(day, index)} style={styles.remove}>
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>
            ))}
            {weekly[day].length < MAX_INTERVALS ? (
              <Pressable accessibilityRole="button" accessibilityLabel={weekly[day].length === 0 ? `Set ${label} hours` : `Add ${label} interval`} onPress={() => add(day)} style={styles.addLink}>
                <Text style={styles.addText}>{weekly[day].length === 0 ? 'Set hours' : 'Add interval'}</Text>
              </Pressable>
            ) : null}
          </View>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Copy Monday to Tuesday-Saturday" onPress={copyMonday} style={styles.addLink}>
          <Text style={styles.addText}>Copy Monday to Tue–Sat</Text>
        </Pressable>
      </Card>

      <SectionTitle>Holidays</SectionTitle>
      <Card>
        {holidays.length === 0 ? <Text style={styles.closed}>No holidays added.</Text> : null}
        {holidays.map((h) => (
          <View key={h.date} style={styles.holiday}>
            <Text style={styles.holidayText}>{formatDate(h.date)}{h.name ? ` · ${h.name}` : ''}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Remove holiday ${h.date}`} onPress={() => setHolidays((list) => list.filter((x) => x.date !== h.date))} style={styles.remove}>
              <Text style={styles.removeText}>Remove</Text>
            </Pressable>
          </View>
        ))}
        <TextField label="Date (YYYY-MM-DD)" value={newDate} onChangeText={setNewDate} placeholder="2026-12-25" keyboardType="numbers-and-punctuation" maxLength={10} />
        <TextField label="Name (optional)" value={newName} onChangeText={setNewName} maxLength={100} />
        <Button title="Add holiday" variant="secondary" onPress={addHoliday} />
      </Card>

      {problems.length > 0 ? (
        <View style={styles.banner}>
          {problems.map((p) => (
            <Text key={p} style={styles.bannerText}>{p}</Text>
          ))}
        </View>
      ) : null}
      <Button title="Save hours" onPress={submit} loading={save.isPending} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  day: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.line },
  dayName: { fontSize: 15, fontWeight: '700', color: COLORS.ink },
  closed: { fontSize: 14, color: COLORS.muted, marginTop: 2 },
  interval: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 6 },
  time: { flex: 1 },
  remove: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 },
  removeText: { color: COLORS.error, fontWeight: '700', fontSize: 13 },
  addLink: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  addText: { color: COLORS.brown, fontWeight: '700', fontSize: 14 },
  holiday: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  holidayText: { flex: 1, fontSize: 14, color: COLORS.ink },
  banner: { backgroundColor: '#fdecea', borderRadius: 10, padding: 12, marginVertical: 12 },
  bannerText: { color: COLORS.error, fontSize: 14 },
})
