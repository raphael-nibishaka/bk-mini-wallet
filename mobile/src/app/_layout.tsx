import React from 'react';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WalletProvider } from '../store';
import { colors } from '../ui';

export default function Layout() {
  return <SafeAreaProvider><WalletProvider><StatusBar style="dark" />
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.blue,
      tabBarInactiveTintColor: colors.muted, tabBarStyle: { borderTopColor: '#E4EAF3' },
      tabBarLabelStyle: { fontSize: 12, fontWeight: '600' } }}>
      <Tabs.Screen name="index" options={{ title: 'Accounts', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 23 }}>▤</Text> }} />
      <Tabs.Screen name="transfer" options={{ title: 'Transfer', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 23 }}>↗</Text> }} />
      <Tabs.Screen name="settings" options={{ title: 'Connection', tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 23 }}>⚙</Text> }} />
    </Tabs>
  </WalletProvider></SafeAreaProvider>;
}
