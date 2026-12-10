// Business ke type ke hisaab se booking ke niyam: ek saath kitni bookings, travel ka gap aur travel charge.
const { Salon, Staff, Branch, Booking } = require('../../models')
const ApiError = require('../../utils/apiError')
const { CAPACITY, buildSlots, checkStart, overlaps, toMin } = require('./slots')

const SOLO_TYPES = ['home_studio', 'freelancer']
const DEFAULT_TRAVEL_GAP_MIN = 30
const OPEN_STATUSES = ['pending', 'confirmed']
const BOOKED_MESSAGE = 'This time slot is already booked. Please select another time.'

const isSolo = (salon) => SOLO_TYPES.includes(salon.businessType)

// Akela professional: ek waqt me ek hi booking, aur home visit ke aage-peeche travel ka gap. Salon: pehle jaisa.
const rulesFor = (salon) => ({
  capacity: isSolo(salon) ? 1 : CAPACITY,
  gap: isSolo(salon) ? (salon.travel?.gapMin ?? DEFAULT_TRAVEL_GAP_MIN) : 0,
})

const travelChargeFor = (salon, mode) => (mode === 'home' ? (salon.travel?.charge ?? 0) : 0)

// Transaction ke andar sabse pehle: ek business ki do booking ek saath aayein to ek ruk kar dobara check karti he
const lockCalendar = (salonId, session) => Salon.updateOne({ _id: salonId }, { $inc: { bookingSeq: 1 } }, { session, timestamps: false })

// ---------- staff ke hisaab se booking ----------
// Salon me active staff ho to har appointment ko ek staff milta he (aur wahi uska calendar rokta he).
// Akele professional ya bina-staff salon me null milta he, aur purana "salon capacity" wala hisaab chalta he.
const hasOwnHours = (staff) => Object.values(staff.weeklyHours ?? {}).some((day) => day?.length)
const hoursFor = (branch, staff) => (hasOwnHours(staff) ? { ...branch, weeklyHours: staff.weeklyHours } : branch)
const sameId = (a, b) => String(a) === String(b)
const onLeave = (staff, date) => (staff.leaves ?? []).some((l) => l.from <= date && date <= l.to)

async function staffPool(salon, serviceIds, session = null) {
  if (isSolo(salon)) return null
  const all = await Staff.find({ salonId: salon._id, active: true }).session(session).lean()
  if (!all.length) return null
  // Staff ne services chuni hon to sirf unhi ke liye; khaali list = sab kar sakta hai
  const qualified = all.filter((s) => !s.serviceIds?.length || serviceIds.every((id) => s.serviceIds.some((sid) => sameId(sid, id))))
  return { all, qualified }
}

// Chuna hua staff (ya "koi bhi") us din, us waqt free he? Pehle wala free staff milta he (kam kaam wala pehle).
// Purani bina-staff bookings bhi ek staff ki jagah ghertin hain, isliye free staff unse zyada hone chahiye.
async function pickStaff(salon, pool, { date, startTime, durationMin, mode, staffId, session = null }) {
  const [branch, bookings] = await Promise.all([
    Branch.findOne({ salonId: salon._id }).session(session).lean(),
    Booking.find({ salonId: salon._id, date, status: { $in: OPEN_STATUSES } }).select('startTime durationMin mode staffId').session(session).lean(),
  ])
  const start = toMin(startTime)
  const unassigned = bookings.filter((b) => !b.staffId && overlaps(b, start, start + durationMin, { mode, gap: 0 })).length
  const mine = (s) => bookings.filter((b) => b.staffId && sameId(b.staffId, s._id))
  const check = (s) => (onLeave(s, date) ? { ok: false, reason: 'leave', message: `${s.name} is on leave on this date.` } : checkStart({ date, startTime, durationMin, branch: hoursFor(branch, s), bookings: mine(s), timeZone: salon.timezone, staffName: s.name, mode, capacity: 1 }))

  const results = pool.all.map((s) => ({ staff: s, result: check(s) }))
  const free = results.filter((r) => r.result.ok)
  const wanted = staffId ? results.find((r) => sameId(r.staff._id, staffId)) : null
  const eligible = staffId ? (wanted?.result.ok ? [wanted] : []) : free.filter((r) => pool.qualified.some((q) => sameId(q._id, r.staff._id)))
  if (eligible.length && free.length > unassigned) {
    eligible.sort((a, b) => mine(a.staff).length - mine(b.staff).length || a.staff.name.localeCompare(b.staff.name))
    return { ok: true, staff: eligible[0].staff, endTime: eligible[0].result.endTime }
  }
  // Kaaran: staff band/ghante ke bahar ho to wahi baat batao; baaki sab me "already booked"
  const failed = wanted?.result ?? results.find((r) => pool.qualified.some((q) => sameId(q._id, r.staff._id)))?.result
  if (staffId && failed && !failed.ok && failed.reason !== 'busy') return { ok: false, reason: failed.reason, message: failed.message }
  if (staffId && failed && !failed.ok) {
    const detail = failed.message.replace(/\s*Choose another time\.$/, '')
    return { ok: false, reason: 'busy', message: `This time slot is already booked. ${detail} Please select another time.` }
  }
  // "Anyone": agar koi bhi staff busy nahi, sab band/ghante ke bahar hain, to wahi sahi wajah batao
  const qualifiedResults = results.filter((r) => pool.qualified.some((q) => sameId(q._id, r.staff._id))).map((r) => r.result)
  if (!staffId && qualifiedResults.length && qualifiedResults.every((r) => !r.ok && r.reason !== 'busy')) return { ok: false, reason: qualifiedResults[0].reason, message: qualifiedResults[0].message }
  if (!pool.qualified.length) return { ok: false, reason: 'no_staff', message: 'No staff member does this service. Choose another service.' }
  return { ok: false, reason: 'busy', message: BOOKED_MESSAGE }
}

// Us din ke slots: koi bhi (ya chuna hua) staff free ho to slot available
async function staffSlots(salon, pool, { date, durationMin, mode, staffId, session = null }) {
  const [branch, bookings] = await Promise.all([
    Branch.findOne({ salonId: salon._id }).session(session).lean(),
    Booking.find({ salonId: salon._id, date, status: { $in: OPEN_STATUSES } }).select('startTime durationMin mode staffId').session(session).lean(),
  ])
  // Chhutti par baitha staff us din kisi slot ko free nahi karta
  const candidates = (staffId ? pool.all.filter((s) => sameId(s._id, staffId)) : pool.qualified).filter((s) => !onLeave(s, date))
  const unassignedBookings = bookings.filter((b) => !b.staffId)
  const times = new Map()
  for (const s of candidates) {
    const own = bookings.filter((b) => b.staffId && sameId(b.staffId, s._id))
    for (const slot of buildSlots({ date, durationMin, branch: hoursFor(branch, s), bookings: own, timeZone: salon.timezone, mode, capacity: 1 })) {
      const entry = times.get(slot.time) ?? { time: slot.time, free: 0 }
      if (slot.available) entry.free += 1
      times.set(slot.time, entry)
    }
  }
  return [...times.values()]
    .sort((a, b) => a.time.localeCompare(b.time))
    .map(({ time, free }) => {
      const start = toMin(time)
      const held = unassignedBookings.filter((b) => overlaps(b, start, start + durationMin, { mode, gap: 0 })).length
      return { time, available: free > held }
    })
}

const slotTaken = (result) => new ApiError(409, 'SLOT_UNAVAILABLE', result.message, { fieldErrors: { startTime: result.message } })

module.exports = { isSolo, rulesFor, travelChargeFor, lockCalendar, staffPool, pickStaff, staffSlots, slotTaken, BOOKED_MESSAGE }
