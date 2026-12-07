// Business ka type aur service kahan milti he. Values backend ke config/businessTypes.js jaisi hi hain.
export const BUSINESS_TYPES = [
  { value: 'salon', label: 'Salon / Beauty Parlour' },
  { value: 'home_studio', label: 'Home-Based Beauty Studio' },
  { value: 'freelancer', label: 'Freelance Makeup Artist' },
]

export const SERVICE_LOCATIONS = [
  { value: 'studio', label: 'At My Studio' },
  { value: 'customer_home', label: 'At Customer Home' },
  { value: 'both', label: 'Both' },
]

// Naya business banate waqt type ke hisaab se pehle se chuni hui jagah ('' = services ke hisaab se)
export const DEFAULT_LOCATION = { salon: '', home_studio: 'studio', freelancer: 'customer_home' }
