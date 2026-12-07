import { Box, Typography } from '@mui/material'

// Customer ko professional ke kaam ki photos. Photo dabane par poori photo naye tab me khulti he.
export default function PortfolioGallery({ photos }) {
  if (!photos?.length) return null
  return (
    <Box sx={{ mt: 3 }}>
      <Typography variant="overline" color="text.secondary">
        Portfolio
      </Typography>
      <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))' }}>
        {photos.map((p, i) => (
          <Box key={p.url} component="figure" sx={{ m: 0, minWidth: 0 }}>
            <a href={p.url} target="_blank" rel="noopener noreferrer">
              <Box component="img" src={p.url} alt={p.caption || `Work photo ${i + 1}`} loading="lazy" sx={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block', borderRadius: 2, border: '1px solid #eadfd3' }} />
            </a>
            {p.caption && (
              <Typography component="figcaption" variant="caption" color="text.secondary" sx={{ display: 'block', overflowWrap: 'anywhere' }}>
                {p.caption}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  )
}
