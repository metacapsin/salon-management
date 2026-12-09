import { useState } from 'react'
import { StyleSheet, Text } from 'react-native'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { inviteMember } from '../../api/salonApi'
import { friendlyError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { ROLE_LABELS } from '../../auth/permissions'
import Button from '../../components/Button'
import { ChoiceChips } from '../../components/Form'
import { Card, Screen } from '../../components/Screen'
import TextField from '../../components/TextField'
import { COLORS } from '../../config/theme'
import { emailError, normalizeEmail } from '../../utils/validators'

const ROLES = ['manager', 'receptionist']

// Invite someone by email (same as the website). Owner only; the server checks the role and the email again.
export default function TeamInviteScreen({ navigation }) {
  const { activeSalonId } = useAuth()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [roleLabel, setRoleLabel] = useState(ROLE_LABELS.receptionist)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')

  const send = useMutation({
    mutationFn: inviteMember,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', activeSalonId] })
      navigation.goBack()
    },
    onError: (error) => {
      setErrors(error?.fieldErrors ?? {})
      setFormError(friendlyError(error))
    },
  })

  function submit() {
    setFormError('')
    const found = {}
    const problem = emailError(email)
    if (problem) found.email = problem
    setErrors(found)
    if (Object.keys(found).length) return
    send.mutate({ email: normalizeEmail(email), role: ROLES.find((r) => ROLE_LABELS[r] === roleLabel) })
  }

  return (
    <Screen>
      <Card>
        {formError ? <Text style={styles.banner}>{formError}</Text> : null}
        <TextField label="Email" value={email} onChangeText={setEmail} error={errors.email} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
        <ChoiceChips label="Role" options={ROLES.map((r) => ROLE_LABELS[r])} value={roleLabel} onChange={setRoleLabel} error={errors.role} />
        <Text style={styles.hint}>They get an email with a link that works once and expires in 48 hours.</Text>
        <Button title="Send invitation" onPress={submit} loading={send.isPending} />
      </Card>
    </Screen>
  )
}

const styles = StyleSheet.create({
  banner: { color: COLORS.error, marginBottom: 8 },
  hint: { fontSize: 13, color: COLORS.muted, marginBottom: 12 },
})
