// Business ke type ke hisaab se booking ke niyam: ek saath kitni bookings, travel ka gap aur travel charge.
const { Salon } = require('../../models')
const { CAPACITY } = require('./slots')

const SOLO_TYPES = ['home_studio', 'freelancer']
const DEFAULT_TRAVEL_GAP_MIN = 30

const isSolo = (salon) => SOLO_TYPES.includes(salon.businessType)

// Akela professional: ek waqt me ek hi booking, aur home visit ke aage-peeche travel ka gap. Salon: pehle jaisa.
const rulesFor = (salon) => ({
  capacity: isSolo(salon) ? 1 : CAPACITY,
  gap: isSolo(salon) ? (salon.travel?.gapMin ?? DEFAULT_TRAVEL_GAP_MIN) : 0,
})

const travelChargeFor = (salon, mode) => (mode === 'home' ? (salon.travel?.charge ?? 0) : 0)

// Transaction ke andar sabse pehle: ek business ki do booking ek saath aayein to ek ruk kar dobara check karti he
const lockCalendar = (salonId, session) => Salon.updateOne({ _id: salonId }, { $inc: { bookingSeq: 1 } }, { session, timestamps: false })

module.exports = { isSolo, rulesFor, travelChargeFor, lockCalendar }
