import { useState } from 'react'
import { Autocomplete, TextField } from '@mui/material'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { fieldErrorsOf, friendlyError } from '../../api/client'
import { checkBookingTime, createBooking, getCurrentSalon, listBookingSlots, listServices, listStaff } from '../../api/salonApi'
import { useAuth } from '../../auth/AuthContext'
import SelectBox from '../../components/SelectBox'
import { cleanPhoneInput, nameError, normalizePhone, phoneError } from '../../utils/validators'
import { formatDuration } from '../../utils/duration'

// Aaj ki tarikh "YYYY-MM-DD" (local). toISOString UTC deta hai, isliye khud banate hain.
function dateISO(offsetDays = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// "13:05" -> "1:05 PM"
function to12h(t) {
  const h = Number(t.slice(0, 2))
  return `${h % 12 || 12}:${t.slice(3)} ${h < 12 ? 'AM' : 'PM'}`
}
const addMinutes = (t, min) => {
  const total = Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) + min
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}
// Typed time -> "HH:mm". "10:05 AM", "10.05pm", "1005 am", "14:30" chalte hain. AM/PM ke bina 1-12 ghanta saaf nahi hota, isliye ''.
function parseTime(text) {
  const m = /^(\d{1,2})(?:[:.]?(\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(text.trim())
  if (!m) return ''
  let h = Number(m[1])
  const min = Number(m[2] ?? 0)
  if (min > 59) return ''
  if (m[3]) {
    if (h < 1 || h > 12) return ''
    h = (h % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0)
  } else if (h < 13 && h !== 0) return ''
  if (h > 23) return ''
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`
}

const EMPTY = { customerName: '', customerPhone: '', serviceId: '', staffId: '', date: dateISO(), startTime: '', note: '', mode: '', address: '', pincode: '' }

// Naya appointment banane ka page (Dashboard ke "New appointment" button se yahan aate hain).
// Services, staff aur time slots backend se aate hain; save hone par Appointments list khulti hai.
export default function NewAppointmentPage() {
  const { activeSalonId } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [timeText, setTimeText] = useState('') // time input me jo likha/chuna hai

  const services = useQuery({ queryKey: ['salon', activeSalonId, 'services'], queryFn: listServices })
  const staff = useQuery({ queryKey: ['salon', activeSalonId, 'staff'], queryFn: listStaff })
  const serviceList = (services.data?.services ?? []).filter((s) => s.active)
  // Jis staff ne kuch services chuni hon wo sirf unhi ke liye dikhe; khaali list = sab kar sakta hai
  const staffList = (staff.data?.staff ?? []).filter((s) => s.active && (!values.serviceId || !s.serviceIds.length || s.serviceIds.includes(values.serviceId)))

  // Ghar par ya salon me: business ki choice aur chuni hui service dono se tay hota he
  const salonQuery = useQuery({ queryKey: ['salon', activeSalonId, 'current'], queryFn: getCurrentSalon })
  const location = salonQuery.data?.salon?.serviceLocation
  const chosenService = serviceList.find((s) => s.id === values.serviceId)
  const canHome = Boolean(chosenService?.atHome) && location !== 'studio'
  const canSalon = Boolean(chosenService?.atSalon ?? true) && location !== 'customer_home'
  const mode = canHome && (values.mode === 'home' || !canSalon) ? 'home' : 'salon'
  const travelCharge = mode === 'home' ? (salonQuery.data?.salon?.travelCharge ?? salonQuery.data?.salon?.travel?.charge ?? 0) : 0

  // Koi din ke ghante set na hon to kabhi slot nahi banega; saaf bata do
  const hoursMissing = Boolean(salonQuery.data?.salon) && !Object.values(salonQuery.data.salon.weeklyHours ?? {}).some((list) => list?.length)

  const canLoadSlots = Boolean(values.serviceId && values.date && values.date >= dateISO())
  const slots = useQuery({
    queryKey: ['salon', activeSalonId, 'slots', values.date, values.serviceId, values.staffId, mode],
    queryFn: () => listBookingSlots({ ...values, mode }),
    enabled: canLoadSlots,
  })
  const freeSlots = (slots.data?.slots ?? []).filter((s) => s.available)

  // Receptionist koi bhi time (jaise 10:05) chun sakta hai; backend batata hai staff free hai ya nahi
  const selectedService = serviceList.find((s) => s.id === values.serviceId)
  const endTime = values.startTime && selectedService ? addMinutes(values.startTime, selectedService.durationMin) : ''
  const timeCheck = useQuery({
    queryKey: ['salon', activeSalonId, 'time-check', values.date, values.serviceId, values.staffId, values.startTime, mode],
    queryFn: () => checkBookingTime({ ...values, mode }),
    enabled: canLoadSlots && /^\d\d:\d\d$/.test(values.startTime),
  })
  const busyMessage = timeCheck.data && !timeCheck.data.available ? timeCheck.data.message : ''
  const save = useMutation({
    mutationFn: createBooking,
    onSuccess: ({ booking }) => {
      queryClient.invalidateQueries({ queryKey: ['salon', activeSalonId] })
      navigate('/appointments', { state: { created: { name: booking.customerName, date: booking.date, time: booking.startTime } } })
    },
    onError: (error) => {
      setErrors(fieldErrorsOf(error))
      // Slot kisi aur ne le liya ho to taaza list mangao
      if (error?.code === 'SLOT_UNAVAILABLE') {
        setTimeText('')
        setValues((v) => ({ ...v, startTime: '' }))
        slots.refetch()
      }
    },
  })

  function setField(name, value) {
    // Service/staff/date badalne par purana time galat ho sakta hai, isliye hata do
    const resets = ['serviceId', 'staffId', 'date', 'mode'].includes(name)
    if (resets) setTimeText('')
    setValues((v) => ({ ...v, [name]: value, ...(resets ? { startTime: '' } : {}) }))
    setErrors((e) => ({ ...e, [name]: undefined, ...(resets ? { startTime: undefined } : {}) }))
    save.reset()
  }

  function validate() {
    const found = {}
    const nameProblem = nameError(values.customerName)
    if (nameProblem) found.customerName = nameProblem
    const phoneProblem = phoneError(values.customerPhone)
    if (phoneProblem) found.customerPhone = phoneProblem
    if (!values.serviceId) found.serviceId = 'Choose a service.'
    if (!values.date) found.date = 'Choose a date.'
    else if (values.date < dateISO()) found.date = 'The date cannot be in the past.'
    if (timeText.trim() && !values.startTime) found.startTime = 'Enter a valid time, e.g. 10:05 AM.'
    else if (!values.startTime) found.startTime = 'Choose a time.'
    else if (busyMessage) found.startTime = busyMessage
    if (mode === 'home' && values.address.trim().length < 8) found.address = 'Please enter the full address (at least 8 characters).'
    if (mode === 'home' && values.pincode && !/^[1-9]\d{5}$/.test(values.pincode)) found.pincode = 'Please enter a valid 6-digit PIN code.'
    return found
  }

  // Field chhodte hi (blur) sirf usi field ko check karo
  function checkField(name) {
    const message = validate()[name]
    setErrors((e) => ({ ...e, [name]: message }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (save.isPending || timeCheck.isFetching) return // double click se do booking nahi
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return
    save.mutate({
      customerName: values.customerName.trim(),
      customerPhone: normalizePhone(values.customerPhone),
      serviceId: values.serviceId,
      ...(values.staffId ? { staffId: values.staffId } : {}),
      date: values.date,
      startTime: values.startTime,
      note: values.note.trim(),
      mode,
      ...(mode === 'home' ? { address: values.address.trim(), pincode: values.pincode } : {}),
    })
  }

  const cls = (name) => (errors[name] ? 'gl-field gl-field--error' : 'gl-field')
  const loadError = services.isError ? friendlyError(services.error) : staff.isError ? friendlyError(staff.error) : ''
  const formError = save.isError && Object.keys(fieldErrorsOf(save.error)).length === 0 ? friendlyError(save.error) : ''

  let slotHint = 'Choose a service and a date to see available times.'
  if (slots.isFetching) slotHint = 'Loading available times...'
  else if (slots.isError) slotHint = friendlyError(slots.error)
  else if (canLoadSlots && freeSlots.length === 0) slotHint = hoursMissing ? 'Opening hours are not set, so no time can be booked. Set them in Settings.' : 'No free times on this day. Try another date or staff member.'
  else if (canLoadSlots) slotHint = ''

  return (
    <div className="gl-dashboard">
      <section className="gl-card gl-panel gl-appt-new gl-fade-up" aria-labelledby="gl-new-appt-title">
        <div className="gl-panel__head">
          <h3 id="gl-new-appt-title">New appointment</h3>
        </div>
        {loadError && (
          <p className="gl-field__error" role="alert">
            {loadError}
          </p>
        )}
        <form className="gl-form gl-form--compact" onSubmit={handleSubmit} noValidate>
          <div className="gl-form__row gl-form__row--stack-xs">
          <div className={cls('customerName')}>
            <label htmlFor="appt-customer">Customer name</label>
            <input id="appt-customer" className="gl-input" onBlur={() => checkField('customerName')} value={values.customerName} onChange={(e) => setField('customerName', e.target.value)} maxLength={35} autoComplete="off" placeholder="e.g. Priya Sharma" aria-invalid={Boolean(errors.customerName)} />
            {errors.customerName && <p className="gl-field__error">{errors.customerName}</p>}
          </div>

          <div className={cls('customerPhone')}>
            <label htmlFor="appt-phone">Phone number</label>
            <input id="appt-phone" className="gl-input" onBlur={() => checkField('customerPhone')} type="tel" inputMode="tel" value={values.customerPhone} onChange={(e) => setField('customerPhone', cleanPhoneInput(e.target.value))} maxLength={14} autoComplete="off" placeholder="10 digit mobile number" aria-invalid={Boolean(errors.customerPhone)} />
            {errors.customerPhone && <p className="gl-field__error">{errors.customerPhone}</p>}
          </div>
          </div>

          <div className="gl-form__row gl-form__row--stack-xs">
          <div className={cls('serviceId')}>
            <label htmlFor="appt-service">Service</label>
            <SelectBox
              id="appt-service"
              value={values.serviceId}
              onChange={(e) => setField('serviceId', e.target.value)}
              disabled={services.isPending}
              error={Boolean(errors.serviceId)}
              options={[{ value: '', label: services.isPending ? 'Loading services...' : 'Select a service' }, ...serviceList.map((s) => ({ value: s.id, label: `${s.name} · ${formatDuration(s.durationMin)} · ₹${s.price}` }))]}
            />
            {!services.isPending && serviceList.length === 0 && <p className="gl-field__hint">No active services yet. Add one on the Services page first.</p>}
            {(errors.serviceId || errors.serviceIds) && <p className="gl-field__error">{errors.serviceId || errors.serviceIds}</p>}
          </div>

          <div className={cls('staffId')}>
            <label htmlFor="appt-staff">Staff member (optional)</label>
            <SelectBox
              id="appt-staff"
              value={values.staffId}
              onChange={(e) => setField('staffId', e.target.value)}
              disabled={staff.isPending}
              error={Boolean(errors.staffId)}
              options={[{ value: '', label: staff.isPending ? 'Loading staff...' : 'Any available staff' }, ...staffList.map((s) => ({ value: s.id, label: s.title ? `${s.name} · ${s.title}` : s.name }))]}
            />
            {errors.staffId && <p className="gl-field__error">{errors.staffId}</p>}
          </div>
          </div>

          <div className="gl-form__row">
            <div className={cls('date')}>
              <label htmlFor="appt-date">Date</label>
              <input id="appt-date" type="date" className="gl-input" min={dateISO()} max={dateISO(30)} value={values.date} onChange={(e) => setField('date', e.target.value)} aria-invalid={Boolean(errors.date)} />
              {errors.date && <p className="gl-field__error">{errors.date}</p>}
            </div>
            <div className={cls('startTime')}>
              <label htmlFor="appt-time">Time</label>
              <Autocomplete
                freeSolo
                disableClearable
                options={freeSlots.map((s) => to12h(s.time))}
                filterOptions={(o) => o}
                inputValue={timeText}
                onInputChange={(_, text) => {
                  setTimeText(text)
                  setField('startTime', parseTime(text))
                }}
                disabled={!values.serviceId || !values.date}
                renderInput={(params) => <TextField {...params} id="appt-time" placeholder="Select or type, e.g. 10:05 AM" error={Boolean(errors.startTime || busyMessage)} onBlur={() => checkField('startTime')} />}
              />
              {errors.startTime ? (
                <p className="gl-field__error">{errors.startTime}</p>
              ) : busyMessage ? (
                <p className="gl-field__error" role="alert">{busyMessage}</p>
              ) : endTime ? (
                <p className="gl-field__hint">
                  {timeCheck.isFetching ? 'Checking staff availability...' : `${to12h(values.startTime)} to ${to12h(endTime)} (${formatDuration(selectedService.durationMin)}) - available`}
                </p>
              ) : (
                slotHint && <p className="gl-field__hint">{slotHint}</p>
              )}
            </div>
          </div>

          {(canHome || mode === 'home') && (
            <>
              <div className={`gl-form__row${mode === 'home' ? ' gl-form__row--address' : ''}`}>
                {canHome && (
                  <div className={cls('mode')}>
                    <label htmlFor="appt-mode">Where</label>
                    <SelectBox id="appt-mode" value={mode} onChange={(e) => setField('mode', e.target.value)} options={[...(canSalon ? [{ value: 'salon', label: 'At our place' }] : []), { value: 'home', label: "At the customer's home" }]} />
                    {errors.mode && <p className="gl-field__error">{errors.mode}</p>}
                  </div>
                )}
                {mode === 'home' && (
                  <>
                <div className={cls('address')}>
                  <label htmlFor="appt-address">Customer address</label>
                  <textarea id="appt-address" className="gl-input gl-textarea gl-textarea--address" rows={2} maxLength={300} value={values.address} onChange={(e) => setField('address', e.target.value)} />
                  {errors.address && <p className="gl-field__error">{errors.address}</p>}
                </div>
                <div className={cls('pincode')}>
                  <label htmlFor="appt-pincode">PIN code (optional)</label>
                  <input id="appt-pincode" className="gl-input" inputMode="numeric" maxLength={6} value={values.pincode} onChange={(e) => setField('pincode', e.target.value.replace(/\D/g, ''))} />
                  {errors.pincode && <p className="gl-field__error">{errors.pincode}</p>}
                </div>
                  </>
                )}
              </div>
              {mode === 'home' && travelCharge > 0 && <p className="gl-field__hint">Travel charge ₹{travelCharge} will be added.</p>}
            </>
          )}

          <div className="gl-field">
            <label htmlFor="appt-notes">Notes (optional)</label>
            <textarea id="appt-notes" className="gl-input gl-textarea" rows={3} maxLength={300} value={values.note} onChange={(e) => setField('note', e.target.value)} placeholder="Allergies, preferences..." />
            <p className="gl-field__hint">{values.note.length}/300</p>
          </div>

          <p className="gl-form__intro">This is saved as a new request (pending). Confirm it from the Appointments list.</p>
          {formError && (
            <p className="gl-field__error" role="alert">
              {formError}
            </p>
          )}

          <div className="gl-form__actions">
            <button type="button" className="gl-btn gl-btn--ghost" onClick={() => navigate(-1)} disabled={save.isPending}>
              Cancel
            </button>
            <button type="submit" className="gl-btn gl-btn--gold" disabled={save.isPending} aria-busy={save.isPending}>
              {save.isPending ? 'Saving...' : 'Book appointment'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
