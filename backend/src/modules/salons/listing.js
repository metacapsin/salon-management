// Business ki "service kahan milti hai" choice aur customer ko dikhne wali listing ek jagah.
// serviceLocation null (purane salons) = pehle jaisa: sirf services ke atSalon/atHome se tay hota he.
const { Salon, Service } = require('../../models')

const offersStudio = (serviceLocation) => serviceLocation !== 'customer_home'
const offersHome = (serviceLocation) => serviceLocation !== 'studio'

// Ek service customer ke liye kahan book ho sakti he (service ki setting + business ki choice dono)
const placesOf = (service, serviceLocation) => ({
  atSalon: Boolean(service.atSalon) && offersStudio(serviceLocation),
  atHome: Boolean(service.atHome) && offersHome(serviceLocation),
})

// Customer ko dikhne wali salon-card ki baatein (From ₹..., At salon / Home service) services se bharti hain.
async function syncListing(salonId) {
  const [salon, active] = await Promise.all([
    Salon.findById(salonId).select('serviceLocation').lean(),
    Service.find({ salonId, active: true }).select('price atSalon atHome category').lean(),
  ])
  const location = salon?.serviceLocation
  const prices = active.map((s) => s.price)
  await Salon.updateOne(
    { _id: salonId },
    {
      $set: {
        startingPrice: prices.length ? Math.min(...prices) : null,
        'serviceModes.salonVisit': offersStudio(location) && (active.length === 0 || active.some((s) => s.atSalon)),
        'serviceModes.homeService': offersHome(location) && active.some((s) => s.atHome),
        tags: [...new Set(active.map((s) => s.category))].slice(0, 6),
      },
    },
  )
}

module.exports = { placesOf, syncListing }
