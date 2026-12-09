import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { LEGAL_PAGES } from '../../data/legalContent'

const SITE = 'https://glamorahq.com'
const DEFAULT = {
  title: 'Glamaura | Salon Booking & Management Software',
  description: 'Customers find a salon and book a time online. Salon owners manage bookings, staff, billing and memberships in one place.',
}

// Sirf in pages ko Google me dikhana he. Naya public page banayein to yahan aur public/sitemap.xml me jodein.
const PAGES = {
  '/': DEFAULT,
  '/for-customers': {
    title: 'Book a Salon Appointment Online | Glamaura',
    description: 'Discover salons near you, compare services and prices in ₹, and book your visit online.',
  },
  '/for-customers/salons': {
    title: 'Find Salons Near You | Glamaura',
    description: 'Search salons by city or area, see services, offers and reviews, and pick a time that suits you.',
  },
  '/owners': {
    title: 'Salon Management Software for Owners | Glamaura',
    description: 'Manage appointments, customers, staff, billing, packages and memberships for your salon or beauty parlour.',
  },
  ...Object.fromEntries(LEGAL_PAGES.map((page) => [page.path, { title: `${page.title} | Glamaura`, description: page.summary }])),
}

function setTag(selector, attribute, value) {
  document.head.querySelector(selector)?.setAttribute(attribute, value)
}

// Page badalte hi tab ka title aur meta tags badalta he. Baaki sab pages (login, dashboard) noindex.
export default function Seo() {
  const { pathname } = useLocation()
  useEffect(() => {
    const path = pathname.replace(/\/+$/, '') || '/'
    const page = PAGES[path]
    const { title, description } = page ?? DEFAULT
    const url = SITE + path
    document.title = title
    setTag('meta[name="description"]', 'content', description)
    setTag('meta[name="robots"]', 'content', page ? 'index, follow' : 'noindex')
    setTag('link[rel="canonical"]', 'href', url)
    setTag('meta[property="og:title"]', 'content', title)
    setTag('meta[property="og:description"]', 'content', description)
    setTag('meta[property="og:url"]', 'content', url)
  }, [pathname])
  return null
}
