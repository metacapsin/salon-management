import { Image, StyleSheet, Text, View } from 'react-native'
import { COLORS, FONT } from '../config/theme'

// Glamora logo mark: gold line-art face with a flower (same logo as the website). Transparent PNG, works on dark or light.
export function BrandMark({ size = 56 }) {
  return <Image source={require('../../assets/brand-mark.png')} style={{ width: size, height: size }} resizeMode="contain" accessibilityLabel="Glamora logo" />
}

// The G mark is the first letter: G + LAMORA reads GLAMORA. `light` = gold name on dark brown, or dark name on cream.
export function BrandLogo({ size = 56, tagline, light = true }) {
  return (
    <View style={styles.logo}>
      <View style={styles.logoRow}>
        <BrandMark size={size} />
        <Text style={[styles.name, { fontSize: size * 0.46, marginLeft: -size * 0.04 }, !light && { color: COLORS.espresso }]}>LAMORA</Text>
      </View>
      {tagline ? <Text style={[styles.tagline, !light && { color: COLORS.goldDeep }]}>{tagline}</Text> : null}
    </View>
  )
}

// A thin gold line with a diamond in the middle, used as a quiet divider on dark hero areas.
export function GoldDivider({ style }) {
  return (
    <View style={[styles.divider, style]}>
      <View style={styles.dividerLine} />
      <View style={styles.diamond} />
      <View style={styles.dividerLine} />
    </View>
  )
}

const styles = StyleSheet.create({
  logo: { alignItems: 'center', gap: 10 },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  center: { alignItems: 'center' },
  name: { color: COLORS.gold, fontFamily: FONT.heading, fontWeight: '700', letterSpacing: 5 },
  tagline: { color: COLORS.goldSoft, fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', marginTop: 2 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', width: 140 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.goldLine },
  diamond: { width: 6, height: 6, backgroundColor: COLORS.gold, transform: [{ rotate: '45deg' }] },
})
