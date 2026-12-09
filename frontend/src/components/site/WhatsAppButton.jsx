// Salon owner page par "WhatsApp par baat karein" button.
// Number frontend/.env.local me VITE_WHATSAPP_NUMBER se aata hai (country code ke saath). Number na ho to button nahi dikhta.
const NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, '')
const MESSAGE = 'Hello, I want to know more about Glamaura for my salon.'

export default function WhatsAppButton() {
  if (NUMBER.length < 11) return null
  return (
    <a className="au-whatsapp" href={`https://wa.me/${NUMBER}?text=${encodeURIComponent(MESSAGE)}`} target="_blank" rel="noopener noreferrer">
      Chat on WhatsApp
    </a>
  )
}
