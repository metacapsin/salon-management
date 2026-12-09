import { useEffect, useState } from 'react'
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { BrandLogo, GoldDivider } from '../components/Brand'
import { COLORS } from '../config/theme'

// Premium launch screen: dark brown, gold rings, the logo fading in, then the name and a quiet tagline.
// It is only a picture; App.js decides how long it stays (and never before sign-in state is known).
export default function SplashScreen() {
  // Chhote phone par logo + naam ek line me poora aaye
  const fit = Math.min(1, (useWindowDimensions().width - 32) / 370)
  const [logo] = useState(() => new Animated.Value(0))
  const [text] = useState(() => new Animated.Value(0))
  useEffect(() => {
    Animated.sequence([
      Animated.timing(logo, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(text, { toValue: 1, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start()
  }, [logo, text])

  return (
    <View style={styles.screen} accessibilityLabel="Glamaura is loading">
      <View style={[styles.ring, { width: 420, height: 420, borderRadius: 210 }]} />
      <View style={[styles.ring, { width: 300, height: 300, borderRadius: 150 }]} />
      <Animated.View style={{ opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }}>
        <BrandLogo size={72 * fit} />
      </Animated.View>
      <Animated.View style={[styles.textBlock, { opacity: text, transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
        <GoldDivider style={{ marginVertical: 12 }} />
        <Text style={styles.tagline}>Salon · Beauty · Booking</Text>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.espresso, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ring: { position: 'absolute', borderWidth: 1, borderColor: 'rgba(230,199,103,0.18)' },
  textBlock: { alignItems: 'center', marginTop: 24 },
  tagline: { color: COLORS.goldSoft, fontSize: 12, letterSpacing: 4, textTransform: 'uppercase' },
})
