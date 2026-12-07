import { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, Text, View } from 'react-native'
import { BrandMark, GoldDivider } from '../components/Brand'
import { COLORS, FONT } from '../config/theme'

// Premium launch screen: dark brown, gold rings, the logo fading in, then the name and a quiet tagline.
// It is only a picture; App.js decides how long it stays (and never before sign-in state is known).
export default function SplashScreen() {
  const logo = useRef(new Animated.Value(0)).current
  const text = useRef(new Animated.Value(0)).current
  useEffect(() => {
    Animated.sequence([
      Animated.timing(logo, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(text, { toValue: 1, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start()
  }, [logo, text])

  return (
    <View style={styles.screen} accessibilityLabel="Glamora is loading">
      <View style={[styles.ring, { width: 420, height: 420, borderRadius: 210 }]} />
      <View style={[styles.ring, { width: 300, height: 300, borderRadius: 150 }]} />
      <View style={styles.row}>
        <Animated.View style={{ opacity: logo, transform: [{ scale: logo.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }] }}>
          <BrandMark size={104} />
        </Animated.View>
        <Animated.Text style={[styles.name, { opacity: text, transform: [{ translateX: text.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }] }]}>LAMORA</Animated.Text>
      </View>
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
  row: { flexDirection: 'row', alignItems: 'center' },
  textBlock: { alignItems: 'center', marginTop: 24 },
  name: { fontSize: 40, color: COLORS.gold, fontFamily: FONT.heading, fontWeight: '700', letterSpacing: 6, marginLeft: -4 },
  tagline: { color: COLORS.goldSoft, fontSize: 12, letterSpacing: 4, textTransform: 'uppercase' },
})
