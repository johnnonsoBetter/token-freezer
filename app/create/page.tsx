'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  Lock,
  AlertTriangle,
  KeyRound,
  Snowflake,
  ShieldCheck,
  ExternalLink,
  Copy,
  Calendar,
  User,
  Clock,
  Droplets,
  Loader2,
  PartyPopper,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { AuroraBackground } from '@/components/aurora-background';
import { useWallet } from '@/components/providers/wallet-provider';
import { SUPPORTED_TOKENS, toBaseUnits, fromBaseUnits, formatToken, shortAddress, type TokenInfo } from '@/lib/token';
import {
  PERIOD_PRESETS,
  SECONDS_PER_DAY,
  SECONDS_PER_HOUR,
  SECONDS_PER_MONTH,
  SECONDS_PER_WEEK,
  computeSchedule,
  formatDuration,
  periodPresetFromSeconds,
  formatCountdown,
  type PeriodPreset,
} from '@/lib/schedule';
import { cn } from '@/lib/utils';

const CONFIRM_PHRASE = 'I understand this cannot be changed or cancelled';

export default function CreateVaultPage() {
  const { connected, address, connecting, connect } = useWallet();

  if (!connected) {
    return (
      <div className="relative mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <AuroraBackground />
        <div className="relative">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/30">
            <Lock className="h-7 w-7 text-primary" />
          </div>
          <h1 className="mt-6 font-display text-2xl font-bold tracking-tight sm:text-3xl">
            Connect a wallet to create a vault
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            You&apos;ll need a Solana wallet to deposit tokens and sign the
            creation transaction.
          </p>
          <Button
            onClick={connect}
            size="lg"
            disabled={connecting}
            className="mt-6 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {connecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Connecting…
              </>
            ) : (
              <>
                <Droplets className="h-4 w-4" />
                Connect wallet
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return <CreateForm ownerAddress={address!} />;
}

function CreateForm({ ownerAddress }: { ownerAddress: string }) {
  const [token, setToken] = useState<TokenInfo>(SUPPORTED_TOKENS[0]);
  const [balance] = useState<bigint>(150_000_000n); // 150 USDC demo balance
  const [amountInput, setAmountInput] = useState('1.0');
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('day');
  const [customSeconds, setCustomSeconds] = useState('3600');
  const [numPeriods, setNumPeriods] = useState('30');
  const [recipient, setRecipient] = useState(ownerAddress);
  const [selfRecipient, setSelfRecipient] = useState(true);
  const [startMode, setStartMode] = useState<'now' | 'future'>('now');
  const [startFuture, setStartFuture] = useState(() => {
    const d = new Date(Date.now() + 60 * 60 * 1000);
    return d.toISOString().slice(0, 16);
  });
  const [acknowledged, setAcknowledged] = useState(false);
  const [typedConfirm, setTypedConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const now = Math.floor(Date.now() / 1000);

  const periodSeconds = useMemo(() => {
    if (periodPreset === 'custom') {
      const v = parseInt(customSeconds, 10);
      return Number.isFinite(v) && v > 0 ? v : 0;
    }
    return PERIOD_PRESETS.find((p) => p.id === periodPreset)?.seconds ?? 0;
  }, [periodPreset, customSeconds]);

  const amountBase = useMemo(
    () => toBaseUnits(amountInput, token.decimals),
    [amountInput, token]
  );

  const periods = useMemo(() => {
    const v = parseInt(numPeriods, 10);
    return Number.isFinite(v) && v > 0 ? v : 0;
  }, [numPeriods]);

  const startTime = useMemo(() => {
    if (startMode === 'now') return now;
    const t = Math.floor(new Date(startFuture).getTime() / 1000);
    return Number.isFinite(t) ? t : now;
  }, [startMode, startFuture, now]);

  const totalDeposit = useMemo(
    () => amountBase * BigInt(periods),
    [amountBase, periods]
  );

  const schedule = useMemo(
    () => computeSchedule(
      { amountPerPeriod: amountBase, periodSeconds, numPeriods: periods, startTime },
      now
    ),
    [amountBase, periodSeconds, periods, startTime, now]
  );

  const valid = useMemo(() => {
    return (
      amountBase > 0n &&
      periodSeconds > 0 &&
      periods > 0 &&
      startTime >= now &&
      totalDeposit > 0n &&
      recipient.length > 32 &&
      totalDeposit <= balance &&
      acknowledged &&
      typedConfirm.trim().toLowerCase() === CONFIRM_PHRASE.toLowerCase()
    );
  }, [amountBase, periodSeconds, periods, startTime, totalDeposit, recipient, balance, acknowledged, typedConfirm, now]);

  const handleSubmit = async () => {
    if (!valid) return;
    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1800));
    const fakeAddress = 'DriP' + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 14);
    setSubmitting(false);
    setSuccess(fakeAddress);
  };

  if (success) {
    return <SuccessState vaultAddress={success} token={token} total={totalDeposit} />;
  }

  const balanceFmt = formatToken(balance, token);
  const totalFmt = formatToken(totalDeposit, token);
  const amountFmt = formatToken(amountBase, token);

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">Create a vault</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Define a release schedule and lock tokens into it. Once confirmed on-chain, the schedule is permanent.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          {/* Token selection */}
          <Card className="border-border/60 bg-card/40 p-5">
            <SectionLabel icon={Droplets} label="Token" />
            <div className="mt-3 grid grid-cols-2 gap-3">
              {SUPPORTED_TOKENS.map((t) => (
                <button
                  key={t.mint}
                  onClick={() => setToken(t)}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border p-3 text-left transition-all',
                    token.mint === t.mint
                      ? 'border-primary/50 bg-primary/10 ring-1 ring-primary/30'
                      : 'border-border/60 bg-background/40 hover:border-border hover:bg-accent/30'
                  )}
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-xs font-bold ring-1 ring-primary/30">
                    {t.symbol.slice(0, 2)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display text-sm font-semibold">{t.symbol}</p>
                    <p className="truncate text-xs text-muted-foreground">{t.name}</p>
                  </div>
                  {token.mint === t.mint && <Check className="ml-auto h-4 w-4 text-primary" />}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-lg border border-border/40 bg-background/40 px-3 py-2 text-xs">
              <span className="text-muted-foreground">Your balance</span>
              <span className="font-mono">{balanceFmt}</span>
            </div>
          </Card>

          {/* Amount per period */}
          <Card className="border-border/60 bg-card/40 p-5">
            <SectionLabel icon={Droplets} label="Amount per period" />
            <div className="mt-3 flex items-center gap-2">
              <Input
                type="text"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="1.0"
                className="font-mono text-base"
              />
              <Badge variant="outline" className="shrink-0 font-mono">{token.symbol}</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {['0.5', '1', '5', '10', '50', '100'].map((q) => (
                <button
                  key={q}
                  onClick={() => setAmountInput(q)}
                  className="rounded-md border border-border/50 px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {q}
                </button>
              ))}
              <button
                onClick={() => setAmountInput(fromBaseUnits(balance / BigInt(periods || 1), token.decimals))}
                className="rounded-md border border-border/50 px-2 py-1 text-xs text-primary transition-colors hover:border-primary/40"
              >
                Max ÷ periods
              </button>
            </div>
          </Card>

          {/* Period */}
          <Card className="border-border/60 bg-card/40 p-5">
            <SectionLabel icon={Clock} label="Release period" />
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PERIOD_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPeriodPreset(p.id)}
                  className={cn(
                    'rounded-lg border px-3 py-2.5 text-sm font-medium transition-all',
                    periodPreset === p.id
                      ? 'border-primary/50 bg-primary/10 text-foreground ring-1 ring-primary/30'
                      : 'border-border/60 bg-background/40 text-muted-foreground hover:text-foreground'
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            {periodPreset === 'custom' && (
              <div className="mt-3 flex items-center gap-2 animate-slide-up">
                <Input
                  type="number"
                  value={customSeconds}
                  onChange={(e) => setCustomSeconds(e.target.value)}
                  className="font-mono"
                  min={1}
                />
                <span className="shrink-0 text-xs text-muted-foreground">seconds</span>
              </div>
            )}
            <p className="mt-2 text-xs text-muted-foreground">
              Each period releases {amountFmt} to the recipient.
            </p>
          </Card>

          {/* Number of periods */}
          <Card className="border-border/60 bg-card/40 p-5">
            <SectionLabel icon={Calendar} label="Number of periods" />
            <Input
              type="number"
              value={numPeriods}
              onChange={(e) => setNumPeriods(e.target.value)}
              min={1}
              className="mt-3 font-mono text-base"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[
                { label: '1 day', v: '1', sec: SECONDS_PER_DAY },
                { label: '1 week', v: '7', sec: SECONDS_PER_DAY },
                { label: '30 days', v: '30', sec: SECONDS_PER_DAY },
                { label: '90 days', v: '90', sec: SECONDS_PER_DAY },
                { label: '1 year', v: '365', sec: SECONDS_PER_DAY },
              ].map((q) => (
                <button
                  key={q.label}
                  onClick={() => { setNumPeriods(q.v); setPeriodPreset(periodPresetFromSeconds(q.sec)); }}
                  className="rounded-md border border-border/50 px-2 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </Card>

          {/* Recipient */}
          <Card className="border-border/60 bg-card/40 p-5">
            <SectionLabel icon={User} label="Recipient" />
            <div className="mt-3 flex items-center gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-border/60 bg-background/40 px-3 py-2 text-xs cursor-pointer">
                <Checkbox
                  checked={selfRecipient}
                  onCheckedChange={(v) => {
                    setSelfRecipient(v === true);
                    if (v) setRecipient(ownerAddress);
                  }}
                />
                Send to me
              </label>
            </div>
            <Input
              value={recipient}
              onChange={(e) => { setRecipient(e.target.value); setSelfRecipient(e.target.value === ownerAddress); }}
              placeholder="Recipient wallet address"
              className="mt-3 font-mono text-sm"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Funds will only ever go to this address. It cannot be changed after creation.
            </p>
          </Card>

          {/* Start time */}
          <Card className="border-border/60 bg-card/40 p-5">
            <SectionLabel icon={Clock} label="Start time" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                onClick={() => setStartMode('now')}
                className={cn(
                  'rounded-lg border px-3 py-2.5 text-sm font-medium transition-all',
                  startMode === 'now'
                    ? 'border-primary/50 bg-primary/10 ring-1 ring-primary/30'
                    : 'border-border/60 bg-background/40 text-muted-foreground hover:text-foreground'
                )}
              >
                Start now
              </button>
              <button
                onClick={() => setStartMode('future')}
                className={cn(
                  'rounded-lg border px-3 py-2.5 text-sm font-medium transition-all',
                  startMode === 'future'
                    ? 'border-primary/50 bg-primary/10 ring-1 ring-primary/30'
                    : 'border-border/60 bg-background/40 text-muted-foreground hover:text-foreground'
                )}
              >
                Schedule for later
              </button>
            </div>
            {startMode === 'future' && (
              <Input
                type="datetime-local"
                value={startFuture}
                onChange={(e) => setStartFuture(e.target.value)}
                className="mt-3 animate-slide-up"
              />
            )}
          </Card>

          {/* Confirmation gate */}
          <Card className="border-warning/30 bg-warning/5 p-5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4.5 w-4.5 text-warning" />
              <h3 className="font-display text-sm font-semibold">Before you confirm</h3>
            </div>
            <div className="mt-4 space-y-3">
              <RiskNote icon={KeyRound} text="If the recipient loses their wallet key, unclaimed funds are lost forever. The program cannot redirect them." />
              <RiskNote icon={Snowflake} text="The token issuer can freeze the vault's token account. The program cannot override a freeze." />
              <RiskNote icon={Lock} text="There is no early exit, no cancellation, and no editing of the schedule — for anyone, ever." />
            </div>
            <Separator className="my-4 bg-warning/20" />
            <label className="flex items-start gap-2.5 cursor-pointer">
              <Checkbox
                checked={acknowledged}
                onCheckedChange={(v) => setAcknowledged(v === true)}
                className="mt-0.5"
              />
              <span className="text-sm">
                I understand this vault is permanent and irreversible.
              </span>
            </label>
            <div className="mt-3">
              <Label className="text-xs text-muted-foreground">
                Type <span className="font-mono text-foreground">&quot;{CONFIRM_PHRASE}&quot;</span> to enable creation
              </Label>
              <Input
                value={typedConfirm}
                onChange={(e) => setTypedConfirm(e.target.value)}
                className="mt-1.5 font-mono text-sm"
                placeholder={CONFIRM_PHRASE}
              />
            </div>
          </Card>
        </div>

        {/* Live preview */}
        <div className="lg:col-span-2">
          <div className="sticky top-24 space-y-4">
            <Card className="overflow-hidden border-border/60 bg-card/40">
              <div className="border-b border-border/40 bg-gradient-to-br from-primary/10 to-transparent p-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-widest text-primary">Live preview</span>
                  <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/10 text-primary">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inset-0 animate-ping rounded-full bg-primary/60" />
                      <span className="relative h-1.5 w-1.5 rounded-full bg-primary" />
                    </span>
                    {token.symbol}
                  </Badge>
                </div>
                <p className="mt-3 font-display text-3xl font-bold tracking-tight">{totalFmt}</p>
                <p className="text-xs text-muted-foreground">total deposit · {periods} periods</p>
              </div>

              <div className="space-y-3 p-5">
                <PreviewRow label="Amount / period" value={amountFmt} />
                <PreviewRow label="Period" value={periodSeconds > 0 ? formatDuration(periodSeconds) : '—'} />
                <PreviewRow label="Periods" value={String(periods || 0)} />
                <PreviewRow label="Start" value={startMode === 'now' ? 'Immediately' : new Date(startTime * 1000).toLocaleString()} />
                <PreviewRow label="End" value={new Date(schedule.endTime * 1000).toLocaleString()} />
                <PreviewRow label="Recipient" value={shortAddress(recipient || '—', 6)} mono />
              </div>

              {periods > 0 && periodSeconds > 0 && amountBase > 0 && (
                <div className="border-t border-border/40 p-5">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">Release timeline</p>
                  <div className="mt-3 space-y-1.5">
                    {Array.from({ length: Math.min(periods, 8) }).map((_, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs">
                        <span className="w-12 shrink-0 font-mono text-muted-foreground">
                          {formatDuration(periodSeconds * (i + 1))}
                        </span>
                        <div className="h-2 flex-1 rounded-full bg-muted/40">
                          <div className="h-full rounded-full bg-gradient-to-r from-primary/50 to-primary" style={{ width: `${((i + 1) / periods) * 100}%` }} />
                        </div>
                        <span className="w-20 shrink-0 text-right font-mono text-muted-foreground">
                          {formatToken(amountBase * BigInt(i + 1), token)}
                        </span>
                      </div>
                    ))}
                    {periods > 8 && (
                      <p className="pt-1 text-center text-xs text-muted-foreground">
                        +{periods - 8} more periods
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="border-t border-border/40 p-5">
                <Button
                  onClick={handleSubmit}
                  disabled={!valid || submitting}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                  size="lg"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Signing transaction…
                    </>
                  ) : !acknowledged || typedConfirm.trim().toLowerCase() !== CONFIRM_PHRASE.toLowerCase() ? (
                    <>
                      <Lock className="h-4 w-4" />
                      Confirm to unlock
                    </>
                  ) : totalDeposit > balance ? (
                    <>
                      <AlertTriangle className="h-4 w-4" />
                      Insufficient balance
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      Create vault · {totalFmt}
                    </>
                  )}
                </Button>
                {!valid && acknowledged && typedConfirm && (
                  <p className="mt-2 text-center text-xs text-muted-foreground">
                    Check all fields are valid above.
                  </p>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ icon: Icon, label }: { icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <h2 className="font-display text-sm font-semibold">{label}</h2>
    </div>
  );
}

function PreviewRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn('text-right', mono && 'font-mono text-xs')}>{value}</span>
    </div>
  );
}

function RiskNote({ icon: Icon, text }: { icon: React.ComponentType<{ className?: string }>; text: string }) {
  return (
    <div className="flex gap-2.5 text-sm">
      <Icon className="h-4 w-4 shrink-0 text-warning mt-0.5" />
      <span className="text-muted-foreground">{text}</span>
    </div>
  );
}

function SuccessState({ vaultAddress, token, total }: { vaultAddress: string; token: TokenInfo; total: bigint }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(vaultAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };
  return (
    <div className="relative mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center sm:px-6">
      <AuroraBackground />
      <div className="relative animate-scale-in">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-success/20 to-success/5 ring-1 ring-success/40">
          <PartyPopper className="h-7 w-7 text-success" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-bold tracking-tight">Vault created</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Your vault is live on-chain. {formatToken(total, token)} is locked and will release on schedule.
          No one can change it now.
        </p>

        <div className="mt-6 rounded-xl border border-border/60 bg-card/40 p-4 text-left">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Vault address</p>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <p className="font-mono text-xs break-all">{vaultAddress}</p>
            <button onClick={copy} className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground">
              {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href={`/vault/${vaultAddress}`} className="flex-1">
            <Button className="w-full bg-primary text-primary-foreground hover:bg-primary/90" size="lg">
              View vault
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <a href={`https://explorer.solana.com/address/${vaultAddress}`} target="_blank" rel="noreferrer" className="flex-1">
            <Button variant="outline" className="w-full" size="lg">
              <ExternalLink className="h-4 w-4" />
              Explorer
            </Button>
          </a>
        </div>
        <Link href="/create" className="mt-4 inline-block">
          <Button variant="ghost" size="sm" className="text-muted-foreground">
            Create another
          </Button>
        </Link>
      </div>
    </div>
  );
}
