import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import * as Crypto from 'expo-crypto';
import { useWallet } from '../store';
import { Brand, Button, colors, styles as s } from '../ui';
import { apiRequest, feeFor, money, validateTransfer } from '../wallet';

export default function Transfer() {
  const params = useLocalSearchParams<{from?: string}>();
  return <TransferForm key={params.from || 'default'} initialFrom={params.from || ''} />;
}

function TransferForm({ initialFrom }: { initialFrom: string }) {
  const { accounts, setAccounts, url } = useWallet();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [picker, setPicker] = useState<'from' | 'to' | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const sender = accounts.find(a => a.account_number === from);
  const receiver = accounts.find(a => a.account_number === to);
  const value = Number(amount);
  const fee = Number.isSafeInteger(value) && value > 0 ? feeFor(value) : 0;
  function review() {
    const error = validateTransfer(sender, to, amount);
    setSuccess(false); setMessage(error);
    if (!error) setConfirm(true);
  }
  async function submit() {
    if (busy) return;
    setConfirm(false); setBusy(true); setMessage('');
    try {
      const result = await apiRequest(url, '/transfers', { id: Crypto.randomUUID(), from_account: from, to_account: to, amount: value });
      setAccounts(result.accounts); setSuccess(true);
      setMessage(`Sent ${money(value)} RWF to ${receiver?.name}. Fee: ${money(result.fee)} RWF.`);
      setAmount('');
    } catch (error) {
      setSuccess(false);
      setMessage(`${error instanceof Error ? error.message : 'Transfer failed.'} If the connection was lost, refresh balances before trying again.`);
    } finally { setBusy(false); }
  }
  return <SafeAreaView edges={['top']} style={s.screen}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Brand /><Text style={s.heading}>Send money</Text><Text style={s.muted}>A few details. One simple transfer.</Text>
        <View style={s.card}>
          <Text style={s.label}>From account</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Choose sender" disabled={busy} onPress={() => setPicker('from')} style={s.input}><Text style={{ color: colors.navy }}>{sender?.name || 'Choose sender'}  ⌄</Text>{sender ? <Text style={s.muted}>{money(sender.balance)} RWF available</Text> : null}</Pressable>
          <Text style={s.label}>To account</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Choose receiver" disabled={busy} onPress={() => setPicker('to')} style={s.input}><Text style={{ color: colors.navy }}>{receiver?.name || 'Choose receiver'}  ⌄</Text></Pressable>
          <Text style={s.label}>Amount in RWF</Text>
          <TextInput accessibilityLabel="Amount in RWF" placeholder="0" value={amount} onChangeText={setAmount} editable={!busy} keyboardType="number-pad" style={[s.input, { fontSize: 30, fontWeight: '700' }]} />
          <View style={s.row}><Text style={s.muted}>Transfer fee</Text><Text style={s.title}>{money(fee)} RWF</Text></View>
          <Text style={s.muted}>Free up to 10,000 RWF. Above that, a 1% fee rounded down is charged to the sender.</Text>
          <Button title={busy ? 'Sending…' : 'Review transfer  ↗'} onPress={review} disabled={busy || !accounts.length} />
          {message ? <Text accessibilityRole="alert" style={success ? s.success : s.error}>{message}</Text> : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
    <Modal visible={picker !== null} animationType="slide" onRequestClose={() => setPicker(null)}>
      <SafeAreaView style={s.screen}><ScrollView contentContainerStyle={s.content}>
        <View style={s.row}><Text style={s.title}>{picker === 'from' ? 'Choose sender' : 'Choose receiver'}</Text><Pressable accessibilityRole="button" onPress={() => setPicker(null)}><Text style={{ color: colors.blue, padding: 12 }}>Close</Text></Pressable></View>
        {accounts.filter(a => picker !== 'to' || a.account_number !== from).map(a => <Pressable accessibilityRole="button" key={a.account_number} style={s.card} onPress={() => {
          if (picker === 'from') { setFrom(a.account_number); if (to === a.account_number) setTo(''); } else setTo(a.account_number);
          setPicker(null); setMessage('');
        }}><Text style={s.title}>{a.name}</Text><Text style={s.muted}>{a.account_number} · {money(a.balance)} RWF</Text></Pressable>)}
      </ScrollView></SafeAreaView>
    </Modal>
    <Modal visible={confirm} transparent animationType="fade" onRequestClose={() => setConfirm(false)}>
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: '#092653AA', padding: 24 }}><View style={s.card}>
        <Text style={s.title}>Confirm your transfer</Text><Text style={s.muted}>From {sender?.name} to {receiver?.name}</Text>
        <Text style={s.heading}>{money(value || 0)} RWF</Text><Text style={s.muted}>Fee: {money(fee)} RWF · Total debit: {money((value || 0) + fee)} RWF</Text>
        <Button title="Confirm & send" onPress={submit} disabled={busy} /><Button title="Go back" onPress={() => setConfirm(false)} />
      </View></View>
    </Modal>
  </SafeAreaView>;
}
