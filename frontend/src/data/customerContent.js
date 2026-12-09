// Sirf customer page ka text aur photos. Yahan wahi likho jo app sach me karta hai.
export const photo = (id, width = 900) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=65&w=${width}&auto=format&fit=crop`

export const customerHeroPhoto = photo('1522337360788-8b13dee7a37e', 1600)

// category = salon search ke ?category= ki value (features/explore/DiscoveryChips.jsx aur server wale hi)
export const customerServices = [
  { category: 'haircut', title: 'Haircut', text: 'Cuts, trims and styling', image: photo('1562322140-8baeececf3df') },
  { category: 'makeup', title: 'Bridal & makeup', text: 'Big day and party looks', image: '/images/bridal-makeup.jpg' },
  { category: 'skincare', title: 'Skin care', text: 'Facials and glow care', image: photo('1570172619644-dfd03ed5d881', 600) },
  { category: 'nails', title: 'Nails', text: 'Manicure and nail art', image: photo('1604654894610-df63bc536371', 600) },
  { category: 'coloring', title: 'Hair colour', text: 'Global colour, highlights and balayage', image: photo('1519699047748-de8e457a634e') },
  { category: 'grooming', title: 'Grooming', text: 'Haircut and beard for men', image: photo('1503951914875-452162b0f3f1') },
]

export const customerSteps = [
  { title: 'Find a salon', text: 'Search your city or area, or tap "Near me".' },
  { title: 'Choose services', text: 'Check prices and reviews, then pick what you want.' },
  { title: 'Pick date and time', text: 'Choose from the free slots shown.' },
  { title: 'Sign in and confirm', text: 'Enter your mobile number, email and the code we email you.' },
]

export const customerBenefits = [
  { title: 'No app to install', text: 'Works in the browser on your phone or computer.' },
  { title: 'No password to remember', text: 'Sign in with a one time code sent to your email.' },
  { title: 'Pay at the salon', text: 'Booking does not ask for any online payment.' },
  { title: 'Home service too', text: 'Where a salon offers it, you can book a visit at home.' },
]

export const customerFaqs = [
  { q: 'Do I need to install an app?', a: 'No. Glamaura works in the browser on your phone or computer.' },
  { q: 'Do I need a password?', a: 'No. Enter your mobile number and email, then the one time code we email you.' },
  { q: 'Do I pay online while booking?', a: 'Glamaura does not take online payment. You pay the salon.' },
  { q: 'Can I cancel a booking?', a: 'Yes, from My Bookings, up to 2 hours before it starts. After that, please call the salon.' },
  { q: 'Is my booking confirmed at once?', a: 'Check its status in My Bookings. The salon can confirm or decline a new request.' },
]
