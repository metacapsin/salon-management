const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`
const date = new Date(Date.now() + 2 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const BOOKED = 'This time slot is already booked. Please select another time.'

before(h.connect)
after(h.disconnect)

// Salon with a haircut (30 min), a colour (60 min) and staff: Asha and Meera do both; Neha does only facials.
async function salon(email, slug, { staffNames = ['Asha', 'Meera'] } = {}) {
  const o = await h.ownerWithSalon(email, slug)
  const auth = h.bearer(o.token, o.salonId)
  const make = async (path, data) => (await h.request(h.app).post(api(path)).set(auth).send(data)).body.data
  const cut = (await make('/services', { name: 'Haircut', category: 'Hair', price: 300, durationMin: 30 })).service
  const colour = (await make('/services', { name: 'Hair colour', category: 'Hair', price: 900, durationMin: 60 })).service
  const facial = (await make('/services', { name: 'Facial', category: 'Skin', price: 500, durationMin: 30 })).service
  const staff = {}
  for (const name of staffNames) staff[name] = (await make('/staff', { name, serviceIds: [cut.id, colour.id] })).staff
  await h.models.Branch.updateOne({ salonId: o.salonId }, { weeklyHours: Object.fromEntries(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map((d) => [d, [{ start: '10:00', end: '18:00' }]])) })
  const saved = await h.request(h.app).patch(api('/salons/current')).set(auth).send({ publicBookingEnabled: true })
  assert.equal(saved.status, 200, JSON.stringify(saved.body))
  const customerBook = (agent, extra = {}) => agent.post(api(`/public/salons/${o.salonId}/bookings`)).send({ date, startTime: '11:00', serviceIds: [cut.id], ...extra })
  const salonBook = (extra = {}) => h.request(h.app).post(api('/bookings')).set(auth).send({ customerName: 'Walk In', customerPhone: '9810000099', serviceId: cut.id, date, startTime: '11:00', ...extra })
  const slots = async (agent, serviceIds, duration, staffId) =>
    Object.fromEntries((await agent.get(api(`/public/salons/${o.salonId}/slots?date=${date}&duration=${duration}&serviceIds=${serviceIds.join(',')}${staffId ? `&staffId=${staffId}` : ''}`))).body.data.slots.map((s) => [s.time, s.available]))
  const list = async () => (await h.request(h.app).get(api('/bookings')).set(auth)).body.data.bookings
  return { ...o, auth, cut, colour, facial, staff, customerBook, salonBook, slots, list }
}

test('customer booking gets a free staff member automatically; with all staff busy the time is refused with the standard message', async () => {
  const s = await salon('sa1@x.com', 'sa-one')
  const [c1, c2, c3] = [await h.customerAgent('9810000021', 'One Customer'), await h.customerAgent('9810000022', 'Two Customer'), await h.customerAgent('9810000023', 'Three Customer')]
  const first = await s.customerBook(c1)
  const second = await s.customerBook(c2)
  assert.equal(first.status, 201, JSON.stringify(first.body))
  assert.equal(second.status, 201, JSON.stringify(second.body))
  const third = await s.customerBook(c3)
  assert.equal(third.status, 409)
  assert.equal(third.body.error.code, 'SLOT_UNAVAILABLE')
  assert.equal(third.body.error.message, BOOKED)
  const rows = await s.list()
  assert.equal(rows.length, 2)
  assert.ok(rows.every((r) => r.staffName), 'every appointment has a staff member')
  assert.deepEqual(rows.map((r) => r.staffName).sort(), ['Asha', 'Meera'])
})

test('salon-side booking with "anyone" also gets a staff member; a chosen busy staff is refused but another is free', async () => {
  const s = await salon('sa2@x.com', 'sa-two')
  const anyone = await s.salonBook()
  assert.equal(anyone.status, 201, JSON.stringify(anyone.body))
  const taken = anyone.body.data.booking.staffName
  assert.ok(taken)
  const takenId = anyone.body.data.booking.staffId
  const clash = await s.salonBook({ staffId: takenId, customerName: 'Clash' })
  assert.equal(clash.status, 409)
  assert.match(clash.body.error.message, /^This time slot is already booked\./)
  assert.match(clash.body.error.message, /Please select another time\.$/)
  const other = Object.values(s.staff).find((x) => x.id !== takenId)
  const ok = await s.salonBook({ staffId: other.id, customerName: 'Fine' })
  assert.equal(ok.status, 201, JSON.stringify(ok.body))
  assert.equal(ok.body.data.booking.staffName, other.name)
})

test('only qualified staff are used, and a customer cannot pick a staff member who does not do the service', async () => {
  const s = await salon('sa3@x.com', 'sa-three')
  const neha = (await h.request(h.app).post(api('/staff')).set(s.auth).send({ name: 'Neha', serviceIds: [s.facial.id] })).body.data.staff
  const [c1, c2, c3] = [await h.customerAgent('9810000024', 'Four Customer'), await h.customerAgent('9810000025', 'Five Customer'), await h.customerAgent('9810000026', 'Six Customer')]
  assert.equal((await s.customerBook(c1)).status, 201)
  assert.equal((await s.customerBook(c2)).status, 201)
  // Neha is free but does not do haircuts, so the third haircut is refused
  assert.equal((await s.customerBook(c3)).status, 409)
  assert.ok((await s.list()).every((r) => r.staffName !== 'Neha'))
  const wrong = await s.customerBook(c3, { startTime: '14:00', staffId: neha.id })
  assert.equal(wrong.status, 400)
  const facial = await s.customerBook(c3, { startTime: '11:00', serviceIds: [s.facial.id] })
  assert.equal(facial.status, 201, JSON.stringify(facial.body))
})

test('service duration: a long service blocks overlapping times for that staff only; cancelling releases the time', async () => {
  const s = await salon('sa4@x.com', 'sa-four', { staffNames: ['Asha'] })
  const c = await h.customerAgent('9810000027', 'Seven Customer')
  const long = await s.customerBook(c, { serviceIds: [s.colour.id], startTime: '11:00' }) // 11:00 - 12:00
  assert.equal(long.status, 201, JSON.stringify(long.body))
  assert.equal((await s.salonBook({ startTime: '11:30' })).status, 409)
  assert.equal((await s.salonBook({ startTime: '10:45' })).status, 409) // 10:45 - 11:15 overlaps
  const free = await s.slots(c, [s.cut.id], 30)
  assert.equal(free['11:00'], false)
  assert.equal(free['11:30'], false)
  assert.equal(free['12:00'], true)
  const id = (await s.list())[0].id
  const cancel = await h.request(h.app).patch(api(`/bookings/${id}/status`)).set(s.auth).send({ status: 'cancelled' })
  assert.equal(cancel.status, 200)
  assert.equal((await s.slots(c, [s.cut.id], 30))['11:30'], true)
  assert.equal((await s.salonBook({ startTime: '11:30' })).status, 201)
})

test('pending and confirmed both block; staff working hours are respected', async () => {
  const s = await salon('sa5@x.com', 'sa-five', { staffNames: ['Asha'] })
  assert.equal((await s.salonBook()).status, 201) // pending
  const id = (await s.list())[0].id
  await h.request(h.app).patch(api(`/bookings/${id}/status`)).set(s.auth).send({ status: 'confirmed' })
  assert.equal((await s.salonBook({ customerName: 'Again' })).status, 409)
  // Asha works only 12:00-16:00 on that weekday
  const day = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(`${date}T00:00:00Z`).getUTCDay()]
  await h.models.Staff.updateOne({ _id: s.staff.Asha.id }, { $set: { [`weeklyHours.${day}`]: [{ start: '12:00', end: '16:00' }] } })
  const early = await s.salonBook({ startTime: '10:30', customerName: 'Early' })
  assert.equal(early.status, 409)
  assert.match(early.body.error.message, /outside working hours/)
  assert.equal((await s.salonBook({ startTime: '13:00', customerName: 'In hours' })).status, 201)
})

test('simultaneous customer and salon requests: never more bookings than free staff, each on a different staff member', async () => {
  const s = await salon('sa6@x.com', 'sa-six')
  const agents = await Promise.all(['9810000031', '9810000032', '9810000033', '9810000034'].map((p, i) => h.customerAgent(p, `Racer ${'ABCD'[i]}`)))
  const results = await Promise.all([...agents.map((a) => s.customerBook(a)), s.salonBook({ customerName: 'Racer Salon' })])
  assert.equal(results.filter((r) => r.status === 201).length, 2, results.map((r) => r.status).join(','))
  assert.ok(results.filter((r) => r.status !== 201).every((r) => r.status === 409), 'the rest are refused as unavailable')
  const rows = await h.models.Booking.find({ salonId: s.salonId, status: { $in: ['pending', 'confirmed'] } }).lean()
  assert.equal(rows.length, 2)
  assert.equal(new Set(rows.map((r) => String(r.staffId))).size, 2)
})

test('an old appointment with no staff still holds one staff member\'s time', async () => {
  const s = await salon('sa7@x.com', 'sa-seven', { staffNames: ['Asha'] })
  await h.models.Booking.create({ salonId: s.salonId, customerName: 'Old Booking', customerPhone: '9810000040', date, startTime: '11:00', durationMin: 30, services: [{ serviceId: s.cut.id, name: 'Haircut', price: 300, durationMin: 30 }], total: 300 })
  const refused = await s.salonBook()
  assert.equal(refused.status, 409)
  assert.equal(refused.body.error.message, BOOKED)
  assert.equal((await s.salonBook({ startTime: '12:00' })).status, 201)
})

test('staff leave: the person gets no bookings on those days, others still do, other days are unaffected', async () => {
  const s = await salon('sa9@x.com', 'sa-nine')
  const patch = (id, data) => h.request(h.app).patch(api(`/staff/${id}`)).set(s.auth).send(data)
  const saved = await patch(s.staff.Asha.id, { leaves: [{ from: date, to: date, reason: 'Wedding' }] })
  assert.equal(saved.status, 200, JSON.stringify(saved.body))
  assert.deepEqual(saved.body.data.staff.leaves, [{ from: date, to: date, reason: 'Wedding' }])

  // Anyone -> always Meera; asking for Asha by name is refused with the reason
  const first = await s.salonBook()
  assert.equal(first.status, 201, JSON.stringify(first.body))
  assert.equal(first.body.data.booking.staffName, 'Meera')
  const named = await s.salonBook({ staffId: s.staff.Asha.id, startTime: '14:00', customerName: 'Asked Asha' })
  assert.equal(named.status, 409)
  assert.match(named.body.error.message, /Asha is on leave/)

  // Meera is now busy at 11:00 and Asha is on leave, so nobody is free; 12:00 is fine for Meera
  const c = await h.customerAgent('9810000051', 'Leave Customer')
  assert.equal((await s.customerBook(c)).status, 409)
  const free = await s.slots(c, [s.cut.id], 30)
  assert.equal(free['11:00'], false)
  assert.equal(free['12:00'], true)
  assert.equal((await s.slots(c, [s.cut.id], 30, s.staff.Asha.id))['12:00'], undefined) // Asha has no times that day

  // After the leave dates she is back
  await patch(s.staff.Asha.id, { leaves: [{ from: '2020-01-01', to: '2020-01-05' }] })
  assert.equal((await s.customerBook(c)).status, 201)
})

test('staff leave: bad dates, backwards ranges and overlapping ranges are refused', async () => {
  const s = await salon('sa10@x.com', 'sa-ten', { staffNames: ['Asha'] })
  const patch = (leaves) => h.request(h.app).patch(api(`/staff/${s.staff.Asha.id}`)).set(s.auth).send({ leaves })
  assert.equal((await patch([{ from: '2030-02-31', to: '2030-03-01' }])).status, 400)
  assert.equal((await patch([{ from: '2030-03-05', to: '2030-03-01' }])).status, 400)
  assert.equal((await patch([{ from: '2030-03-01', to: '2030-03-05' }, { from: '2030-03-05', to: '2030-03-08' }])).status, 400)
  assert.equal((await patch([{ from: '2030-03-01', to: '2030-03-05' }, { from: '2030-03-06', to: '2030-03-08' }])).status, 200)
  const created = await h.request(h.app).post(api('/staff')).set(s.auth).send({ name: 'Kiran', leaves: [{ from: '2030-04-01', to: '2030-04-02', reason: 'Trip' }] })
  assert.equal(created.status, 201, JSON.stringify(created.body))
  assert.equal(created.body.data.staff.leaves.length, 1)
})

test('public slots show a time as free while any qualified staff is free, and as taken for a chosen busy staff', async () => {
  const s = await salon('sa8@x.com', 'sa-eight')
  const c = await h.customerAgent('9810000041', 'Eight Customer')
  const first = await s.customerBook(c)
  assert.equal(first.status, 201, JSON.stringify(first.body))
  assert.equal((await s.slots(c, [s.cut.id], 30))['11:00'], true) // the other staff is still free
  const busy = (await s.list())[0].staffId
  assert.equal((await s.slots(c, [s.cut.id], 30, busy))['11:00'], false)
  const c2 = await h.customerAgent('9810000042', 'Nine Customer')
  assert.equal((await s.customerBook(c2)).status, 201)
  assert.equal((await s.slots(c, [s.cut.id], 30))['11:00'], false)
})
