const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const h = require('./helpers')
const { UPLOAD_ROOT } = require('../src/utils/uploads')
const { stripJpegMetadata } = require('../src/utils/photoPrivacy')

const api = (p) => `/api/v1${p}`
const salonIds = []
before(h.connect)
after(async () => {
  for (const id of salonIds) fs.rmSync(path.join(UPLOAD_ROOT, 'portfolio', String(id)), { recursive: true, force: true })
  await h.disconnect()
})

// SOI + EXIF (orientation 6 + chhupa "GPS-SECRET") + image data + EOI
const exifBody = Buffer.concat([Buffer.from('Exif\0\0MM\0*\0\0\0\x08\0\x01\x01\x12\0\x03\0\0\0\x01\0\x06\0\0\0\0\0\0', 'binary'), Buffer.from('GPS-SECRET')])
const app1 = Buffer.concat([Buffer.from([0xff, 0xe1, 0, exifBody.length + 2]), exifBody])
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), app1, Buffer.from([0xff, 0xda, 0, 2, 1, 2, 3, 0xff, 0xd9])])

async function setup(email, slug, businessType) {
  const o = await h.ownerWithSalon(email, slug)
  salonIds.push(o.salonId)
  const auth = h.bearer(o.token, o.salonId)
  const service = await h.models.Service.create({ salonId: o.salonId, name: 'Makeup', price: 900, durationMin: 60 })
  await h.models.Salon.updateOne({ _id: o.salonId }, { businessType, publicBookingEnabled: true, address: { line1: '12 Secret Lane', area: 'Vaishali Nagar', city: 'Jaipur', cityKey: 'jaipur', state: 'Rajasthan', pincode: '302021', location: { lat: 26.912345, lng: 75.787654 } } })
  return { ...o, auth, service }
}

test('upload removes location data from photos but keeps rotation', () => {
  const clean = stripJpegMetadata(jpeg)
  assert.ok(!clean.includes('GPS-SECRET'))
  assert.ok(clean.includes(Buffer.from([0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6])))
  assert.ok(clean.subarray(-9).equals(jpeg.subarray(-9)))
})

test('portfolio: owner adds, captions and removes; others cannot touch it', async () => {
  const a = await setup('pf1@x.com', 'pf-one', 'freelancer')
  const b = await setup('pf2@x.com', 'pf-two', 'freelancer')
  const added = await h.request(h.app).post(api('/salons/current/portfolio')).set(a.auth).set('Content-Type', 'image/jpeg').send(jpeg)
  assert.equal(added.status, 201, JSON.stringify(added.body))
  const { url } = added.body.data.portfolio[0]
  assert.ok(!fs.readFileSync(path.join(UPLOAD_ROOT, url.replace('/uploads/', ''))).includes('GPS-SECRET'))

  assert.equal((await h.request(h.app).delete(api('/salons/current/portfolio')).set(b.auth).send({ url })).status, 404)
  assert.equal((await h.request(h.app).patch(api('/salons/current/portfolio')).set(a.auth).send({ url, caption: 'Bridal look' })).status, 200)
  const pub = await h.request(h.app).get(api(`/public/salons/${a.salonId}`))
  assert.equal(pub.body.data.salon.portfolio[0].caption, 'Bridal look')
  const removed = await h.request(h.app).delete(api('/salons/current/portfolio')).set(a.auth).send({ url })
  assert.deepEqual(removed.body.data.portfolio, [])
})

test('home address stays private for solo professionals and appears only after confirmation', async () => {
  const s = await setup('pf3@x.com', 'pf-three', 'home_studio')
  const pub = (await h.request(h.app).get(api(`/public/salons/${s.salonId}`))).body.data.salon
  assert.equal(pub.address, 'Vaishali Nagar, Jaipur, Rajasthan')
  assert.equal(pub.location, null)

  const customer = await h.customerAgent('9810000041', 'Pf Customer')
  const mine = async () => (await customer.get(api('/public/my-bookings'))).body.data.bookings[0]
  const booking = await h.models.Booking.create({ salonId: s.salonId, customerId: (await h.models.Customer.findOne({ phone: '9810000041' }))._id, customerName: 'Pf Customer', customerPhone: '9810000041', date: '2099-01-01', startTime: '10:00', durationMin: 60, services: [{ serviceId: s.service._id, name: 'Makeup', price: 900, durationMin: 60 }], total: 900 })
  assert.equal((await mine()).studioAddress, '')
  await h.models.Booking.updateOne({ _id: booking._id }, { status: 'confirmed' })
  assert.match((await mine()).studioAddress, /12 Secret Lane/)
})

test('a normal salon still shows its full address and map', async () => {
  const s = await setup('pf4@x.com', 'pf-four', 'salon')
  const pub = (await h.request(h.app).get(api(`/public/salons/${s.salonId}`))).body.data.salon
  assert.match(pub.address, /12 Secret Lane/)
  assert.equal(pub.location.lat, 26.912345)
  // salon par portfolio data ho tab bhi customer ko nahi dikhta
  await h.models.Salon.updateOne({ _id: s.salonId }, { portfolio: [{ url: '/uploads/portfolio/x.jpg' }] })
  assert.deepEqual((await h.request(h.app).get(api(`/public/salons/${s.salonId}`))).body.data.salon.portfolio, [])
})
