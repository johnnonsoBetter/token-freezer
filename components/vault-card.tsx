'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowUpRight, Clock, Lock, CheckCircle2, Hourglass } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useNow } from '@/hooks/use-now';
import { computeWithdrawable, formatCountdown, formatDuration } from '@/lib/schedule';
import { formatToken, shortAddress } from '@/lib/token';
import type { Vault } from '@/lib/vaults';
import { cn } from '@/lib/utils';

type VaultStatus = 'upcoming' | 'active' | 'complete';

function vaultStatus(v: Vault, now: number): VaultStatus {
  const { state } = computeWithdrawable(
    { amountPerPeriod: v.amountPerPeriod, periodSeconds: v.periodSeconds, numPeriods: v.numPeriods, startTime: v.startTime },
    v.totalWithdrawn,
    now
  );
  if (now < v.startTime) return 'upcoming';
  if (state.fullyUnlocked && v.totalWithdrawn >= v.totalDeposited) return 'complete';
  return 'active';
}

const STATUS_STYLES: Record<VaultStatus, { label: string; className: string; icon: React.ComponentType<{ className?: string }> }> = {
  upcoming: { label: 'Upcoming', className: 'border-warning/30 bg-warning/10 text-warning', icon: Hourglass },
  active: { label: 'Active', className: 'border-primary/30 bg-primary/10 text-primary', icon: Clock },
  complete: { label: 'Complete', className: 'border-success/30 bg-success/10 text-success', icon: CheckCircle2 },
};

export function VaultCard({ vault, index = 0 }: { vault: Vault; index?: number }) {
  const now = useNow();
  const { state, withdrawable } = computeWithdrawable(
    { amountPerPeriod: vault.amountPerPeriod, periodSeconds: vault.periodSeconds, numPeriods: vault.numPeriods, startTime: vault.startTime },
    vault.totalWithdrawn,
    now
  );
  const status = vaultStatus(vault, now);
  const StatusIcon = STATUS_STYLES[status].icon;
  const claimPct = vault.totalDeposited > 0n
    ? Number((vault.totalWithdrawn * 100n) / vault.totalDeposited)
    : 0;

  return (
    <Link href={`/vault/${vault.address}`} className="group block animate-slide-up" style={{ animationDelay: `${index * 60}ms` }}>
      <Card className="relative overflow-hidden border-border/60 bg-card/40 p-5 transition-all duration-300 hover:border-primary/40 hover:bg-card/60 hover:glow-soft">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/30">
              <Lock className="h-4.5 w-4.5 text-primary" />
            </div>
            <div>
              <p className="font-display text-sm font-semibold">
                {formatToken(vault.amountPerPeriod, vault.token)}
                <span className="text-muted-foreground"> /{formatDuration(vault.periodSeconds)}</span>
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">
                Vault #{vault.vaultId} · {shortAddress(vault.address, 5)}
              </p>
            </div>
          </div>
          <Badge variant="outline" className={cn('gap-1', STATUS_STYLES[status].className)}>
            <StatusIcon className="h-3 w-3" />
            {STATUS_STYLES[status].label}
          </Badge>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Recipient</p>
            <p className="mt-0.5 font-mono text-xs">{shortAddress(vault.recipient)}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Total deposit</p>
            <p className="mt-0.5 font-mono text-xs">{formatToken(vault.totalDeposited, vault.token)}</p>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Claimed</span>
            <span className="font-mono">{claimPct}%</span>
          </div>
          <Progress value={claimPct} className="mt-1.5 h-1.5" />
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border/40 pt-3">
          {withdrawable > 0n ? (
            <div className="flex items-center gap-1.5 text-xs text-primary">
              <span className="relative flex h-2 w-2">
                <span className="absolute inset-0 animate-ping rounded-full bg-primary/60" />
                <span className="relative h-2 w-2 rounded-full bg-primary" />
              </span>
              {formatToken(withdrawable, vault.token)} available
            </div>
          ) : state.nextUnlockTime ? (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              Next in {formatCountdown(state.nextUnlockTime, now)}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-success">
              <CheckCircle2 className="h-3 w-3" />
              Fully claimed
            </div>
          )}
          <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
        </div>
      </Card>
    </Link>
  );
}
