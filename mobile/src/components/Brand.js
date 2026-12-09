import { Image, StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../config/theme'

// Glamaura logo mark: gold G with a swan and crown (same logo as the website). Made for dark backgrounds.
export function BrandMark({ size = 56 }) {
  return <Image source={require('../../assets/brand-mark.png')} style={{ width: size, height: size }} resizeMode="contain" accessibilityLabel="Glamaura logo" />
}

// The full logo: swan G with the "Glamaura" script. `light` = for a dark background, otherwise for cream.
export function BrandLogo({ size = 56, tagline, light = true }) {
  const height = size * 2
  return (
    <View style={styles.logo}>
      <Image
        source={light ? require('../../assets/logo-on-dark.png') : require('../../assets/logo-on-light.png')}
        style={{ width: (height * 574) / 240, height, maxWidth: '100%' }}
        resizeMode="contain"
        accessibilityLabel="Glamaura"
      />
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
  tagline: { color: COLORS.goldSoft, fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', marginTop: 2 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'center', width: 140 },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.goldLine },
  diamond: { width: 6, height: 6, backgroundColor: COLORS.gold, transform: [{ rotate: '45deg' }] },
})
