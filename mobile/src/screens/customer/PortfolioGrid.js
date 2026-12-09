import { useState } from 'react'
import { Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS, FONT, RADIUS } from '../../config/theme'

// Work photos of a home studio / freelance artist (the server sends none for a normal salon). Tap one to see it full screen.
export default function PortfolioGrid({ photos }) {
  const [open, setOpen] = useState(null)
  if (!photos?.length) return null
  return (
    <View style={styles.wrap}>
      <Text style={styles.section}>Portfolio</Text>
      <View style={styles.grid}>
        {photos.map((p, i) => (
          <Pressable key={p.url} onPress={() => setOpen(p)} accessibilityRole="imagebutton" accessibilityLabel={p.caption || `Work photo ${i + 1}`} style={styles.cell}>
            <Image source={{ uri: p.url }} style={styles.thumb} />
            {p.caption ? <Text style={styles.caption} numberOfLines={2}>{p.caption}</Text> : null}
          </Pressable>
        ))}
      </View>

      <Modal visible={open !== null} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={styles.viewer} onPress={() => setOpen(null)} accessibilityRole="button" accessibilityLabel="Close photo">
          <Ionicons name="close" size={30} color={COLORS.gold} style={styles.close} />
          {open ? <Image source={{ uri: open.url }} style={styles.full} resizeMode="contain" /> : null}
          {open?.caption ? <Text style={styles.fullCaption}>{open.caption}</Text> : null}
        </Pressable>
      </Modal>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginTop: 22 },
  section: { fontSize: 20, fontWeight: '700', color: COLORS.espresso, fontFamily: FONT.heading, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: '3.5%', rowGap: 12 },
  cell: { width: '31%' },
  thumb: { width: '100%', aspectRatio: 1, borderRadius: RADIUS.md, backgroundColor: COLORS.goldSoft },
  caption: { marginTop: 4, fontSize: 12, color: COLORS.muted },
  viewer: { flex: 1, backgroundColor: 'rgba(20,10,5,0.95)', justifyContent: 'center', padding: 16 },
  close: { position: 'absolute', top: 40, right: 20 },
  full: { width: '100%', height: '75%' },
  fullCaption: { marginTop: 12, textAlign: 'center', fontSize: 15, color: COLORS.cream },
})
