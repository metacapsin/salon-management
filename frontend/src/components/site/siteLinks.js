// Teeno hisson (home, customer, salon owner) ke raaste ek jagah.
export const CUSTOMER_HOME = '/for-customers'
export const SALONS = '/for-customers/salons'
export const OWNER_HOME = '/owners'
export const MY_BOOKINGS = '/for-customers/bookings'

// Company ke contact details (glamorahq.com wale).
export const CONTACT = {
  email: 'inquiry@hashrain.io',
  phone: '+91 83025 08166',
  phoneHref: 'tel:+918302508166',
  instagram: '_glamoura.beauties',
  instagramHref: 'https://www.instagram.com/_glamoura.beauties/',
  city: 'Jaipur, India',
}

// Login kiye hue owner ka sahi dashboard (platform admin ka alag hota hai).
export const dashboardPath = (user) => (user?.platformRole === 'admin' ? '/admin' : '/dashboard')

// Hamburger sidebar ke links. Sirf wahi pages jo sach me maujood hain (Help & Support = complaints page).
export const SIDEBAR_LINKS = [
  { label: 'About', to: '/#about' },
  { label: 'Contact', to: '/#contact' },
  { label: 'Help & Support', to: '/complaints' },
  { label: 'Privacy Policy', to: '/privacy-policy' },
  { label: 'Terms & Conditions', to: '/terms-of-booking' },
]

export const MENU = {
  home: [
    { label: 'For Customer', to: CUSTOMER_HOME },
    { label: 'For Salon', to: OWNER_HOME },
    { label: 'About', to: '/#about' },
    { label: 'Contact', to: '/#contact' },
  ],
  customer: [
    { label: 'Home', to: CUSTOMER_HOME },
    { label: 'Find Salons', to: SALONS },
    { label: 'My Bookings', to: MY_BOOKINGS },
    { label: 'Profile', to: '/for-customers/profile' },
  ],
  owner: [
    { label: 'Overview', to: '/owners#for-owners' },
    { label: 'Features', to: '/owners#features' },
    { label: 'How it Works', to: '/owners#how-it-works' },
    { label: 'FAQ', to: '/owners#faq' },
    { label: 'Contact', to: '/owners#contact' },
  ],
}
