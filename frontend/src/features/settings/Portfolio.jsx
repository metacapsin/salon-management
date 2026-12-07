import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Alert, Box, Button, TextField, Typography } from '@mui/material'
import { friendlyError } from '../../api/client'
import { removePortfolioPhoto, savePortfolioCaption, uploadPortfolioPhoto } from '../../api/salonApi'

const MAX_PHOTOS = 20
const MAX_BYTES = 3 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']

// Kaam ki photos: lagana, naam (caption) likhna aur hatana. Caption box chhodte hi save hota he.
export default function Portfolio({ photos, readOnly, onChanged }) {
  const input = useRef(null)
  const [error, setError] = useState('')
  const options = {
    onSuccess: () => {
      setError('')
      onChanged()
    },
    onError: (e) => {
      setError(friendlyError(e))
      onChanged()
    },
  }
  const upload = useMutation({
    mutationFn: async (files) => {
      for (const file of files) await uploadPortfolioPhoto(file)
    },
    ...options,
  })
  const caption = useMutation({ mutationFn: savePortfolioCaption, ...options })
  const remove = useMutation({ mutationFn: removePortfolioPhoto, ...options })
  const busy = upload.isPending || remove.isPending

  function pick(event) {
    const chosen = Array.from(event.target.files ?? [])
    event.target.value = ''
    const room = MAX_PHOTOS - photos.length
    const ok = chosen.filter((f) => TYPES.includes(f.type) && f.size <= MAX_BYTES)
    if (ok.length < chosen.length) setError('Only JPG, PNG or WebP photos up to 3 MB are allowed.')
    else if (chosen.length > room) setError(`You can have at most ${MAX_PHOTOS} photos.`)
    else setError('')
    if (ok.length > 0 && room > 0) upload.mutate(ok.slice(0, room))
  }

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Add up to {MAX_PHOTOS} photos of your work (JPG, PNG or WebP, at most 3 MB each). Upload a customer&apos;s photo only with their permission.
      </Typography>
      {error && (
        <Alert severity="error" sx={{ mb: 1.5 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', alignItems: 'start' }}>
        {photos.map((p, i) => (
          <Box key={p.url} sx={{ display: 'grid', gap: 0.75, minWidth: 0 }}>
            <Box component="img" src={p.url} alt={p.caption || `Work photo ${i + 1}`} sx={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 2, border: '1px solid', borderColor: 'divider' }} />
            <TextField
              size="small"
              placeholder="Caption (optional)"
              defaultValue={p.caption}
              disabled={readOnly}
              onBlur={(e) => e.target.value.trim() !== p.caption && caption.mutate({ url: p.url, caption: e.target.value })}
              slotProps={{ htmlInput: { maxLength: 100, 'aria-label': `Caption for photo ${i + 1}` } }}
            />
            {!readOnly && (
              <Button size="small" color="error" disabled={busy} onClick={() => remove.mutate(p.url)} sx={{ textTransform: 'none' }}>
                Remove
              </Button>
            )}
          </Box>
        ))}
        {!readOnly && photos.length < MAX_PHOTOS && (
          <Button variant="outlined" disabled={busy} onClick={() => input.current?.click()} sx={{ aspectRatio: '1', borderStyle: 'dashed', flexDirection: 'column', textTransform: 'none' }}>
            <span style={{ fontSize: 28, lineHeight: 1 }}>+</span>
            <span style={{ fontSize: 13 }}>{upload.isPending ? 'Uploading…' : 'Add photo'}</span>
          </Button>
        )}
      </Box>
      {photos.length === 0 && readOnly && <Typography color="text.secondary">No photos yet.</Typography>}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={pick} />
    </Box>
  )
}
