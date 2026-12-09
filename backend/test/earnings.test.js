const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

before(h.connect)
after(h.disconnect)

async function setup(email, slug, businessType) {
  const o = await h.ownerWithSalon(email, slug)
  await h.models.Salon.updateOne({ _id: o.salonId }, { businessType })
  const get = () => h.request(h.app).get('/api/v1/earnings').set(h.bearer(o.token, o.salonId))
  return { ...o, get }
}

const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
const booking = (salonId, status, total) =>
  h.models.Booking.create({ salonId, customerName: 'Test Customer', customerPhone: '9810000055', date: today, startTime: '10:00', durationMin: 60, services: [], total, status })
const payment = (salonId, type, method, amount) =>
  h.models.Payment.collection.insertOne({ salonId: new h.models.Payment.base.Types.ObjectId(String(salonId)), invoiceId: new h.models.Payment.base.Types.ObjectId(), type, method, amount, requestKey: `${type}-${method}-${amount}`, createdAt: new Date() })

test('earnings come only from this business: completed bookings and real payments', async () => {
  const a = await setup('er1@x.com', 'er-one', 'freelancer')
  const b = await setup('er2@x.com', 'er-two', 'freelancer')
  await booking(a.salonId, 'completed', 1500)
  await booking(a.salonId, 'confirmed', 900)
  await payment(a.salonId, 'payment', 'upi', 150000)
  await payment(a.salonId, 'refund', 'upi', 20000)
  await booking(b.salonId, 'completed', 700)

  const res = await a.get()
  assert.equal(res.status, 200, JSON.stringify(res.body))
  const t = res.body.data.today
  assert.equal(t.completedBookings, 1)
  assert.equal(t.bookingRevenue, 1500)
  assert.equal(t.received, 130000)
  assert.equal(t.refunded, 20000)
  assert.equal(t.byMethod.upi, 130000)
  assert.equal(res.body.data.month.bookingRevenue, 1500)

  const other = (await b.get()).body.data.today
  assert.equal(other.bookingRevenue, 700)
  assert.equal(other.received, 0)

  // dusre business ki id bhejne se bhi kuch nahi milta
  const sneaky = await h.request(h.app).get('/api/v1/earnings').set(h.bearer(b.token, a.salonId))
  assert.ok([403, 404].includes(sneaky.status))
})

test('earnings page is not available to a normal salon', async () => {
  const s = await setup('er3@x.com', 'er-three', 'salon')
  assert.equal((await s.get()).status, 403)
})
