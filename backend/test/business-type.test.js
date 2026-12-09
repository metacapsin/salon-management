const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`

before(h.connect)
after(h.disconnect)

const makeup = { name: 'Party Makeup', category: 'Makeup', price: 1500, durationMin: 60, atSalon: true, atHome: true }

async function setup(email, slug) {
  const o = await h.ownerWithSalon(email, slug)
  const auth = h.bearer(o.token, o.salonId)
  const patch = (body) => h.request(h.app).patch(api('/salons/current')).set(auth).send(body)
  const addService = (body) => h.request(h.app).post(api('/services')).set(auth).send(body)
  const current = () => h.request(h.app).get(api('/salons/current')).set(auth)
  return { ...o, auth, patch, addService, current }
}

test('a salon saved before these fields existed behaves as a salon', async () => {
  const s = await setup('bt1@x.com', 'bt-one')
  await h.models.Salon.collection.updateOne({ slug: 'bt-one' }, { $unset: { businessType: '', serviceLocation: '' } })
  const got = await s.current()
  assert.equal(got.body.data.salon.businessType, 'salon')
  assert.equal(got.body.data.salon.serviceLocation, null)
  await s.addService(makeup)
  const salon = await h.models.Salon.findById(s.salonId).lean()
  assert.equal(salon.serviceModes.salonVisit, true)
  assert.equal(salon.serviceModes.homeService, true)
})

test('type and location can be chosen at creation and are validated', async () => {
  await h.createVerifiedUser('bt2@x.com')
  const { token } = await h.loginAs('bt2@x.com')
  const create = (body) => h.request(h.app).post(api('/salons')).set(h.bearer(token)).send(body)
  assert.equal((await create({ name: 'Bad One', slug: 'bad-one', businessType: 'shop' })).status, 400)
  const ok = await create({ name: 'Glow Artist', slug: 'glow-artist', businessType: 'freelancer', serviceLocation: 'customer_home' })
  assert.equal(ok.status, 201, JSON.stringify(ok.body))
  const salon = await h.models.Salon.findById(ok.body.data.salon.id).lean()
  assert.equal(salon.businessType, 'freelancer')
  assert.equal(salon.serviceModes.salonVisit, false)
})

test('business type cannot be changed after creation, saving the same type is fine', async () => {
  const s = await setup('bt5@x.com', 'bt-five')
  await h.models.Salon.updateOne({ _id: s.salonId }, { businessType: 'freelancer' })
  const changed = await s.patch({ businessType: 'salon' })
  assert.equal(changed.status, 409)
  assert.equal(changed.body.error.code, 'BUSINESS_TYPE_LOCKED')
  assert.equal((await s.patch({ businessType: 'freelancer', about: 'Bridal artist' })).status, 200)
  assert.equal((await h.models.Salon.findById(s.salonId).lean()).businessType, 'freelancer')
})

test('service location limits what customers can book', async () => {
  const s = await setup('bt3@x.com', 'bt-three')
  const service = (await s.addService(makeup)).body.data.service
  await h.models.Branch.updateOne({ salonId: s.salonId }, { weeklyHours: Object.fromEntries(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].map((d) => [d, [{ start: '09:00', end: '18:00' }]])) })
  assert.equal((await s.patch({ serviceLocation: 'customer_home', publicBookingEnabled: true })).status, 200)

  const detail = await h.request(h.app).get(api(`/public/salons/${s.salonId}`))
  assert.equal(detail.body.data.salon.services[0].atSalon, false)
  assert.equal(detail.body.data.salon.services[0].atHome, true)
  assert.equal(detail.body.data.salon.serviceModes.salonVisit, false)

  const customer = await h.customerAgent('9810000077', 'Home Customer')
  const date = new Date(Date.now() + 2 * 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const book = (extra) => customer.post(api(`/public/salons/${s.salonId}/bookings`)).send({ date, startTime: '10:00', serviceIds: [service.id], ...extra })
  assert.equal((await book({ mode: 'salon' })).status, 400)
  const home = await book({ mode: 'home', address: '12 Rose Street, Jaipur' })
  assert.equal(home.status, 201, JSON.stringify(home.body))
})

test('publishing is blocked when no service fits the chosen location', async () => {
  const s = await setup('bt4@x.com', 'bt-four')
  await s.addService({ ...makeup, atHome: false })
  await s.patch({ serviceLocation: 'customer_home' })
  const got = await s.current()
  assert.ok(got.body.data.publishBlockers.includes('Make at least one service available at the customer home.'))
})
