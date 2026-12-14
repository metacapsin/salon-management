// QA pass (Dec 2026) me mili galtiyon ke tests.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')
const { outbox } = require('../src/utils/mailer')
const { outbox: smsOutbox } = require('../src/utils/sms')

const api = (p) => `/api/v1${p}`
before(h.connect)
after(h.disconnect)

test('a customer account without a saved email cannot be opened by giving your own email', async () => {
  await h.models.Customer.create({ phone: '9810033001', name: 'Old Customer' })
  const attacker = h.request.agent(h.app)
  const asked = await attacker.post(api('/customer/auth/request-otp')).send({ phone: '9810033001', email: 'attacker@example.com' })
  assert.equal(asked.status, 200)
  assert.ok(!outbox.some((m) => m.to === 'attacker@example.com'), 'code must not go to the given email')
  assert.equal(asked.body.data.sentTo, undefined)
  assert.ok(smsOutbox.some((m) => m.to === '+919810033001'), 'code goes to the phone instead')
})

test('the same customer cannot book the same salon twice for the same date and time', async () => {
  const salon = await h.models.Salon.create({ name: 'Dup Salon', slug: 'dup-salon', publicBookingEnabled: true, ownerContact: { name: 'Owner', email: 'o@example.com' } })
  const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
  await h.models.Branch.create({ salonId: salon._id, weeklyHours: Object.fromEntries(days.map((d) => [d, [{ start: '09:00', end: '20:00' }]])) })
  const service = await h.models.Service.create({ salonId: salon._id, name: 'Haircut', category: 'Hair', price: 300, durationMin: 30, createdBy: salon._id })

  const agent = h.request.agent(h.app)
  const asked = await agent.post(api('/customer/auth/request-otp')).send({ phone: '9810033002' })
  const verified = await agent.post(api('/customer/auth/verify-otp')).send({ phone: '9810033002', otp: asked.body.data.devOtp, name: 'Twice Booker' })
  assert.equal(verified.status, 200)

  const date = new Date(Date.now() + 3 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const body = { date, startTime: '11:00', serviceIds: [String(service._id)] }
  const url = api(`/public/salons/${salon._id}/bookings`)
  // Double tap: dono request ek saath
  const results = await Promise.all([agent.post(url).send(body), agent.post(url).send(body)])
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409], JSON.stringify(results.map((r) => r.body)))
  assert.equal(await h.models.Booking.countDocuments({ salonId: salon._id }), 1)

  // Cancel karne ke baad wahi waqt dobara le sakte hain
  const id = (await h.models.Booking.findOne({ salonId: salon._id }))._id
  assert.equal((await agent.post(api(`/public/my-bookings/${id}/cancel`)).send()).status, 200)
  assert.equal((await agent.post(url).send(body)).status, 201)
})

test('odd city names like __proto__ or constructor give an empty list, not a server error', async () => {
  for (const city of ['__proto__', 'constructor', 'toString']) {
    const res = await h.request(h.app).get(api(`/public/salons?city=${city}`))
    assert.equal(res.status, 200, city)
  }
})
