'use client';

import * as React from 'react';
import { shortAddress } from '@/lib/token';
import { DEMO_WALLET } from '@/lib/vaults';

interface WalletState {
  connected: boolean;
  address: string | null;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const WalletContext = React.createContext<WalletState | null>(null);

const STORAGE_KEY = 'dripvault.wallet';

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [connected, setConnected] = React.useState(false);
  const [address, setAddress] = React.useState<string | null>(null);
  const [connecting, setConnecting] = React.useState(false);

  React.useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (saved) {
      setAddress(saved);
      setConnected(true);
    }
  }, []);

  const connect = React.useCallback(async () => {
    setConnecting(true);
    await new Promise((r) => setTimeout(r, 700));
    setAddress(DEMO_WALLET);
    setConnected(true);
    setConnecting(false);
    if (typeof window !== 'undefined') localStorage.setItem(STORAGE_KEY, DEMO_WALLET);
  }, []);

  const disconnect = React.useCallback(() => {
    setAddress(null);
    setConnected(false);
    if (typeof window !== 'undefined') localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = React.useMemo(
    () => ({ connected, address, connecting, connect, disconnect }),
    [connected, address, connecting, connect, disconnect]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet(): WalletState {
  const ctx = React.useContext(WalletContext);
  if (!ctx) {
    return {
      connected: false,
      address: null,
      connecting: false,
      connect: async () => {},
      disconnect: () => {},
    };
  }
  return ctx;
}

export { shortAddress };
