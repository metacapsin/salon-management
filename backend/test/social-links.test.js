const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`
before(h.connect)
after(h.disconnect)

test('salon social links: validate, save, remove, and stay per salon', async () => {
  const a = await h.ownerWithSalon('soc1@x.com', 'soc-one')
  const b = await h.ownerWithSalon('soc2@x.com', 'soc-two')
  await h.models.Salon.updateMany({ _id: { $in: [a.salonId, b.salonId] } }, { $set: { publicBookingEnabled: true } })
  const patch = (o, body) => h.request(h.app).patch(api('/salons/current')).set(h.bearer(o.token, o.salonId)).send(body)

  // bad links are refused
  assert.equal((await patch(a, { socialLinks: { instagram: 'https://facebook.com/x' } })).status, 400)
  assert.equal((await patch(a, { socialLinks: { facebook: 'javascript:alert(1)' } })).status, 400)
  assert.equal((await patch(a, { socialLinks: { facebook: 'https://facebook.com.evil.com/x' } })).status, 400)
  assert.equal((await patch(a, { socialLinks: { instagram: 'https://instagram.com/' } })).status, 400)

  assert.equal((await patch(a, { socialLinks: { youtube: 'https://instagram.com/x' } })).status, 400)

  // good links are saved (a missing https:// is added)
  const ok = await patch(a, { socialLinks: { instagram: 'instagram.com/glam_a', facebook: 'https://www.facebook.com/glama' } })
  assert.equal(ok.status, 200, JSON.stringify(ok.body))
  assert.deepEqual(ok.body.data.salon.socialLinks, { instagram: 'https://instagram.com/glam_a', facebook: 'https://www.facebook.com/glama', youtube: '' })

  // customer sees salon A's own links; salon B has none
  const get = async (o) => (await h.request(h.app).get(api(`/public/salons/${o.salonId}`))).body
  const pa = await get(a)
  const pb = await get(b)
  assert.equal(pa.data.salon.owner.instagram, 'https://instagram.com/glam_a')
  assert.equal(pb.data.salon.owner.instagram, '')
  assert.equal(pb.data.salon.owner.facebook, '')

  // removing one link keeps the other
  const rm = await patch(a, { socialLinks: { instagram: '' } })
  assert.equal(rm.body.data.salon.socialLinks.instagram, '')
  assert.equal(rm.body.data.salon.socialLinks.facebook, 'https://www.facebook.com/glama')
})

test('social links: username only is turned into a full link (incl. YouTube)', async () => {
  const a = await h.ownerWithSalon('soc3@x.com', 'soc-three')
  const res = await h.request(h.app).patch(api('/salons/current')).set(h.bearer(a.token, a.salonId)).send({ socialLinks: { instagram: '@aa__rtisen', facebook: 'my.salon', youtube: 'glamorachannel' } })
  assert.equal(res.status, 200, JSON.stringify(res.body))
  assert.deepEqual(res.body.data.salon.socialLinks, { instagram: 'https://instagram.com/aa__rtisen', facebook: 'https://facebook.com/my.salon', youtube: 'https://youtube.com/@glamorachannel' })
  const yt = await h.request(h.app).patch(api('/salons/current')).set(h.bearer(a.token, a.salonId)).send({ socialLinks: { youtube: 'https://www.youtube.com/@glamora' } })
  assert.equal(yt.body.data.salon.socialLinks.youtube, 'https://www.youtube.com/@glamora')
})
