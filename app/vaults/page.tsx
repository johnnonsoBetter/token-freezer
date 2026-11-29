'use client';

import * as React from 'react';
import Link from 'next/link';
import { Droplets, Lock, Search, Plus, Wallet, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { VaultCard } from '@/components/vault-card';
import { useWallet } from '@/components/providers/wallet-provider';
import { vaultsForWallet, allVaults, type Vault } from '@/lib/vaults';
import { formatToken } from '@/lib/token';
import { useNow } from '@/hooks/use-now';
import { computeWithdrawable } from '@/lib/schedule';
import { AuroraBackground } from '@/components/aurora-background';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'owner' | 'recipient' | 'active' | 'upcoming';

export default function VaultsPage() {
  const { connected, address, connecting, connect } = useWallet();
  const [query, setQuery] = React.useState('');
  const [filter, setFilter] = React.useState<Filter>('all');

  if (!connected) {
    return (
      <div className="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <AuroraBackground />
        <div className="relative">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/30">
            <Wallet className="h-7 w-7 text-primary" />
          </div>
          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Connect to see your vaults
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            We&apos;ll show every vault where you are the owner or the recipient.
          </p>
          <Button
            onClick={connect}
            size="lg"
            disabled={connecting}
            className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {connecting ? 'Connecting…' : 'Connect wallet'}
          </Button>
        </div>
      </div>
    );
  }

  const myVaults = vaultsForWallet(address!);
  const list = myVaults.length > 0 ? myVaults : allVaults();
  const notice = myVaults.length === 0;

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">My vaults</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Vaults where you are the owner or the recipient.
          </p>
        </div>
        <Link href="/create">
          <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Plus className="h-4 w-4" />
            New vault
          </Button>
        </Link>
      </div>

      {notice && (
        <div className="mt-6 rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm text-muted-foreground">
          No vaults found for this wallet yet. Showing all demo vaults — connect a wallet that owns one to filter.
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by address or token…"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'owner', 'recipient', 'active', 'upcoming'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition-all',
                filter === f
                  ? 'border-primary/50 bg-primary/10 text-foreground ring-1 ring-primary/30'
                  : 'border-border/60 bg-card/30 text-muted-foreground hover:text-foreground'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <VaultGrid vaults={list} query={query} filter={filter} wallet={address!} />
    </div>
  );
}

function VaultGrid({
  vaults,
  query,
  filter,
  wallet,
}: {
  vaults: Vault[];
  query: string;
  filter: Filter;
  wallet: string;
}) {
  const now = useNow();

  const filtered = React.useMemo(() => {
    return vaults.filter((v) => {
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        v.address.toLowerCase().includes(q) ||
        v.token.symbol.toLowerCase().includes(q) ||
        v.recipient.toLowerCase().includes(q) ||
        v.owner.toLowerCase().includes(q);

      const { state } = computeWithdrawable(
        { amountPerPeriod: v.amountPerPeriod, periodSeconds: v.periodSeconds, numPeriods: v.numPeriods, startTime: v.startTime },
        v.totalWithdrawn,
        now
      );
      const status = now < v.startTime ? 'upcoming' : state.fullyUnlocked && v.totalWithdrawn >= v.totalDeposited ? 'complete' : 'active';

      let matchesFilter = true;
      if (filter === 'owner') matchesFilter = v.owner === wallet;
      else if (filter === 'recipient') matchesFilter = v.recipient === wallet;
      else if (filter === 'active') matchesFilter = status === 'active';
      else if (filter === 'upcoming') matchesFilter = status === 'upcoming';

      return matchesQuery && matchesFilter;
    });
  }, [vaults, query, filter, wallet, now]);

  if (filtered.length === 0) {
    return (
      <div className="mt-12 flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-card/20 py-20 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted/40">
          <Search className="h-5 w-5 text-muted-foreground" />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">No vaults match your filters.</p>
        <Link href="/create" className="mt-4">
          <Button variant="outline" size="sm">
            <Plus className="h-4 w-4" />
            Create one
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((v, i) => (
          <VaultCard key={v.address} vault={v} index={i} />
        ))}
      </div>
      <SummaryBar vaults={filtered} />
    </>
  );
}

function SummaryBar({ vaults }: { vaults: Vault[] }) {
  const now = useNow();
  const totals = React.useMemo(() => {
    let locked = 0n;
    let claimable = 0n;
    let claimed = 0n;
    for (const v of vaults) {
      const { state, withdrawable } = computeWithdrawable(
        { amountPerPeriod: v.amountPerPeriod, periodSeconds: v.periodSeconds, numPeriods: v.numPeriods, startTime: v.startTime },
        v.totalWithdrawn,
        now
      );
      locked += state.totalDeposited;
      claimable += withdrawable;
      claimed += v.totalWithdrawn;
    }
    return { locked, claimable, claimed };
  }, [vaults, now]);

  const token = vaults[0]?.token;
  if (!token) return null;

  return (
    <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
      <SummaryCard icon={Lock} label="Total locked" value={formatToken(totals.locked, token)} />
      <SummaryCard icon={Droplets} label="Withdrawable now" value={formatToken(totals.claimable, token)} accent="text-primary" />
      <SummaryCard icon={ArrowRight} label="Already claimed" value={formatToken(totals.claimed, token)} accent="text-success" />
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  accent?: string;
}) {
  return (
    <Card className="flex items-center gap-3 border-border/60 bg-card/30 p-4">
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn('font-mono text-sm font-semibold', accent)}>{value}</p>
      </div>
    </Card>
  );
}
