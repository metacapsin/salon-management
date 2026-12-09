import { useAuth } from './AuthContext'

// Freelance Makeup Artist ka dashboard alag dikhta he. Salon aur home studio pehle jaise rehte hain.
export default function useIsFreelancer() {
  return useAuth().activeSalon?.businessType === 'freelancer'
}
