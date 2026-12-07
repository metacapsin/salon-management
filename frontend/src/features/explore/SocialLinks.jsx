import { Box, Tooltip } from '@mui/material'
import FacebookIcon from '@mui/icons-material/Facebook'
import InstagramIcon from '@mui/icons-material/Instagram'
import YouTubeIcon from '@mui/icons-material/YouTube'

// Salon ke social profile icons (Instagram / Facebook / YouTube): safed gol button, patla gold-brown ring, asli brand rang ka logo.
// Hover par poora button brand ke rang se bhar jata he aur logo safed ho jata he.
// Sirf wahi icon dikhta he jiska link salon ne diya ho; teeno khaali ho to kuch nahi dikhta.
// Link naye tab me khulta he (noopener: naya page hamare page ko control na kar sake).
const NETWORKS = [
  { key: 'instagram', label: 'Visit Instagram', Icon: InstagramIcon, glyph: 'url(#glamora-ig-gradient)', fill: 'linear-gradient(45deg, #f9ce34, #ee2a7b 55%, #6228d7)' },
  { key: 'facebook', label: 'Visit Facebook', Icon: FacebookIcon, glyph: '#1877f2', fill: '#1877f2' },
  { key: 'youtube', label: 'Visit YouTube', Icon: YouTubeIcon, glyph: '#ff0000', fill: '#ff0000' },
]

export default function SocialLinks({ owner }) {
  const items = NETWORKS.filter((n) => owner[n.key])
  if (items.length === 0) return null
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.25, sm: 1.5 }, flexShrink: 0 }}>
      {/* Instagram ke gradient logo ke liye rang ki paribhasha (dikhta nahi) */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="glamora-ig-gradient" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#f9a825" />
            <stop offset="45%" stopColor="#ee2a7b" />
            <stop offset="100%" stopColor="#6228d7" />
          </linearGradient>
        </defs>
      </svg>
      {items.map(({ key, label, Icon, glyph, fill }) => (
        <Tooltip key={key} title={label} arrow>
          <Box
            component="a"
            href={owner[key]}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            sx={{
              width: { xs: 46, sm: 44 },
              height: { xs: 46, sm: 44 },
              boxSizing: 'border-box',
              display: 'grid',
              placeItems: 'center',
              borderRadius: '50%',
              bgcolor: '#fff',
              border: '1.5px solid #e3d3bd',
              boxShadow: '0 2px 6px rgba(92,59,34,.12)',
              transition: 'transform .18s, box-shadow .18s, border-color .18s, background .18s',
              '& .MuiSvgIcon-root': { fontSize: 24, fill: glyph, transition: 'fill .18s' },
              '&:hover': { background: fill, borderColor: '#e6c767', transform: 'translateY(-3px)', boxShadow: '0 8px 16px rgba(92,59,34,.28)' },
              '&:hover .MuiSvgIcon-root': { fill: '#fff' },
              '&:focus-visible': { outline: '2px solid #e6c767', outlineOffset: 2 },
            }}
          >
            <Icon />
          </Box>
        </Tooltip>
      ))}
    </Box>
  )
}
