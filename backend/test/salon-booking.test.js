const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`
const request = h.request

before(h.connect)
after(h.disconnect)

function dayFromNow(n) {
  const d = new Date(Date.now() + n * 86400000 + 5.5 * 3600000)
  return d.toISOString().slice(0, 10)
}
const weeklyHours = Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, [{ start: '10:00', end: '20:00' }]]))

async function setup(email, slug) {
  const o = await h.ownerWithSalon(email, slug)
  const auth = h.bearer(o.token, o.salonId)
  await h.models.Branch.updateOne({ salonId: o.salonId }, { $set: { weeklyHours } })
  const cut = (await request(h.app).post(api('/services')).set(auth).send({ name: 'Haircut', category: 'Hair', price: 300, durationMin: 30 })).body.data.service
  const asha = (await request(h.app).post(api('/staff')).set(auth).send({ name: 'Asha', serviceIds: [cut.id] })).body.data.staff
  return { ...o, auth, cut, asha }
}
const body = (o, extra = {}) => ({ customerName: 'Priya Sharma', customerPhone: '9810000001', serviceId: o.cut.id, staffId: o.asha.id, date: dayFromNow(2), startTime: '11:00', note: 'No perfume', ...extra })
const post = (o, b) => request(h.app).post(api('/bookings')).set(o.auth).send(b)

test('salon staff books an appointment: saved as pending with staff and shows in the list', async () => {
  const o = await setup('sb1@x.com', 'sb-one')
  const res = await post(o, body(o))
  assert.equal(res.status, 201, JSON.stringify(res.body))
  assert.equal(res.body.data.booking.status, 'pending')
  assert.equal(res.body.data.booking.staffName, 'Asha')
  assert.equal(res.body.data.booking.total, 300)
  const list = await request(h.app).get(api('/bookings')).set(o.auth)
  assert.equal(list.body.data.bookings.length, 1)
  assert.equal(list.body.data.bookings[0].customerName, 'Priya Sharma')
})

test('same staff cannot be double booked, even for an overlapping time; another staff / time is fine', async () => {
  const o = await setup('sb2@x.com', 'sb-two')
  assert.equal((await post(o, body(o))).status, 201)
  const clash = await post(o, body(o, { customerName: 'Other Person' }))
  assert.equal(clash.status, 409)
  assert.equal(clash.body.error.code, 'SLOT_UNAVAILABLE')
  assert.equal((await post(o, body(o, { startTime: '11:30' }))).status, 201)

  const slots = await request(h.app).get(api(`/bookings/slots?date=${dayFromNow(2)}&serviceId=${o.cut.id}&staffId=${o.asha.id}`)).set(o.auth)
  assert.equal(slots.body.data.slots.find((s) => s.time === '11:00').available, false)
  assert.equal(slots.body.data.slots.find((s) => s.time === '12:00').available, true)
})

test('two simultaneous requests for the same staff and time: only one is saved', async () => {
  const o = await setup('sb3@x.com', 'sb-three')
  const results = await Promise.all([post(o, body(o)), post(o, body(o, { customerName: 'Second One' }))])
  const statuses = results.map((r) => r.status).sort()
  assert.equal(statuses[0], 201)
  assert.notEqual(statuses[1], 201)
  assert.equal(await h.models.Booking.countDocuments({ salonId: o.salonId }), 1)
})

test('validation: missing name, bad phone, past date, bad slot, unknown service', async () => {
  const o = await setup('sb4@x.com', 'sb-four')
  assert.equal((await post(o, body(o, { customerName: '' }))).status, 400)
  assert.equal((await post(o, body(o, { customerPhone: '123' }))).status, 400)
  assert.equal((await post(o, body(o, { date: dayFromNow(-1) }))).status, 400)
  assert.equal((await post(o, body(o, { startTime: '03:00' }))).status, 409)
  assert.equal((await post(o, body(o, { serviceId: '64b000000000000000000001' }))).status, 400)
  assert.equal((await post(o, { ...body(o), salonId: '64b000000000000000000001' })).status, 400) // body se salon nahi chalega
})

test('AT-02: another salon cannot use this salon staff/service and cannot see its bookings', async () => {
  const a = await setup('sb5a@x.com', 'sb-five-a')
  const b = await setup('sb5b@x.com', 'sb-five-b')
  assert.equal((await post(b, body(b, { serviceId: a.cut.id }))).status, 400)
  assert.equal((await post(b, body(b, { staffId: a.asha.id }))).status, 400)
  assert.equal((await post(a, body(a))).status, 201)
  const list = await request(h.app).get(api('/bookings')).set(b.auth)
  assert.equal(list.body.data.bookings.length, 0)
  // b apna token + a ki salon id: 404
  const sneaky = await request(h.app).post(api('/bookings')).set(h.bearer(b.token, a.salonId)).send(body(a))
  assert.equal(sneaky.status, 404)
})

// ---------- custom time (10:05 jaisa) aur overlap ----------
test('custom time like 10:05 is allowed; end time comes from service duration and overlap uses start AND end', async () => {
  const o = await setup('sb6@x.com', 'sb-six')
  const color = (await request(h.app).post(api('/services')).set(o.auth).send({ name: 'Hair Coloring', category: 'Hair', price: 2000, durationMin: 60 })).body.data.service
  await request(h.app).patch(api(`/staff/${o.asha.id}`)).set(o.auth).send({ serviceIds: [o.cut.id, color.id] })
  const date = dayFromNow(2)
  const ok = await post(o, body(o, { serviceId: color.id, startTime: '10:05' })) // 10:05 -> 11:05
  assert.equal(ok.status, 201, JSON.stringify(ok.body))
  assert.equal(ok.body.data.booking.startTime, '10:05')
  assert.equal(ok.body.data.booking.durationMin, 60)

  // check endpoint end time batata hai
  const chk = await request(h.app).get(api(`/bookings/check?date=${date}&serviceId=${color.id}&staffId=${o.asha.id}&startTime=11:05`)).set(o.auth)
  assert.equal(chk.body.data.available, true)
  assert.equal(chk.body.data.endTime, '12:05')

  // 10:30 (30 min haircut) beech me aata hai -> busy; 10:40 bhi; message me busy range
  const mid = await post(o, body(o, { startTime: '10:30' }))
  assert.equal(mid.status, 409)
  assert.equal(mid.body.error.code, 'SLOT_UNAVAILABLE')
  assert.match(mid.body.error.message, /busy from 10:05 to 11:05/)
  // 09:50 start -> pehle 10:00 se kam hai (salon 10:00 se khulta he)
  assert.equal((await post(o, body(o, { startTime: '09:50' }))).status, 409)
  // haircut 10:00 start 10:30 pe khatam, 10:05 se overlap -> busy
  assert.equal((await post(o, body(o, { startTime: '10:00' }))).status, 409)
  // end exactly 11:05 pe start hona allowed (back to back)
  assert.equal((await post(o, body(o, { startTime: '11:05' }))).status, 201)
  // raat ko salon band hone ke baad khatam hone wali booking
  assert.equal((await post(o, body(o, { startTime: '19:45' }))).status, 409)
  assert.equal((await post(o, body(o, { startTime: '19:30' }))).status, 201)
})

test('cancelled appointment does not block its time; another staff at same time is fine', async () => {
  const o = await setup('sb7@x.com', 'sb-seven')
  const first = await post(o, body(o, { startTime: '10:05' }))
  assert.equal(first.status, 201)
  assert.equal((await post(o, body(o, { startTime: '10:15' }))).status, 409)
  await request(h.app).patch(api(`/bookings/${first.body.data.booking.id}/status`)).set(o.auth).send({ status: 'cancelled' })
  assert.equal((await post(o, body(o, { startTime: '10:15' }))).status, 201)
  const ravi = (await request(h.app).post(api('/staff')).set(o.auth).send({ name: 'Ravi', serviceIds: [o.cut.id] })).body.data.staff
  assert.equal((await post(o, body(o, { staffId: ravi.id, startTime: '10:15' }))).status, 201)
})

test('30-minute slots are still listed and a bad time format is rejected', async () => {
  const o = await setup('sb8@x.com', 'sb-eight')
  const slots = await request(h.app).get(api(`/bookings/slots?date=${dayFromNow(2)}&serviceId=${o.cut.id}&staffId=${o.asha.id}`)).set(o.auth)
  const times = slots.body.data.slots.map((s) => s.time)
  assert.deepEqual(times.slice(0, 4), ['10:00', '10:30', '11:00', '11:30'])
  assert.equal((await post(o, body(o, { startTime: '10:7' }))).status, 400)
  assert.equal((await post(o, body(o, { startTime: '25:00' }))).status, 400)
})

test('concurrent custom-time requests overlapping for the same staff: only one is saved', async () => {
  const o = await setup('sb9@x.com', 'sb-nine')
  const results = await Promise.all([post(o, body(o, { startTime: '10:05' })), post(o, body(o, { startTime: '10:20', customerName: 'Second One' })), post(o, body(o, { startTime: '10:10', customerName: 'Third One' }))])
  assert.equal(results.filter((r) => r.status === 201).length, 1)
  assert.equal(await h.models.Booking.countDocuments({ salonId: o.salonId }), 1)
})
