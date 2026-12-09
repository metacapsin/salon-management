import { useState } from 'react'
import { Image, Pressable, StyleSheet, Text, TextInput } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchSalonSettings, removePortfolioPhoto, savePortfolioCaption, uploadPortfolioPhoto } from '../../api/salonApi'
import { friendlyError } from '../../api/client'
import { useAuth } from '../../auth/AuthContext'
import { roleCan } from '../../auth/permissions'
import Button from '../../components/Button'
import { Card, ErrorNote, Screen } from '../../components/Screen'
import { ErrorBanner, LoadingState } from '../../components/States'
import { API_URL } from '../../config/env'
import { COLORS, RADIUS } from '../../config/theme'

// Same limits as the server and the website.
const MAX_PHOTOS = 20
const MAX_BYTES = 3 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

const fullUrl = (url) => (url.startsWith('/') ? `${API_URL}${url}` : url)

// The picked file as a Blob with the right type, or null when the server would refuse it.
async function toPhoto(asset) {
  const file = await (await fetch(asset.uri)).blob()
  const type = asset.mimeType || file.type
  if (!TYPES.includes(type) || file.size > MAX_BYTES) return null
  return file.type === type ? file : file.slice(0, file.size, type)
}

function PhotoRow({ photo, number, canWrite, busy, onCaption, onRemove }) {
  const [caption, setCaption] = useState(photo.caption ?? '')
  const [confirm, setConfirm] = useState(false)
  const changed = caption.trim() !== (photo.caption ?? '')
  return (
    <Card>
      <Image source={{ uri: fullUrl(photo.url) }} style={styles.photo} resizeMode="contain" accessibilityLabel={photo.caption || `Work photo ${number}`} />
      {canWrite ? (
        <>
          <TextInput value={caption} onChangeText={setCaption} placeholder="Caption (optional)" placeholderTextColor="#a8978a" accessibilityLabel={`Caption for photo ${number}`} maxLength={100} style={styles.input} />
          {changed ? <Button title="Save caption" variant="secondary" disabled={busy} onPress={() => onCaption(caption.trim())} /> : null}
          <Pressable onPress={() => (confirm ? onRemove() : setConfirm(true))} disabled={busy} accessibilityRole="button" style={styles.remove}>
            <Text style={styles.removeText}>{confirm ? 'Tap again to remove' : 'Remove photo'}</Text>
          </Pressable>
        </>
      ) : photo.caption ? (
        <Text style={styles.caption}>{photo.caption}</Text>
      ) : null}
    </Card>
  )
}

// Work photos of a home studio / freelance artist. The Owner adds and removes them; others who open settings can only look.
export default function PortfolioScreen() {
  const { role, activeSalonId } = useAuth()
  const canWrite = roleCan(role, 'settings.write')
  const queryClient = useQueryClient()
  const [error, setError] = useState('')
  const query = useQuery({ queryKey: ['settings', activeSalonId], queryFn: fetchSalonSettings })
  const photos = query.data?.salon?.portfolio ?? []

  const options = {
    onMutate: () => setError(''),
    onError: (e) => setError(friendlyError(e)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['settings', activeSalonId] }),
  }
  const upload = useMutation({
    mutationFn: async (assets) => {
      let skipped = 0
      for (const asset of assets) {
        const photo = await toPhoto(asset)
        if (photo) await uploadPortfolioPhoto(photo)
        else skipped += 1
      }
      return skipped
    },
    ...options,
    onSuccess: (skipped) => skipped && setError('Only JPG, PNG or WebP photos up to 3 MB are allowed.'),
  })
  const caption = useMutation({ mutationFn: savePortfolioCaption, ...options })
  const remove = useMutation({ mutationFn: removePortfolioPhoto, ...options })
  const busy = upload.isPending || caption.isPending || remove.isPending

  async function pick() {
    setError('')
    try {
      const room = MAX_PHOTOS - photos.length
      // quality below 1 makes the phone save a smaller JPEG, so most camera photos fit under 3 MB
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: room, quality: 0.7 })
      if (!result.canceled) upload.mutate(result.assets.slice(0, room))
    } catch {
      setError('Could not open your photos.')
    }
  }

  return (
    <Screen onRefresh={query.refetch} refreshing={query.isRefetching}>
      {query.isLoading ? <LoadingState /> : null}
      {query.isError ? <ErrorNote message={friendlyError(query.error)} onRetry={query.refetch} /> : null}
      {query.data ? (
        <>
          <Text style={styles.hint}>{photos.length} of {MAX_PHOTOS} photos · JPG, PNG or WebP, at most 3 MB each. Upload a customer&apos;s photo only with their permission.</Text>
          <ErrorBanner message={error} />
          {canWrite && photos.length < MAX_PHOTOS ? <Button title="Add photos" icon="images-outline" onPress={pick} loading={upload.isPending} disabled={busy} /> : null}
          {photos.length === 0 ? <Text style={styles.hint}>No photos yet.</Text> : null}
          {photos.map((p, i) => (
            <PhotoRow key={p.url} photo={p} number={i + 1} canWrite={canWrite} busy={busy} onCaption={(text) => caption.mutate({ url: p.url, caption: text })} onRemove={() => remove.mutate(p.url)} />
          ))}
        </>
      ) : null}
    </Screen>
  )
}

const styles = StyleSheet.create({
  hint: { fontSize: 13, color: COLORS.muted, marginVertical: 10 },
  photo: { width: '100%', height: 220, borderRadius: RADIUS.md, backgroundColor: COLORS.goldSoft },
  input: { minHeight: 48, marginVertical: 8, borderWidth: 1, borderColor: COLORS.line, borderRadius: RADIUS.md, backgroundColor: COLORS.ivory, paddingHorizontal: 12, fontSize: 15, color: COLORS.ink },
  caption: { marginTop: 8, fontSize: 14, color: COLORS.ink },
  remove: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  removeText: { fontSize: 14, fontWeight: '700', color: COLORS.error },
})
