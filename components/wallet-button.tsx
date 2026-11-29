'use client';

import * as React from 'react';
import { Wallet, LogOut, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useWallet } from '@/components/providers/wallet-provider';
import { shortAddress } from '@/lib/token';
import { cn } from '@/lib/utils';

export function WalletButton() {
  const { connected, address, connecting, connect, disconnect } = useWallet();
  const [copied, setCopied] = React.useState(false);

  const copy = () => {
    if (address && typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  if (connected && address) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="group relative flex h-9 items-center gap-2 rounded-lg border border-border/80 bg-card/60 pl-2.5 pr-3 text-sm transition-all hover:border-primary/40 hover:bg-accent/40">
            <span className="relative flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-br from-primary/30 to-primary/10 ring-1 ring-primary/30">
              <Wallet className="h-3.5 w-3.5 text-primary" />
            </span>
            <span className="font-mono text-xs">{shortAddress(address)}</span>
            <span className="h-1.5 w-1.5 rounded-full bg-success" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Connected wallet
          </DropdownMenuLabel>
          <div className="px-2 py-1.5">
            <p className="font-mono text-xs break-all text-foreground">{address}</p>
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={copy} className="cursor-pointer">
            {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy address'}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={disconnect} className="cursor-pointer text-destructive focus:text-destructive">
            <LogOut className="h-4 w-4" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <Button
      onClick={connect}
      disabled={connecting}
      size="sm"
      className="relative overflow-hidden bg-primary text-primary-foreground hover:bg-primary/90"
    >
      {connecting ? (
        <>
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground" />
          Connecting…
        </>
      ) : (
        <>
          <Wallet className="h-4 w-4" />
          Connect wallet
        </>
      )}
    </Button>
  );
}
