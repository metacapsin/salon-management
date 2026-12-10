const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`

before(h.connect)
after(h.disconnect)

test('favourites: add, list, remove; each customer only sees their own; login needed; unpublished salon refused', async () => {
  const owner = await h.ownerWithSalon('fav-owner@example.com', 'fav-salon')
  await h.models.Salon.updateOne({ _id: owner.salonId }, { $set: { publicBookingEnabled: true } })
  const hidden = await h.ownerWithSalon('fav-hidden@example.com', 'fav-hidden') // public booking off

  const asha = await h.customerAgent('9810030001', 'Asha Verma')
  const bina = await h.customerAgent('9810030002', 'Bina Shah')
  const anon = h.request.agent(h.app)

  assert.equal((await anon.get(api('/public/favourites'))).status, 401)
  assert.equal((await anon.put(api(`/public/favourites/${owner.salonId}`))).status, 401)

  assert.equal((await asha.get(api('/public/favourites'))).body.data.salons.length, 0)
  assert.equal((await asha.put(api(`/public/favourites/${owner.salonId}`))).status, 200)
  assert.equal((await asha.put(api(`/public/favourites/${owner.salonId}`))).status, 200) // dobara dabane par duplicate nahi
  const list = await asha.get(api('/public/favourites'))
  assert.equal(list.body.data.salons.length, 1)
  assert.equal(String(list.body.data.salons[0].id), String(owner.salonId))

  // doosre customer ko kuch nahi dikhta
  assert.equal((await bina.get(api('/public/favourites'))).body.data.salons.length, 0)

  assert.equal((await asha.put(api(`/public/favourites/${hidden.salonId}`))).status, 404) // publish nahi
  assert.equal((await asha.put(api('/public/favourites/000000000000000000000000'))).status, 404)
  assert.equal((await asha.put(api('/public/favourites/not-an-id'))).status, 400)

  assert.equal((await asha.delete(api(`/public/favourites/${owner.salonId}`))).status, 200)
  assert.equal((await asha.get(api('/public/favourites'))).body.data.salons.length, 0)
})
