'use client';

import * as React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  ShieldCheck,
  Clock,
  User,
  Calendar,
  Droplets,
  ExternalLink,
  Copy,
  Check,
  History,
  CheckCircle2,
  Hourglass,
  AlertCircle,
  Snowflake,
  KeyRound,
  Loader2,
  Zap,
  Hash,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { AuroraBackground } from '@/components/aurora-background';
import { useNow } from '@/hooks/use-now';
import { getVaultByAddress, UPGRADE_AUTHORITY, PROGRAM_ID, type Vault, type VaultEvent } from '@/lib/vaults';
import { computeWithdrawable, formatCountdown, formatDuration } from '@/lib/schedule';
import { formatToken, shortAddress, explorerUrl, type TokenInfo } from '@/lib/token';
import { cn } from '@/lib/utils';

export default function VaultDetailPage() {
  const params = useParams<{ address: string }>();
  const vault = getVaultByAddress(params.address);

  if (!vault) {
    return <NotFound address={params.address} />;
  }

  return <VaultDetail vault={vault} />;
}

function VaultDetail({ vault }: { vault: Vault }) {
  const now = useNow(1000);
  const { state, withdrawable } = computeWithdrawable(
    { amountPerPeriod: vault.amountPerPeriod, periodSeconds: vault.periodSeconds, numPeriods: vault.numPeriods, startTime: vault.startTime },
    vault.totalWithdrawn,
    now
  );

  const status = now < vault.startTime ? 'upcoming' : state.fullyUnlocked && vault.totalWithdrawn >= vault.totalDeposited ? 'complete' : 'active';
  const unlockPct = state.progressPct;
  const claimPct = vault.totalDeposited > 0n ? Number((vault.totalWithdrawn * 100n) / vault.totalDeposited) : 0;

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/vaults" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        All vaults
      </Link>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/30">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {formatToken(vault.amountPerPeriod, vault.token)}
                <span className="text-muted-foreground"> /{formatDuration(vault.periodSeconds)}</span>
              </h1>
              <p className="font-mono text-xs text-muted-foreground">Vault #{vault.vaultId} · {shortAddress(vault.address, 6)}</p>
            </div>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Progress hero */}
          <Card className="relative overflow-hidden border-border/60 bg-card/40">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
            <div className="relative p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Release progress</p>
                  <p className="mt-1 font-display text-3xl font-bold tracking-tight">
                    {state.periodsElapsed}
                    <span className="text-muted-foreground"> / {vault.numPeriods} periods</span>
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Withdrawable</p>
                  <p className={cn('mt-1 font-mono text-xl font-bold', withdrawable > 0n ? 'text-primary' : 'text-muted-foreground')}>
                    {formatToken(withdrawable, vault.token)}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Unlocked</span>
                  <span className="font-mono">{unlockPct.toFixed(1)}%</span>
                </div>
                <Progress value={unlockPct} className="mt-1.5 h-2.5" />
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Claimed</span>
                  <span className="font-mono">{claimPct}%</span>
                </div>
                <Progress value={claimPct} className="mt-1.5 h-2.5 bg-muted/40" />
              </div>

              {/* Next unlock countdown */}
              <div className="mt-5 flex flex-col items-center justify-between gap-3 rounded-xl border border-border/50 bg-background/40 p-4 sm:flex-row">
                {status === 'upcoming' ? (
                  <CountdownDisplay
                    label="Vesting starts in"
                    target={vault.startTime}
                    now={now}
                    icon={Hourglass}
                    tone="warning"
                  />
                ) : state.nextUnlockTime ? (
                  <CountdownDisplay
                    label="Next unlock in"
                    target={state.nextUnlockTime}
                    now={now}
                    icon={Clock}
                    tone="primary"
                  />
                ) : (
                  <div className="flex items-center gap-2 text-sm text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    All periods unlocked
                  </div>
                )}
                <WithdrawButton vault={vault} withdrawable={withdrawable} />
              </div>
            </div>
          </Card>

          {/* Rule details */}
          <Card className="border-border/60 bg-card/40 p-6">
            <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">The rule</h2>
            <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Detail icon={Droplets} label="Amount per period" value={formatToken(vault.amountPerPeriod, vault.token)} />
              <Detail icon={Clock} label="Period length" value={formatDuration(vault.periodSeconds)} />
              <Detail icon={Hash} label="Number of periods" value={String(vault.numPeriods)} />
              <Detail icon={Calendar} label="Total deposit" value={formatToken(vault.totalDeposited, vault.token)} />
              <Detail icon={Calendar} label="Start date" value={new Date(vault.startTime * 1000).toLocaleString()} />
              <Detail icon={Calendar} label="End date" value={new Date(state.endTime * 1000).toLocaleString()} />
              <Detail icon={User} label="Owner" value={shortAddress(vault.owner, 6)} mono />
              <Detail icon={User} label="Recipient" value={shortAddress(vault.recipient, 6)} mono />
            </div>
          </Card>

          {/* Schedule visualization */}
          <ScheduleTimeline vault={vault} now={now} />

          {/* Transaction history */}
          <TransactionHistory events={vault.events} token={vault.token} />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <WithdrawPanel vault={vault} withdrawable={withdrawable} now={now} />
          <ImmutabilityPanel />
          <RiskPanel />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: 'upcoming' | 'active' | 'complete' }) {
  const map = {
    upcoming: { label: 'Upcoming', className: 'border-warning/30 bg-warning/10 text-warning', icon: Hourglass },
    active: { label: 'Active', className: 'border-primary/30 bg-primary/10 text-primary', icon: Clock },
    complete: { label: 'Complete', className: 'border-success/30 bg-success/10 text-success', icon: CheckCircle2 },
  };
  const s = map[status];
  return (
    <Badge variant="outline" className={cn('gap-1.5 self-start', s.className)}>
      <s.icon className="h-3.5 w-3.5" />
      {s.label}
    </Badge>
  );
}

function CountdownDisplay({
  label,
  target,
  now,
  icon: Icon,
  tone,
}: {
  label: string;
  target: number;
  now: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: 'primary' | 'warning';
}) {
  const toneClass = tone === 'primary' ? 'text-primary' : 'text-warning';
  return (
    <div className="flex items-center gap-3">
      <Icon className={cn('h-5 w-5', toneClass)} />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn('font-mono text-lg font-bold tabular-nums', toneClass)}>
          {formatCountdown(target, now)}
        </p>
      </div>
    </div>
  );
}

function WithdrawButton({ vault, withdrawable }: { vault: Vault; withdrawable: bigint }) {
  const [state, setState] = React.useState<'idle' | 'signing' | 'done'>('idle');
  const canClaim = withdrawable > 0n;

  const handle = async () => {
    if (!canClaim) return;
    setState('signing');
    await new Promise((r) => setTimeout(r, 1600));
    setState('done');
    setTimeout(() => setState('idle'), 2500);
  };

  if (state === 'done') {
    return (
      <Button size="sm" className="bg-success text-success-foreground hover:bg-success/90">
        <Check className="h-4 w-4" />
        Claimed
      </Button>
    );
  }

  return (
    <Button
      onClick={handle}
      disabled={!canClaim || state === 'signing'}
      size="sm"
      className={cn(
        canClaim ? 'bg-primary text-primary-foreground hover:bg-primary/90' : ''
      )}
    >
      {state === 'signing' ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Signing…
        </>
      ) : canClaim ? (
        <>
          <Zap className="h-4 w-4" />
          Withdraw {formatToken(withdrawable, vault.token)}
        </>
      ) : (
        <>
          <Clock className="h-4 w-4" />
          Nothing to withdraw
        </>
      )}
    </Button>
  );
}

function Detail({
  icon: Icon,
  label,
  value,
  mono,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className={cn('text-sm font-medium', mono && 'font-mono text-xs')}>{value}</p>
      </div>
    </div>
  );
}

function ScheduleTimeline({ vault, now }: { vault: Vault; now: number }) {
  const { state } = computeWithdrawable(
    { amountPerPeriod: vault.amountPerPeriod, periodSeconds: vault.periodSeconds, numPeriods: vault.numPeriods, startTime: vault.startTime },
    vault.totalWithdrawn,
    now
  );
  const total = vault.numPeriods;
  const elapsed = state.periodsElapsed;
  const bars = Math.min(total, 60);

  return (
    <Card className="border-border/60 bg-card/40 p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Release timeline
        </h2>
        <span className="font-mono text-xs text-muted-foreground">
          {elapsed}/{total}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-1">
        {Array.from({ length: bars }).map((_, i) => {
          const unlocked = i < elapsed;
          const current = i === elapsed;
          return (
            <div
              key={i}
              title={`Period ${i + 1}`}
              className={cn(
                'h-8 w-2.5 rounded-sm transition-all',
                unlocked
                  ? 'bg-gradient-to-t from-primary/60 to-primary'
                  : current
                  ? 'bg-primary/20 ring-1 ring-primary/40'
                  : 'bg-muted/40'
              )}
            />
          );
        })}
        {total > bars && (
          <span className="self-center pl-1 text-xs text-muted-foreground">+{total - bars} more</span>
        )}
      </div>
      <div className="mt-3 flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>{new Date(vault.startTime * 1000).toLocaleDateString()}</span>
        <span>{new Date(state.endTime * 1000).toLocaleDateString()}</span>
      </div>
    </Card>
  );
}

function TransactionHistory({ events, token }: { events: VaultEvent[]; token: TokenInfo }) {
  return (
    <Card className="border-border/60 bg-card/40 p-6">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-primary" />
        <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Transaction history
        </h2>
      </div>
      <div className="mt-4 space-y-2">
        {events.map((e, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-lg border border-border/40 bg-background/40 p-3 transition-colors hover:border-border/70"
          >
            <div
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
                e.type === 'created' ? 'bg-primary/10 ring-1 ring-primary/20' : 'bg-success/10 ring-1 ring-success/20'
              )}
            >
              {e.type === 'created' ? (
                <Lock className="h-4 w-4 text-primary" />
              ) : (
                <Droplets className="h-4 w-4 text-success" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium capitalize">{e.type === 'created' ? 'Vault created' : 'Withdrawal'}</p>
                <span className="font-mono text-xs text-muted-foreground">
                  {formatToken(e.amount, token)}
                </span>
              </div>
              <p className="font-mono text-[11px] text-muted-foreground">
                {new Date(e.timestamp * 1000).toLocaleString()} · {shortAddress(e.signature, 6)}
              </p>
            </div>
            <a
              href={explorerUrl(e.signature)}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </div>
    </Card>
  );
}

function WithdrawPanel({ vault, withdrawable, now }: { vault: Vault; withdrawable: bigint; now: number }) {
  const { state } = computeWithdrawable(
    { amountPerPeriod: vault.amountPerPeriod, periodSeconds: vault.periodSeconds, numPeriods: vault.numPeriods, startTime: vault.startTime },
    vault.totalWithdrawn,
    now
  );
  const canClaim = withdrawable > 0n;

  return (
    <Card className="overflow-hidden border-border/60 bg-card/40">
      <div className="border-b border-border/40 p-5">
        <h2 className="font-display text-sm font-semibold">Withdraw</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Anyone can trigger a withdrawal. Funds always go to the recipient.
        </p>
      </div>
      <div className="space-y-3 p-5">
        <Row label="Withdrawable" value={formatToken(withdrawable, vault.token)} accent={canClaim ? 'text-primary' : 'text-muted-foreground'} />
        <Row label="Unlocked total" value={formatToken(state.unlocked, vault.token)} />
        <Row label="Already claimed" value={formatToken(vault.totalWithdrawn, vault.token)} />
        <Separator className="bg-border/40" />
        <Row label="Remaining locked" value={formatToken(vault.totalDeposited - state.unlocked, vault.token)} />
      </div>
      <div className="p-5 pt-0">
        <WithdrawButton vault={vault} withdrawable={withdrawable} />
      </div>
    </Card>
  );
}

function Row({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('font-mono font-medium', accent)}>{value}</span>
    </div>
  );
}

function ImmutabilityPanel() {
  const [copied, setCopied] = React.useState(false);
  const copy = (text: string) => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };
  return (
    <Card className="overflow-hidden border-success/20 bg-success/5">
      <div className="border-b border-success/20 p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-success" />
          <h2 className="font-display text-sm font-semibold">Verify immutability</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          The program&apos;s upgrade authority has been revoked. The bytecode is frozen forever.
        </p>
      </div>
      <div className="space-y-3 p-5">
        <div>
          <p className="text-xs text-muted-foreground">Program ID</p>
          <button
            onClick={() => copy(UPGRADE_AUTHORITY.programId)}
            className="mt-1 flex w-full items-center justify-between gap-2 rounded-lg border border-border/40 bg-background/40 px-3 py-2 text-left"
          >
            <span className="font-mono text-xs break-all">{UPGRADE_AUTHORITY.programId}</span>
            {copied ? <Check className="h-3.5 w-3.5 shrink-0 text-success" /> : <Copy className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
          </button>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Upgrade authority</p>
          <div className="mt-1 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2">
            <CheckCircle2 className="h-4 w-4 text-success" />
            <span className="text-sm font-medium text-success">Revoked</span>
          </div>
        </div>
        <a href={explorerUrl(PROGRAM_ID)} target="_blank" rel="noreferrer">
          <Button variant="outline" size="sm" className="w-full border-success/30 bg-transparent hover:bg-success/10">
            <ExternalLink className="h-3.5 w-3.5" />
            Verify on Solana Explorer
          </Button>
        </a>
      </div>
    </Card>
  );
}

function RiskPanel() {
  return (
    <Card className="border-warning/20 bg-warning/5 p-5">
      <div className="flex items-center gap-2">
        <AlertCircle className="h-4.5 w-4.5 text-warning" />
        <h2 className="font-display text-sm font-semibold">What this vault cannot do</h2>
      </div>
      <div className="mt-3 space-y-2.5 text-xs text-muted-foreground">
        <RiskItem icon={Lock} text="Schedule cannot be edited or cancelled" />
        <RiskItem icon={KeyRound} text="Lost recipient key means lost funds" />
        <RiskItem icon={Snowflake} text="Token issuer can freeze the vault account" />
        <RiskItem icon={Clock} text="No early withdrawal — for anyone" />
      </div>
    </Card>
  );
}

function RiskItem({ icon: Icon, text }: { icon: React.ComponentType<{ className?: string }>; text: string }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
      <span>{text}</span>
    </div>
  );
}

function NotFound({ address }: { address: string }) {
  return (
    <div className="relative mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <AuroraBackground />
      <div className="relative">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/40">
          <AlertCircle className="h-7 w-7 text-muted-foreground" />
        </div>
        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight">Vault not found</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          We couldn&apos;t find a vault at <span className="font-mono text-xs">{shortAddress(address, 8)}</span>.
        </p>
        <Link href="/vaults" className="mt-6 inline-block">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to vaults
          </Button>
        </Link>
      </div>
    </div>
  );
}
