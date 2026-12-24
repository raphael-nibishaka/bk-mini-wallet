import React from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useWallet } from '../store';
import { Brand, Button, colors, styles as s } from '../ui';
import { money } from '../wallet';

export default function Accounts() {
  const { accounts, refresh, loading, error } = useWallet();
  return <SafeAreaView edges={['top']} style={s.screen}>
    <ScrollView contentContainerStyle={s.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={() => refresh().catch(() => {})} />}>
      <Brand />
      <View><Text style={s.muted}>Your everyday banking</Text><Text style={s.heading}>Hello, welcome.</Text></View>
      <View style={[s.card, { backgroundColor: colors.navy, borderColor: colors.navy, padding: 24 }]}>
        <Text style={{ color: '#BED3F3', fontSize: 13 }}>TOTAL WALLET BALANCES</Text>
        <Text style={{ color: 'white', fontSize: 34, fontWeight: '800' }}>{money(accounts.reduce((sum, a) => sum + a.balance, 0))}</Text>
        <View style={s.row}><Text style={{ color: 'white' }}>Rwandan francs</Text><Text style={{ color: colors.gold, fontWeight: '700' }}>RWF</Text></View>
      </View>
      <Button title="Send money  ↗" onPress={() => router.push('/transfer')} disabled={!accounts.length} />
      {error ? <View style={s.card}><Text accessibilityRole="alert" style={s.error}>Could not load balances. Check your API connection.</Text><Button title="Connection settings" onPress={() => router.push('/settings')} /></View> : null}
      <View style={s.row}><Text style={s.title}>All accounts</Text><Text style={s.muted}>{accounts.length} accounts</Text></View>
      {accounts.map(account => <Pressable key={account.account_number} accessibilityRole="button"
        accessibilityLabel={`Send from ${account.name}`} onPress={() => router.push({ pathname: '/transfer', params: { from: account.account_number } })}
        style={[s.card, s.row]}>
        <View style={{ flex: 1, gap: 6 }}><Text style={[s.title, { fontSize: 15 }]}>{account.name}</Text><Text style={s.muted}>{account.account_number}</Text></View>
        <View style={{ alignItems: 'flex-end', gap: 6 }}><Text style={{ color: colors.navy, fontWeight: '800', fontSize: 17 }}>{money(account.balance)}</Text><Text style={s.muted}>RWF  ›</Text></View>
      </Pressable>)}
    </ScrollView>
  </SafeAreaView>;
}
