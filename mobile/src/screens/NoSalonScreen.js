import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useAuth } from '../auth/AuthContext'
import Button from '../components/Button'
import { EmptyState } from '../components/States'
import { COLORS, RADIUS } from '../config/theme'
import CreateSalonScreen from './CreateSalonScreen'

// A signed-in user who belongs to no salon (and is not a Super Admin). A newly approved owner creates the first salon here.
export default function NoSalonScreen() {
  const { logout } = useAuth()
  const [creating, setCreating] = useState(false)
  if (creating) return <CreateSalonScreen onCancel={() => setCreating(false)} />
  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <EmptyState icon="storefront-outline" title="No salon yet" text="Your account is not linked to a salon. If you own a salon, set it up now. If you work at one, ask your salon owner to invite you." />
        <Button title="Create my salon" icon="add-circle-outline" onPress={() => setCreating(true)} />
        <View style={styles.gap} />
        <Button title="Sign out" icon="log-out-outline" variant="secondary" onPress={logout} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.espresso, justifyContent: 'center', padding: 20 },
  card: { backgroundColor: COLORS.cream, borderRadius: RADIUS.xl, padding: 20, width: '100%', maxWidth: 440, alignSelf: 'center', borderWidth: 1, borderColor: COLORS.gold },
  gap: { height: 10 },
})
