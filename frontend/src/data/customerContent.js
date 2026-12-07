// Sirf customer page ka text aur photos. Yahan wahi likho jo app sach me karta hai.
const photo = (id) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=65&w=900&auto=format&fit=crop`

export const customerRows = [
  {
    id: 'near-you',
    eyebrow: 'Near you',
    title: 'Find salons near your location',
    text: 'Choose your city and area, or use "Near me" to see the salons closest to you first.',
    points: ['Search by city, town or area', '"Near me" shows the distance', 'Salon visit or home service'],
    image: photo('1562322140-8baeececf3df'),
    alt: 'A stylist working on a customer’s hair',
  },
  {
    id: 'explore-services',
    eyebrow: 'Services and prices',
    title: 'Explore services and know the price first',
    text: 'Haircuts, colour, facials, bridal makeup, nails, grooming and more. Open a salon to see what it offers.',
    points: ['Prices shown in ₹', 'Filter by service type and Women, Men or Unisex', 'See the salon’s offers'],
    image: photo('1570172619644-dfd03ed5d881'),
    alt: 'A customer enjoying a facial',
  },
  {
    id: 'compare',
    eyebrow: 'Ratings and reviews',
    title: 'Compare salons before you choose',
    text: 'Look at ratings, read reviews from customers who visited, and compare starting prices side by side.',
    points: ['Sort by rating, distance or price', 'Reviews come after completed visits', 'New salons are marked "New"'],
    image: '/images/bridal-makeup.jpg',
    alt: 'Bridal makeup being finished',
  },
  {
    id: 'book-online',
    eyebrow: 'Online booking',
    title: 'Pick the date and time that suit you',
    text: 'Select your services, choose a day and see which times are free. No phone calls and no guessing, so you can plan your day and avoid needless waiting.',
    points: ['Free time slots shown live', 'Home service where the salon offers it', 'No password: sign in with a code sent to your email'],
    image: photo('1522337360788-8b13dee7a37e'),
    alt: 'Freshly styled hair',
  },
  {
    id: 'manage',
    eyebrow: 'My Bookings',
    title: 'Keep your appointments in one place',
    text: 'See your upcoming and past visits. Plans changed? Cancel online up to 2 hours before the start time.',
    points: ['Booking status at a glance', 'Cancel online in time', 'Rate your visit after it is completed'],
    image: photo('1516975080664-ed2fc6a32937'),
    alt: 'Makeup brushes ready at a salon',
    link: { label: 'Open My Bookings', to: '/for-customers/bookings' },
  },
]

export const customerSteps = [
  { title: 'Find a salon', text: 'Search your city or area, or tap "Near me".' },
  { title: 'Choose services', text: 'Check prices and reviews, then pick what you want.' },
  { title: 'Select date and time', text: 'Choose from the free slots shown.' },
  { title: 'Sign in and confirm', text: 'Enter your mobile number, email and the code we email you.' },
]

export const customerFaqs = [
  { q: 'Do I need to install an app?', a: 'No. Glamora works in the browser on your phone or computer.' },
  { q: 'Do I need a password?', a: 'No. Enter your mobile number and email, then the one time code we email you.' },
  { q: 'Do I pay online while booking?', a: 'Glamora does not take online payment. You pay the salon.' },
  { q: 'Can I cancel a booking?', a: 'Yes, from My Bookings, up to 2 hours before it starts. After that, please call the salon.' },
  { q: 'Is my booking confirmed at once?', a: 'Check its status in My Bookings. The salon can confirm or decline a new request.' },
]
