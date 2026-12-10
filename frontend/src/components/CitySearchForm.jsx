import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getLocations } from '../api/publicApi'
import Icon from './Icon'
import PlaceAutocomplete from './PlaceAutocomplete'

// Shehar chuno aur seedha salon list par jao. Shehar ki list Find Salons page jaisi hi hai (jin shehron me salon hain, kitne ke saath, aur poore India ka search).
// Khali ho to list khud location pooch leti hai.
//   to: salon list ka raasta (public: /for-customers/salons, customer dashboard: /customer/salons)
//   formClass / fieldClass / buttonClass: dikhawat ke liye (public page aur dashboard ki alag)
export default function CitySearchForm({ to, formClass = 'ch-search', fieldClass = 'ch-search__field', buttonClass = 'lp-btn lp-btn--gold lp-btn--lg', label = 'Your city', placeholder = 'Type your city' }) {
  const navigate = useNavigate()
  const [picked, setPicked] = useState('') // suggestion se chuna hua shehar
  const [typed, setTyped] = useState('') // box me jo abhi likha hai
  const locations = useQuery({ queryKey: ['public', 'locations'], queryFn: getLocations, staleTime: 5 * 60_000 })

  return (
    <form
      className={formClass}
      role="search"
      onSubmit={(event) => {
        event.preventDefault()
        const city = typed.trim() || picked.trim()
        navigate(city ? `${to}?${new URLSearchParams({ city })}` : to)
      }}
    >
      <div className={fieldClass}>
        <PlaceAutocomplete value={picked} salonCities={locations.data?.cities ?? []} onSelect={({ city }) => setPicked(city)} onInput={setTyped} label={label} placeholder={placeholder} />
      </div>
      <button type="submit" className={buttonClass}>
        <Icon name="search" size={18} /> Find a Salon
      </button>
    </form>
  )
}
