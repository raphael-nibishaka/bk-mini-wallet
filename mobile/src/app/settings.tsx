import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWallet } from '../store';
import { Brand, Button, styles as s } from '../ui';

export default function Settings() {
  const { url, connect, loading } = useWallet();
  const [value, setValue] = useState(url);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  async function save() {
    try {
      const parsed = new URL(value.trim());
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.pathname !== '/' || parsed.search || parsed.hash)
        throw new Error('Use an HTTP or HTTPS server address without a path.');
      await connect(parsed.origin);
      setFailed(false); setMessage('Connected. Account balances are up to date.');
    } catch (error) {
      setFailed(true); setMessage(error instanceof Error ? error.message : 'Connection failed.');
    }
  }
  return <SafeAreaView edges={['top']} style={s.screen}><ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <Brand /><Text style={s.heading}>Connection</Text>
    <Text style={s.muted}>Connect Mini Wallet to your assessment API.</Text>
    <View style={s.card}>
      <Text style={s.label}>API server address</Text>
      <TextInput accessibilityLabel="API server address" value={value} onChangeText={setValue} autoCapitalize="none" autoCorrect={false} keyboardType="url" style={s.input} />
      <Text style={s.muted}>On a phone, use your computer’s Wi-Fi IP address and port 8000. Your phone and computer must share the same network.</Text>
      <Button title={loading ? 'Connecting…' : 'Connect & refresh'} onPress={save} disabled={loading} />
      {message ? <Text accessibilityRole="alert" style={failed ? s.error : s.success}>{message}</Text> : null}
    </View>
  </ScrollView></SafeAreaView>;
}
