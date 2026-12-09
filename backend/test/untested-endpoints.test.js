// Teen endpoints jinka koi test nahi tha:
//   GET    /me/memberships
//   POST   /notifications/:id/read
//   DELETE /users/invitations/:id
// Har ek ke liye: kaam karta he, galat role = 403, doosre salon ka id = 404, bina login = 401, kharab id = 400.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const mongoose = require('mongoose')
const h = require('./helpers')

const api = (path) => `/api/v1${path}`
const fakeId = () => String(new mongoose.Types.ObjectId())

before(h.connect)
after(h.disconnect)

// Owner ke salon me ek invitation se naya member (manager / receptionist).
async function addMember(owner, email, role) {
  const inv = await h.request(h.app).post(api('/users/invitations')).set(h.bearer(owner.token, owner.salonId)).send({ email, role })
  assert.equal(inv.status, 201, JSON.stringify(inv.body))
  const accept = await h.request(h.app).post(api('/auth/accept-invitation')).send({ token: h.tokenFromMail(email), name: `${role} user`, password: h.PASSWORD })
  assert.equal(accept.status, 201, JSON.stringify(accept.body))
  return h.loginAs(email)
}

// ---------- GET /me/memberships ----------

test('/me/memberships: lists only my active salons with my role; others never appear', async () => {
  const a = await h.ownerWithSalon('mm-a@x.com', 'mm-salon-a')
  const b = await h.ownerWithSalon('mm-b@x.com', 'mm-salon-b')
  const manager = await addMember(a, 'mm-mgr@x.com', 'manager')

  const mine = await h.request(h.app).get(api('/me/memberships')).set(h.bearer(a.token))
  assert.equal(mine.status, 200)
  assert.deepEqual(mine.body.data.memberships.map((m) => [String(m.salonId), m.role]), [[String(a.salonId), 'owner']])

  // manager sirf salon A me, role 'manager' ke saath; B ka kuch nahi dikhta
  const mgr = (await h.request(h.app).get(api('/me/memberships')).set(h.bearer(manager.token))).body.data.memberships
  assert.deepEqual(mgr.map((m) => [String(m.salonId), m.role]), [[String(a.salonId), 'manager']])
  assert.ok(!JSON.stringify(mgr).includes(String(b.salonId)))
  assert.deepEqual(Object.keys(mgr[0]).sort(), ['role', 'salonId', 'salonName', 'slug', 'salonStatus', 'businessType'].sort()) // andar ki cheezein leak nahi

  // ek hi user ke do salon -> dono dikhte hain
  const second = await h.createSalon(a.token, { name: 'Second Salon', slug: 'mm-salon-a2' })
  const both = (await h.request(h.app).get(api('/me/memberships')).set(h.bearer(a.token))).body.data.memberships
  assert.deepEqual(both.map((m) => String(m.salonId)).sort(), [String(a.salonId), String(second)].sort())

  // deactivate hone par list se gayab
  await h.models.Membership.updateOne({ salonId: a.salonId, userId: manager.user.id }, { active: false })
  assert.deepEqual((await h.request(h.app).get(api('/me/memberships')).set(h.bearer(manager.token))).body.data.memberships, [])
})

test('/me/memberships: user without any salon gets an empty list; no login = 401', async () => {
  await h.createVerifiedUser('mm-nosalon@x.com')
  const lone = await h.loginAs('mm-nosalon@x.com')
  const res = await h.request(h.app).get(api('/me/memberships')).set(h.bearer(lone.token))
  assert.equal(res.status, 200)
  assert.deepEqual(res.body.data.memberships, [])

  assert.equal((await h.request(h.app).get(api('/me/memberships'))).status, 401)
  assert.equal((await h.request(h.app).get(api('/me/memberships')).set('Authorization', 'Bearer not-a-token')).status, 401)
})

// ---------- POST /notifications/:id/read ----------

async function note(salonId, title) {
  return h.models.Notification.create({ salonId, type: 'booking_created', title, body: 'x' })
}

test('notification read: marks only that one as read and lowers the unread count', async () => {
  const owner = await h.ownerWithSalon('nr-a@x.com', 'nr-salon-a')
  const auth = h.bearer(owner.token, owner.salonId)
  const n1 = await note(owner.salonId, 'one')
  const n2 = await note(owner.salonId, 'two')

  const before = (await h.request(h.app).get(api('/notifications')).set(auth)).body.data
  assert.equal(before.unreadCount, 2)

  const res = await h.request(h.app).post(api(`/notifications/${n1._id}/read`)).set(auth)
  assert.equal(res.status, 200)
  assert.equal((await h.models.Notification.findById(n1._id)).readAt instanceof Date, true)
  assert.equal((await h.models.Notification.findById(n2._id)).readAt, null) // dusri chhui nahi

  const after = (await h.request(h.app).get(api('/notifications')).set(auth)).body.data
  assert.equal(after.unreadCount, 1)
  assert.equal(after.notifications.find((x) => x.title === 'one').unread, false)

  // dobara padha hua mark karna bhi bigadta nahi
  assert.equal((await h.request(h.app).post(api(`/notifications/${n1._id}/read`)).set(auth)).status, 200)
})

test('notification read: other salon gets 404 and nothing changes; bad id 400; unknown id 404', async () => {
  const a = await h.ownerWithSalon('nr-x@x.com', 'nr-salon-x')
  const b = await h.ownerWithSalon('nr-y@x.com', 'nr-salon-y')
  const nb = await note(b.salonId, 'secret of B')

  const cross = await h.request(h.app).post(api(`/notifications/${nb._id}/read`)).set(h.bearer(a.token, a.salonId))
  assert.equal(cross.status, 404)
  assert.equal((await h.models.Notification.findById(nb._id)).readAt, null) // B ki khabar chhui nahi gayi

  assert.equal((await h.request(h.app).post(api(`/notifications/${fakeId()}/read`)).set(h.bearer(a.token, a.salonId))).status, 404)
  assert.equal((await h.request(h.app).post(api('/notifications/not-an-id/read')).set(h.bearer(a.token, a.salonId))).status, 400)
})

test('notification read: manager allowed, receptionist 403, no login 401', async () => {
  const owner = await h.ownerWithSalon('nr-o@x.com', 'nr-salon-o')
  const manager = await addMember(owner, 'nr-mgr@x.com', 'manager')
  const recep = await addMember(owner, 'nr-rec@x.com', 'receptionist')
  const n = await note(owner.salonId, 'for team')

  assert.equal((await h.request(h.app).post(api(`/notifications/${n._id}/read`)).set(h.bearer(recep.token, owner.salonId))).status, 403)
  assert.equal((await h.models.Notification.findById(n._id)).readAt, null)
  assert.equal((await h.request(h.app).post(api(`/notifications/${n._id}/read`))).status, 401)
  assert.equal((await h.request(h.app).post(api(`/notifications/${n._id}/read`)).set(h.bearer(manager.token, owner.salonId))).status, 200)
})

// ---------- DELETE /users/invitations/:id ----------

async function invite(owner, email, role = 'manager') {
  const res = await h.request(h.app).post(api('/users/invitations')).set(h.bearer(owner.token, owner.salonId)).send({ email, role })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  const list = await h.request(h.app).get(api('/users/invitations')).set(h.bearer(owner.token, owner.salonId))
  const inv = list.body.data.invitations.find((i) => i.email === email)
  assert.ok(inv, 'invitation should be listed')
  return { id: inv.id, token: h.tokenFromMail(email) }
}

test('revoke invitation: owner cancels it; it leaves the list, the link stops working, audit is written', async () => {
  const owner = await h.ownerWithSalon('ri-a@x.com', 'ri-salon-a')
  const auth = h.bearer(owner.token, owner.salonId)
  const inv = await invite(owner, 'ri-guest@x.com')

  const del = await h.request(h.app).delete(api(`/users/invitations/${inv.id}`)).set(auth)
  assert.equal(del.status, 200)
  assert.equal(del.body.data.revoked, true)

  const list = (await h.request(h.app).get(api('/users/invitations')).set(auth)).body.data.invitations
  assert.equal(list.some((i) => i.id === inv.id), false)

  const accept = await h.request(h.app).post(api('/auth/accept-invitation')).send({ token: inv.token, name: 'Guest', password: h.PASSWORD })
  assert.ok(accept.status >= 400 && accept.status < 500, `accept after revoke must fail, got ${accept.status}`)
  assert.equal(await h.models.User.countDocuments({ normalizedEmail: 'ri-guest@x.com' }), 0) // koi account nahi bana

  assert.equal(await h.models.AuditEvent.countDocuments({ action: 'invitation.revoked', salonId: owner.salonId }), 1)

  // dobara hatane par 404 (ek hi baar chalta he)
  assert.equal((await h.request(h.app).delete(api(`/users/invitations/${inv.id}`)).set(auth)).status, 404)
})

test('revoke invitation: other salon owner gets 404 and the invitation stays valid', async () => {
  const a = await h.ownerWithSalon('ri-x@x.com', 'ri-salon-x')
  const b = await h.ownerWithSalon('ri-y@x.com', 'ri-salon-y')
  const inv = await invite(a, 'ri-keep@x.com')

  const cross = await h.request(h.app).delete(api(`/users/invitations/${inv.id}`)).set(h.bearer(b.token, b.salonId))
  assert.equal(cross.status, 404)
  const still = (await h.request(h.app).get(api('/users/invitations')).set(h.bearer(a.token, a.salonId))).body.data.invitations
  assert.equal(still.some((i) => i.id === inv.id), true)
  const accept = await h.request(h.app).post(api('/auth/accept-invitation')).send({ token: inv.token, name: 'Keep', password: h.PASSWORD })
  assert.equal(accept.status, 201) // link ab bhi chalta he
})

test('revoke invitation: only owner (manager/receptionist 403), no login 401, bad id 400, accepted/unknown id 404', async () => {
  const owner = await h.ownerWithSalon('ri-o@x.com', 'ri-salon-o')
  const manager = await addMember(owner, 'ri-mgr@x.com', 'manager')
  const recep = await addMember(owner, 'ri-rec@x.com', 'receptionist')
  const inv = await invite(owner, 'ri-pending@x.com', 'receptionist')
  const url = api(`/users/invitations/${inv.id}`)

  for (const who of [manager, recep]) {
    assert.equal((await h.request(h.app).delete(url).set(h.bearer(who.token, owner.salonId))).status, 403)
  }
  assert.equal((await h.request(h.app).delete(url)).status, 401)
  assert.equal((await h.models.VerificationToken.findById(inv.id)).usedAt, null) // abhi tak pending

  const ownerAuth = h.bearer(owner.token, owner.salonId)
  assert.equal((await h.request(h.app).delete(api('/users/invitations/not-an-id')).set(ownerAuth)).status, 400)
  assert.equal((await h.request(h.app).delete(api(`/users/invitations/${fakeId()}`)).set(ownerAuth)).status, 404)

  // jo invitation accept ho chuka (usedAt laga) use "revoke" nahi kiya ja sakta
  const accepted = await h.models.VerificationToken.findOne({ purpose: 'invitation', 'payload.email': 'ri-mgr@x.com' })
  assert.ok(accepted.usedAt)
  assert.equal((await h.request(h.app).delete(api(`/users/invitations/${accepted._id}`)).set(ownerAuth)).status, 404)
})
