// Mobile number rule on the paths the main validation tests do not reach:
// creating a salon, and the phone filters on list / lookup endpoints.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`
const request = h.request
const MOBILE_MESSAGE = 'Please enter a valid 10-digit Indian mobile number.'
const BAD = ['12345', '981001234', '98100123456', '5810012345', '+91 98765', 'abcdefghij']

before(h.connect)
after(h.disconnect)

function assertRejected(res, field) {
  assert.equal(res.status, 400, `expected 400 but got ${res.status}: ${JSON.stringify(res.body)}`)
  assert.equal(res.body.error.fieldErrors?.[field], MOBILE_MESSAGE, JSON.stringify(res.body.error))
}

test('creating a salon refuses a bad owner phone, and accepts a good one in any allowed spelling', async () => {
  const o = await h.ownerWithSalon('phone-create@x.com', 'phone-create')
  const auth = h.bearer(o.token)
  const base = { name: 'Phone Test Studio', slug: 'phone-test-studio', ownerName: 'Asha Verma', timezone: 'Asia/Kolkata', address: { city: 'Delhi' } }
  const send = (body) => request(h.app).post(api('/salons')).set(auth).send(body)
  for (const phone of BAD) assertRejected(await send({ ...base, phone }), 'phone')
  const ok = await send({ ...base, phone: '+91 9810012345' })
  assert.equal(ok.status, 201, JSON.stringify(ok.body))
  assert.equal((await h.models.Salon.findOne({ slug: 'phone-test-studio' }).lean()).ownerContact.phone, '9810012345')
})

test('phone filters on invoices, packages and memberships refuse a bad number', async () => {
  const o = await h.ownerWithSalon('phone-filter@x.com', 'phone-filter')
  const get = (path) => request(h.app).get(api(path)).set(h.bearer(o.token, o.salonId))
  for (const phone of BAD) {
    assertRejected(await get(`/invoices/billable-appointments?customerPhone=${encodeURIComponent(phone)}`), 'customerPhone')
    assertRejected(await get(`/invoices?customerPhone=${encodeURIComponent(phone)}`), 'customerPhone')
    assertRejected(await get(`/customer-packages?phone=${encodeURIComponent(phone)}`), 'phone')
    assertRejected(await get(`/customer-memberships?phone=${encodeURIComponent(phone)}`), 'phone')
  }
  for (const path of ['/invoices?customerPhone=9810012345', '/customer-packages?phone=9810012345', '/customer-memberships?phone=9810012345']) {
    assert.equal((await get(path)).status, 200, path)
  }
})
