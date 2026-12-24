import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Constants from 'expo-constants';
import { Account, apiRequest } from './wallet';

const host = Constants.expoConfig?.hostUri?.split(':')[0] || '127.0.0.1';
const defaultUrl = process.env.EXPO_PUBLIC_API_URL || `http://${host}:8000`;
type State = {
  accounts: Account[]; setAccounts: (accounts: Account[]) => void;
  url: string; connect: (url: string) => Promise<void>;
  refresh: () => Promise<void>; loading: boolean; error: string;
};
const WalletContext = createContext<State | null>(null);

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [url, setUrl] = useState(defaultUrl);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async (base: string) => {
    setLoading(true); setError('');
    try {
      const data = await apiRequest(base, '/accounts');
      setAccounts(data.accounts); setUrl(base);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not connect.');
      throw error;
    } finally { setLoading(false); }
  }, []);
  const refresh = useCallback(() => load(url), [load, url]);
  useEffect(() => {
    let active = true;
    apiRequest(defaultUrl, '/accounts').then(data => {
      if (active) setAccounts(data.accounts);
    }).catch(error => {
      if (active) setError(error instanceof Error ? error.message : 'Could not connect.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <WalletContext.Provider value={{ accounts, setAccounts, url, connect: load, refresh, loading, error }}>
    {children}
  </WalletContext.Provider>;
}

export function useWallet() {
  const state = useContext(WalletContext);
  if (!state) throw new Error('WalletProvider is missing');
  return state;
}
