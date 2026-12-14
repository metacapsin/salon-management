import { useAuth } from '../auth/AuthContext'
import { useCustomer } from './CustomerAuthContext'

// Customer ke account wale links (nav, My Bookings, Profile...) kab dikhne chahiye:
// server ne customer login confirm kiya ho AUR salon owner/staff (ya admin) login na ho.
// Dono me se koi bhi 'loading' ho to false, taaki menu ek pal ke liye flash na kare.
export default function useShowCustomerNav() {
  const staff = useAuth()
  const customer = useCustomer()
  return customer.status === 'authenticated' && staff.status === 'anonymous'
}
