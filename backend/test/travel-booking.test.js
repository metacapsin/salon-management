const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`
const date = new Date(Date.now() + 2 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const address = '12 Rose Street, Jaipur'

before(h.connect)
after(h.disconnect)

async function business(email, slug, patch) {
  const o = await h.ownerWithSalon(email, slug)
  const auth = h.bearer(o.token, o.salonId)
  const service = (await h.request(h.app).post(api('/services')).set(auth).send({ name: 'Party Makeup', category: 'Makeup', price: 1500, durationMin: 60, atSalon: true, atHome: true })).body.data.service
  await h.models.Branch.updateOne({ salonId: o.salonId }, { weeklyHours: Object.fromEntries(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map((d) => [d, [{ start: '09:00', end: '18:00' }]])) })
  // Business type API se badla nahi ja sakta (locked), isliye test setup me seedha DB me set karte hain.
  const { businessType, ...rest } = patch
  if (businessType) await h.models.Salon.updateOne({ _id: o.salonId }, { businessType })
  const saved = await h.request(h.app).patch(api('/salons/current')).set(auth).send({ publicBookingEnabled: true, ...rest })
  assert.equal(saved.status, 200, JSON.stringify(saved.body))
  const book = (agent, extra) => agent.post(api(`/public/salons/${o.salonId}/bookings`)).send({ date, startTime: '10:00', serviceIds: [service.id], ...extra })
  const salonBook = (extra) => h.request(h.app).post(api('/bookings')).set(auth).send({ customerName: 'Walk In', customerPhone: '9810000099', serviceId: service.id, date, startTime: '10:00', ...extra })
  const slots = async (agent, mode) => (await agent.get(api(`/public/salons/${o.salonId}/slots?date=${date}&duration=60&mode=${mode}`))).body.data.slots
  return { ...o, auth, book, salonBook, slots }
}

test('travel charge is added to home bookings only, and must match what the customer saw', async () => {
  const b = await business('tr1@x.com', 'tr-one', { businessType: 'freelancer', serviceLocation: 'both', travel: { charge: 200, gapMin: 30 } })
  const c = await h.customerAgent('9810000011', 'First Customer')
  const hidden = await b.book(c, { mode: 'home', address })
  assert.equal(hidden.status, 409)
  assert.equal(hidden.body.error.code, 'TRAVEL_CHARGE_CHANGED')
  assert.equal((await b.book(c, { mode: 'home', address, travelCharge: 50 })).status, 409)
  const ok = await b.book(c, { mode: 'home', address, pincode: '302021', travelCharge: 200 })
  assert.equal(ok.status, 201, JSON.stringify(ok.body))
  assert.equal(ok.body.data.booking.total, 1700)
  const studio = await b.book(c, { mode: 'salon', startTime: '14:00' })
  assert.equal(studio.body.data.booking.total, 1500)
})

test('a solo professional takes one booking at a time, with travel time around home visits', async () => {
  const b = await business('tr2@x.com', 'tr-two', { businessType: 'freelancer', serviceLocation: 'both', travel: { charge: 0, gapMin: 30 } })
  const c = await h.customerAgent('9810000012', 'Second Customer')
  assert.equal((await b.book(c, { mode: 'home', address })).status, 201)
  const free = Object.fromEntries((await b.slots(c, 'salon')).map((s) => [s.time, s.available]))
  assert.equal(free['09:00'], false)
  assert.equal(free['10:00'], false)
  assert.equal(free['11:00'], false) // travel back
  assert.equal(free['11:30'], true)
  assert.equal((await b.salonBook({ startTime: '11:15' })).status, 409)
  const home = await b.salonBook({ startTime: '12:00', mode: 'home', address })
  assert.equal(home.status, 201, JSON.stringify(home.body))
})

test('two customers asking for the same time at once: only one gets it', async () => {
  const b = await business('tr3@x.com', 'tr-three', { businessType: 'home_studio', serviceLocation: 'studio' })
  const [one, two] = [await h.customerAgent('9810000013', 'Third Customer'), await h.customerAgent('9810000014', 'Fourth Customer')]
  const results = await Promise.all([b.book(one, {}), b.book(two, {})])
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409])
})

test('a normal salon still takes three bookings at the same time with no gap', async () => {
  const b = await business('tr4@x.com', 'tr-four', {})
  for (let i = 0; i < 3; i += 1) assert.equal((await b.salonBook({})).status, 201)
  assert.equal((await b.salonBook({})).status, 409)
  assert.equal((await b.salonBook({ startTime: '11:00' })).status, 201)
})
