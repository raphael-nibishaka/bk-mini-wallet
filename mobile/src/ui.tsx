import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

export const colors = { blue: '#196ECC', navy: '#092653', gold: '#F2B040', bg: '#F3F6FC', muted: '#63728B' };
export function Brand() {
  return <View style={styles.brand}>
    <Image source={require('../assets/bk-logo.svg')} style={{ width: 215, height: 42 }} contentFit="contain" accessibilityLabel="Bank of Kigali" />
    <Text style={styles.badge}>MINI WALLET</Text>
  </View>;
}
export function Button({ title, onPress, disabled = false }: {title: string; onPress: () => void; disabled?: boolean}) {
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.button, { opacity: disabled ? 0.5 : pressed ? 0.8 : 1 }]}>
    <Text style={styles.buttonText}>{title}</Text>
  </Pressable>;
}
export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 22, gap: 20, paddingBottom: 36, width: '100%', maxWidth: 650, alignSelf: 'center' },
  brand: { gap: 8, paddingVertical: 10 },
  badge: { color: colors.muted, fontSize: 10, fontWeight: '700', letterSpacing: 3 },
  heading: { color: colors.navy, fontSize: 30, fontWeight: '800' },
  title: { color: colors.navy, fontSize: 18, fontWeight: '700' },
  muted: { color: colors.muted, fontSize: 14, lineHeight: 22 },
  card: { backgroundColor: 'white', borderRadius: 20, padding: 20, gap: 14, borderWidth: 1, borderColor: '#E4EAF3' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { fontSize: 13, fontWeight: '600', color: colors.navy, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#CAD5E6', borderRadius: 12, padding: 15, color: colors.navy, fontSize: 16, backgroundColor: 'white', minHeight: 52 },
  button: { backgroundColor: colors.blue, borderRadius: 14, minHeight: 54, alignItems: 'center', justifyContent: 'center', padding: 14 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '700' },
  error: { color: '#AC2424', lineHeight: 22 },
  success: { color: '#136B45', lineHeight: 22 },
});
