const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')
const { placeKey } = require('../src/utils/placeKey')

before(h.connect)
after(h.disconnect)

test('customers can filter by business type; old salons count as salons', async () => {
  for (const [slug, businessType] of [['et-old', null], ['et-salon', 'salon'], ['et-studio', 'home_studio'], ['et-free', 'freelancer']]) {
    const o = await h.ownerWithSalon(`${slug}@x.com`, slug)
    await h.models.Salon.collection.updateOne({ slug }, { $set: { publicBookingEnabled: true, 'address.city': 'Jaipur', 'address.cityKey': placeKey('Jaipur'), ...(businessType ? { businessType } : {}) }, ...(businessType ? {} : { $unset: { businessType: '' } }) })
    assert.ok(o.salonId)
  }
  const slugs = async (query) => (await h.request(h.app).get(`/api/v1/public/salons?city=Jaipur${query}`)).body.data.salons.map((s) => s.slug).sort()
  assert.equal((await slugs('')).length, 4)
  assert.deepEqual(await slugs('&type=salon'), ['et-old', 'et-salon'])
  assert.deepEqual(await slugs('&type=home_studio'), ['et-studio'])
  assert.deepEqual(await slugs('&type=freelancer'), ['et-free'])
})
