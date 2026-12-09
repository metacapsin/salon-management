// Sirf salon owner page ka text. Yahan wahi likho jo app sach me karta hai.
const photo = (id) => `https://images.unsplash.com/photo-${id}?fm=jpg&q=65&w=900&auto=format&fit=crop`

export const ownerProblems = [
  { problem: 'Bookings are scattered across calls, chats and a paper register.', solution: 'Online and walk-in bookings sit in one list.' },
  { problem: 'Two clients end up with the same stylist at the same time.', solution: 'Only free slots are offered, based on staff hours.' },
  { problem: 'Nobody remembers who visited last or how often.', solution: 'Each customer’s visits, last visit and total spent are kept.' },
  { problem: 'Day-end totals and pending payments are worked out by hand.', solution: 'Bills record cash, UPI or card and show what is still due.' },
  { problem: 'New customers nearby do not know your salon exists.', solution: 'Publish your salon so customers can find it and request a booking.' },
]

// Har module ka asli screenshot (public/images/product/) ya salon ki photo.
export const ownerModules = [
  { id: 'appointments', label: 'Appointments', shot: 'appointments' },
  { id: 'customers', label: 'Customers', image: photo('1521590832167-7bcbfaa6381f') },
  { id: 'services', label: 'Services and pricing', image: photo('1600948836101-f9ffda59d250') },
  { id: 'staff', label: 'Staff and availability', image: photo('1562322140-8baeececf3df') },
  { id: 'billing', label: 'Billing and payments', shot: 'billing' },
  { id: 'reports', label: 'Business reports', shot: 'dashboard' },
  { id: 'memberships', label: 'Packages and memberships', image: photo('1570172619644-dfd03ed5d881') },
  { id: 'settings', label: 'Online booking page', image: photo('1633681926022-84c23e8cb2d6') },
]

export const ownerSteps = [
  { title: 'Request your account', text: 'Register with your name, email and password.' },
  { title: 'Get approved', text: 'Our team reviews the request and emails you.' },
  { title: 'Set up your salon', text: 'Add opening hours, services and staff.' },
  { title: 'Publish and manage', text: 'Open your booking page and run your day from the dashboard.' },
]

export const ownerFaqs = [
  { q: 'Can I log in right after registering?', a: 'Not at once. Our team approves new salon requests first and then emails you.' },
  { q: 'Do I need to install software?', a: 'No. Glamaura opens in a browser on a computer or phone.' },
  { q: 'Can my staff use it?', a: 'Yes. Invite team members and give each a role that controls what they can do.' },
  { q: 'Does Glamaura collect payments for me?', a: 'No. You take payment as usual and record it as cash, UPI or card.' },
  { q: 'What reports do I get?', a: 'A business summary: collections, pending payments and returning customers.' },
]
