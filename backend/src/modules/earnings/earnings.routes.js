// Freelance artist ki kamaai: completed bookings (rupaye) aur bills par asli mile paise (paise). Dono ko jodte nahi.
const express = require('express')
const ApiError = require('../../utils/apiError')
const { sendSuccess } = require('../../utils/response')
const { authenticate, requireSalon, can } = require('../../middleware/auth')
const { Booking, Invoice, Payment } = require('../../models')
const { todayIn, addDays, dayStart } = require('../packages/util')

const router = express.Router()
router.use(authenticate, requireSalon)

// Aaj, is hafte (Somvaar se) aur is mahine ki pehli-aakhri tareekh
function periods(today) {
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7
  const monday = addDays(today, -weekday)
  const first = `${today.slice(0, 7)}-01`
  const nextFirst = `${addDays(first, 32).slice(0, 7)}-01`
  return { today: [today, today], week: [monday, addDays(monday, 6)], month: [first, addDays(nextFirst, -1)] }
}

async function summarise(salon, [from, to]) {
  const salonId = salon._id
  const [bookings, payments] = await Promise.all([
    Booking.aggregate([
      { $match: { salonId, status: 'completed', date: { $gte: from, $lte: to } } },
      { $group: { _id: null, count: { $sum: 1 }, total: { $sum: '$total' } } },
    ]),
    Payment.aggregate([
      { $match: { salonId, createdAt: { $gte: dayStart(from, salon.timezone), $lt: dayStart(addDays(to, 1), salon.timezone) } } },
      { $group: { _id: { type: '$type', method: '$method' }, amount: { $sum: '$amount' } } },
    ]),
  ])
  const byMethod = { cash: 0, upi: 0, card: 0 }
  let refunded = 0
  for (const { _id, amount } of payments) {
    if (_id.type === 'refund') refunded += amount
    byMethod[_id.method] += _id.type === 'refund' ? -amount : amount
  }
  return {
    from,
    to,
    completedBookings: bookings[0]?.count ?? 0,
    bookingRevenue: bookings[0]?.total ?? 0, // rupaye
    received: byMethod.cash + byMethod.upi + byMethod.card, // paise, refund ghatane ke baad
    refunded,
    byMethod,
  }
}

router.get('/', can('earnings.read'), async (req, res) => {
  if (req.salon.businessType !== 'freelancer') throw new ApiError(403, 'NOT_AVAILABLE', 'Earnings are available for freelance artists.')
  const range = periods(todayIn(req.salon.timezone))
  const [today, week, month, pending] = await Promise.all([
    summarise(req.salon, range.today),
    summarise(req.salon, range.week),
    summarise(req.salon, range.month),
    Invoice.aggregate([
      { $match: { salonId: req.salon._id, status: 'final', paymentStatus: { $ne: 'paid' } } },
      { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: { $subtract: ['$total', { $subtract: ['$amountPaid', '$amountRefunded'] }] } } } },
    ]),
  ])
  sendSuccess(req, res, { today, week, month, pending: { count: pending[0]?.count ?? 0, amount: pending[0]?.amount ?? 0 } })
})

module.exports = router
