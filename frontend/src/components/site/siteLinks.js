// Teeno hisson (home, customer, salon owner) ke raaste ek jagah.
export const CUSTOMER_HOME = '/for-customers'
export const SALONS = '/for-customers/salons'
export const OWNER_HOME = '/owners'

// Company ke contact details (glamorahq.com wale).
export const CONTACT = {
  email: 'inquiry@hashrain.io',
  phone: '+91 124 426 9056',
  phoneHref: 'tel:+911244269056',
  city: 'Bengaluru, India',
}

// Login kiye hue owner ka sahi dashboard (platform admin ka alag hota hai).
export const dashboardPath = (user) => (user?.platformRole === 'admin' ? '/admin' : '/dashboard')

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
    { label: 'My Bookings', to: '/for-customers/bookings' },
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
