import { useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import Button from '../../components/Button'
import TextField from '../../components/TextField'
import { ErrorBanner } from '../../components/States'
import { friendlyError, registerOwner } from '../../api/client'
import { COLORS, RADIUS } from '../../config/theme'
import { emailError, nameError, newPasswordError, normalizeEmail } from '../../utils/validators'

// "Create owner account" (same as the website). The Super Admin reviews every request; only after approval can the owner sign in.
export default function OwnerRegisterForm({ onBack }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState('')
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  async function submit() {
    setFormError('')
    const found = {}
    if (nameError(name)) found.name = nameError(name)
    if (emailError(email)) found.email = emailError(email)
    if (newPasswordError(password)) found.password = newPasswordError(password)
    setErrors(found)
    if (Object.keys(found).length > 0) return
    setLoading(true)
    try {
      await registerOwner({ name: name.trim(), email: normalizeEmail(email), password })
      setSentTo(normalizeEmail(email))
    } catch (error) {
      setErrors(error?.fieldErrors ?? {})
      setFormError(friendlyError(error))
    } finally {
      setLoading(false)
    }
  }

  const back = (
    <Pressable onPress={onBack} accessibilityRole="button" style={styles.link}>
      <Text style={styles.linkText}>Back to sign in</Text>
    </Pressable>
  )

  if (sentTo) {
    return (
      <View>
        <View style={styles.notice}>
          <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
          <Text style={styles.noticeText}>
            Thank you! Our team will review your request. Once it is approved, we will email {sentTo}, and you can sign in with the email and password you just set.
          </Text>
        </View>
        {back}
      </View>
    )
  }

  return (
    <View>
      <Text style={styles.subtitle}>Set up your salon on Glamaura.</Text>
      <ErrorBanner message={formError} />
      <TextField label="Your name" icon="person-outline" value={name} onChangeText={setName} error={errors.name} maxLength={35} autoComplete="name" returnKeyType="next" onSubmitEditing={() => emailRef.current?.focus()} />
      <TextField ref={emailRef} label="Email" icon="mail-outline" value={email} onChangeText={setEmail} error={errors.email} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" autoCorrect={false} returnKeyType="next" onSubmitEditing={() => passwordRef.current?.focus()} />
      <TextField ref={passwordRef} label="Password" icon="lock-closed-outline" value={password} onChangeText={setPassword} error={errors.password} placeholder="12 to 20 characters" maxLength={20} secureTextEntry autoCapitalize="none" autoComplete="new-password" autoCorrect={false} returnKeyType="go" onSubmitEditing={submit} />
      <Button title="Create account" onPress={submit} loading={loading} />
      {back}
    </View>
  )
}

const styles = StyleSheet.create({
  subtitle: { marginBottom: 16, fontSize: 14, color: COLORS.muted },
  notice: { flexDirection: 'row', gap: 8, alignItems: 'flex-start', backgroundColor: COLORS.goldSoft, borderRadius: RADIUS.md, padding: 12, marginBottom: 8 },
  noticeText: { flex: 1, color: COLORS.ink, fontSize: 13 },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { color: COLORS.brown, fontSize: 14, fontWeight: '600' },
})
