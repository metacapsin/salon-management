import { useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useMutation } from '@tanstack/react-query'
import { createSalon } from '../api/salonApi'
import { friendlyError } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import Button from '../components/Button'
import { ChoiceChips } from '../components/Form'
import { Card, Screen } from '../components/Screen'
import TextField from '../components/TextField'
import { COLORS } from '../config/theme'
import { addressError, cleanPhoneInput, nameError, normalizePhone, phoneError, pincodeError, PHONE_INPUT_MAX_LENGTH } from '../utils/validators'

// Same values as the server (backend config/businessTypes.js) and the website.
const TYPES = { 'Salon / Beauty Parlour': 'salon', 'Home-Based Beauty Studio': 'home_studio', 'Freelance Makeup Artist': 'freelancer' }
const DEFAULT_LOCATION = { salon: '', home_studio: 'studio', freelancer: 'customer_home' }
const AUDIENCES = { Women: 'women', Men: 'men', Unisex: 'unisex' }
const SLUG_PATTERN = /^[a-z0-9-]{3,50}$/

// "Glamaura Demo!" -> "glamaura-demo" (same as the website)
const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50)
const cleanAddr = (v) => v.replace(/\s+/g, ' ').trim()

// The owner's first salon (the website's "Set up your salon", step 1). The booking address is made from the name until the owner edits it.
// Opening hours, photos and the rest are added afterwards. The server checks every rule again.
export default function CreateSalonScreen({ onCancel }) {
  const { user, reloadMemberships } = useAuth()
  const [typeLabel, setTypeLabel] = useState('Salon / Beauty Parlour')
  const word = TYPES[typeLabel] === 'freelancer' ? 'Business' : 'Salon'
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [slugEdited, setSlugEdited] = useState(false)
  const [ownerName, setOwnerName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState('')
  const [audience, setAudience] = useState('Unisex')
  const [line1, setLine1] = useState('')
  const [area, setArea] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [pincode, setPincode] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')

  const create = useMutation({
    mutationFn: async (body) => {
      const salon = await createSalon(body)
      await reloadMemberships(salon.id) // after this the app switches to the salon screens by itself
    },
    onError: (error) => {
      const fields = error?.fieldErrors ?? {}
      setErrors(fields)
      setFormError(Object.keys(fields).length ? 'Please check the highlighted fields.' : friendlyError(error))
    },
  })

  function changeName(value) {
    setName(value)
    if (!slugEdited) setSlug(slugify(value))
  }

  function submit() {
    setFormError('')
    const found = {}
    if (name.trim().length < 2) found.name = `${word} name must be at least 2 characters.`
    if (!SLUG_PATTERN.test(slug)) found.slug = 'Use 3 to 50 lowercase letters, digits or hyphens.'
    if (nameError(ownerName)) found.ownerName = nameError(ownerName)
    if (phoneError(phone, { required: false })) found.phone = phoneError(phone, { required: false })
    for (const [key, value, max] of [['address.line1', line1, 200], ['address.area', area, 100], ['address.city', city, 100], ['address.state', state, 100]]) {
      const problem = addressError(value, { required: false, max })
      if (problem) found[key] = problem
    }
    if (pincodeError(pincode)) found['address.pincode'] = pincodeError(pincode)
    setErrors(found)
    if (Object.keys(found).length) return
    const businessType = TYPES[typeLabel]
    create.mutate({
      name: name.trim(),
      slug,
      ownerName: ownerName.trim(),
      ...(phone.trim() ? { phone: normalizePhone(phone) } : {}),
      audience: AUDIENCES[audience],
      businessType,
      ...(DEFAULT_LOCATION[businessType] ? { serviceLocation: DEFAULT_LOCATION[businessType] } : {}),
      address: { line1: cleanAddr(line1), area: cleanAddr(area), city: cleanAddr(city), state: cleanAddr(state), pincode: pincode.trim() },
    })
  }

  return (
    <Screen>
      <Card>
        <Text style={styles.title}>Set up your {word.toLowerCase()}</Text>
        {formError ? <Text style={styles.banner}>{formError}</Text> : null}
        <ChoiceChips label="Business type" options={Object.keys(TYPES)} value={typeLabel} onChange={setTypeLabel} error={errors.businessType} />
        <TextField label={`${word} name`} value={name} onChangeText={changeName} error={errors.name} maxLength={100} />
        <TextField label="Booking address (web link name)" value={slug} onChangeText={(v) => { setSlugEdited(true); setSlug(v.toLowerCase()) }} error={errors.slug} autoCapitalize="none" autoCorrect={false} maxLength={50} />
        <TextField label="Owner name" value={ownerName} onChangeText={setOwnerName} error={errors.ownerName} maxLength={35} />
        <TextField label="Phone (optional)" value={phone} onChangeText={(v) => setPhone(cleanPhoneInput(v))} error={errors.phone} keyboardType="phone-pad" maxLength={PHONE_INPUT_MAX_LENGTH} />
        <ChoiceChips label="Who is it for" options={Object.keys(AUDIENCES)} value={audience} onChange={setAudience} error={errors.audience} />
        <TextField label="Address line" value={line1} onChangeText={setLine1} error={errors['address.line1']} maxLength={200} />
        <TextField label="Area" value={area} onChangeText={setArea} error={errors['address.area']} maxLength={100} />
        <TextField label="City" value={city} onChangeText={setCity} error={errors['address.city']} maxLength={100} />
        <TextField label="State" value={state} onChangeText={setState} error={errors['address.state']} maxLength={100} />
        <TextField label="Pincode" value={pincode} onChangeText={setPincode} error={errors['address.pincode']} keyboardType="number-pad" maxLength={10} />
        <View style={styles.gap} />
        <Button title={`Create ${word.toLowerCase()}`} onPress={submit} loading={create.isPending} />
        <Button title="Back" variant="secondary" onPress={onCancel} style={styles.back} />
      </Card>
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700', color: COLORS.espresso, marginBottom: 12 },
  banner: { color: COLORS.error, backgroundColor: '#fdecea', borderRadius: 10, padding: 12, marginBottom: 14, fontSize: 14 },
  gap: { height: 12 },
  back: { marginTop: 8 },
})
