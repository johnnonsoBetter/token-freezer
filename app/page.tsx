'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Droplets,
  Lock,
  ShieldCheck,
  Clock,
  UserCheck,
  Calculator,
  AlertTriangle,
  KeyRound,
  Snowflake,
  Sparkles,
  Check,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AuroraBackground, GridOverlay } from '@/components/aurora-background';
import { StatsRow } from '@/components/stats-row';
import { VaultCard } from '@/components/vault-card';
import { SEED_VAULTS, UPGRADE_AUTHORITY } from '@/lib/vaults';

export default function Home() {
  return (
    <div className="relative">
      <Hero />
      <StatsSection />
      <HowItWorks />
      <Invariants />
      <FeaturedVaults />
      <RisksSection />
      <CtaSection />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <AuroraBackground />
      <GridOverlay />
      <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6 sm:pt-28 lg:px-8 lg:pt-32">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto inline-flex animate-fade-in items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="text-muted-foreground">Upgrade authority revoked · fully immutable</span>
          </div>

          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight animate-slide-up sm:text-6xl lg:text-7xl" style={{ animationDelay: '60ms' }}>
            Token vesting that
            <br />
            <span className="text-gradient animate-gradient">no one can touch</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-muted-foreground animate-slide-up sm:text-lg" style={{ animationDelay: '120ms' }}>
            Lock SPL tokens into a time-released schedule enforced entirely on-chain.
            No admin keys, no pause button, no early exit — not for you, not for us,
            not for anyone. The rules are set at creation and frozen forever.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 animate-slide-up sm:flex-row" style={{ animationDelay: '180ms' }}>
            <Link href="/create">
              <Button size="lg" className="group w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:w-auto">
                Create a vault
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
            <Link href="/vaults">
              <Button size="lg" variant="outline" className="w-full border-border/80 bg-card/40 hover:bg-accent/40 sm:w-auto">
                <Droplets className="h-4 w-4" />
                Browse vaults
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground animate-fade-in" style={{ animationDelay: '260ms' }}>
            <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-success" /> Authority revoked</span>
            <span className="flex items-center gap-1.5"><Lock className="h-3.5 w-3.5 text-primary" /> No admin keys</span>
            <span className="flex items-center gap-1.5"><Calculator className="h-3.5 w-3.5 text-primary" /> Checked math</span>
            <span className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-primary" /> On-chain clock</span>
          </div>
        </div>

        <HeroVisual />
      </div>
    </section>
  );
}

function HeroVisual() {
  const now = Math.floor(Date.now() / 1000);
  const periods = 30;
  const elapsed = 12;
  return (
    <div className="mx-auto mt-16 max-w-4xl animate-scale-in" style={{ animationDelay: '300ms' }}>
      <div className="relative rounded-2xl border border-border/60 bg-card/40 p-1.5 backdrop-blur-xl glow-soft">
        <div className="rounded-xl border border-border/40 bg-background/60 p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/30">
                <Droplets className="h-4.5 w-4.5 text-primary" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold">USDC · Daily · 30 periods</p>
                <p className="font-mono text-[11px] text-muted-foreground">1.00 USDC / day</p>
              </div>
            </div>
            <Badge variant="outline" className="gap-1.5 border-primary/30 bg-primary/10 text-primary">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-primary/60" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              Active
            </Badge>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Unlocked · {elapsed} of {periods}</span>
              <span className="font-mono text-primary">40%</span>
            </div>
            <div className="mt-2 flex gap-1">
              {Array.from({ length: periods }).map((_, i) => (
                <div
                  key={i}
                  className={`h-7 flex-1 rounded-sm transition-all ${
                    i < elapsed
                      ? 'bg-gradient-to-t from-primary/60 to-primary'
                      : i === elapsed
                      ? 'bg-primary/20 ring-1 ring-primary/40'
                      : 'bg-muted/40'
                  }`}
                  style={{ animationDelay: `${i * 30}ms` }}
                />
              ))}
            </div>
            <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground">
              <span>Day 1</span>
              <span>Day 30</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border/40 pt-4">
            <Metric label="Deposited" value="30.00" suffix="USDC" />
            <Metric label="Claimed" value="12.00" suffix="USDC" accent="text-success" />
            <Metric label="Withdrawable" value="1.00" suffix="USDC" accent="text-primary" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, suffix, accent }: { label: string; value: string; suffix: string; accent?: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`mt-0.5 font-mono text-sm font-semibold ${accent ?? ''}`}>
        {value} <span className="text-muted-foreground">{suffix}</span>
      </p>
    </div>
  );
}

function StatsSection() {
  return (
    <section className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <StatsRow />
    </section>
  );
}

const STEPS = [
  {
    icon: Droplets,
    title: 'Deposit tokens',
    desc: 'Choose a supported SPL token, set an amount per period, and fund the vault. The deposit is exact — no leftovers.',
  },
  {
    icon: Lock,
    title: 'Lock the schedule',
    desc: 'The release rule is written to the vault account at creation. No instruction in the program can modify it afterward.',
  },
  {
    icon: Clock,
    title: 'Time releases funds',
    desc: 'The on-chain clock governs unlocks. As each period passes, more becomes claimable — automatically, trustlessly.',
  },
  {
    icon: UserCheck,
    title: 'Anyone can claim',
    desc: 'Withdrawal is permissionless — any signer can crank it — but funds always flow to the fixed recipient. Never anywhere else.',
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <SectionHeader
        eyebrow="How it works"
        title="Four steps, then nothing to do but wait"
        subtitle="Once a vault is created, the schedule is frozen. There is no management interface — by design."
      />
      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((s, i) => (
          <div
            key={s.title}
            className="group relative overflow-hidden rounded-xl border border-border/60 bg-card/30 p-5 transition-all hover:border-primary/30 hover:bg-card/50 animate-slide-up"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <div className="absolute right-3 top-3 font-mono text-xs text-muted-foreground/40">
              0{i + 1}
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/30">
              <s.icon className="h-5 w-5 text-primary" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold">{s.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{s.desc}</p>
            {i < STEPS.length - 1 && (
              <ArrowRight className="absolute -right-2 top-1/2 hidden h-5 w-5 -translate-y-1/2 text-border lg:block" />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

const INVARIANTS = [
  { icon: Lock, text: 'No instruction modifies schedule fields after creation — no setters, no admin, no pause.' },
  { icon: UserCheck, text: 'Funds can only ever reach the recipient fixed at creation. Never redirected.' },
  { icon: Calculator, text: 'total_withdrawn never exceeds total_deposited. All arithmetic is checked.' },
  { icon: Droplets, text: 'Deposit is exactly amount × periods. No leftover tokens sit in the vault.' },
  { icon: ShieldCheck, text: 'Upgrade authority is revoked after deploy. The bytecode itself is frozen.' },
  { icon: Clock, text: 'Unlocks use Solana\'s on-chain Clock only. No oracle, no off-chain trigger.' },
];

function Invariants() {
  return (
    <section className="relative border-y border-border/40 bg-card/20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="The invariants"
          title="Guarantees enforced by the program"
          subtitle="These are not promises or policies. They are constraints baked into the code — and the code cannot be changed."
        />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {INVARIANTS.map((inv, i) => (
            <div
              key={i}
              className="flex gap-3.5 rounded-xl border border-border/50 bg-background/40 p-4 animate-slide-up"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-success/10 ring-1 ring-success/20">
                <Check className="h-4 w-4 text-success" />
              </div>
              <div>
                <p className="text-sm leading-relaxed">{inv.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-xl border border-success/20 bg-success/5 p-5 sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/15 ring-1 ring-success/30">
              <ShieldCheck className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="font-display text-sm font-semibold">Program upgrade authority: revoked</p>
              <p className="font-mono text-xs text-muted-foreground">{UPGRADE_AUTHORITY.programId}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" className="border-success/30 bg-transparent hover:bg-success/10">
            <ExternalLink className="h-3.5 w-3.5" />
            Verify on explorer
          </Button>
        </div>
      </div>
    </section>
  );
}

function FeaturedVaults() {
  return (
    <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between gap-4">
        <SectionHeader
          eyebrow="Live vaults"
          title="Recently created"
          subtitle="A sample of vaults on the program right now."
          align="left"
        />
        <Link href="/vaults" className="hidden shrink-0 sm:block">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
            View all
            <ArrowRight className="h-4 w-4" />
          </Button>
        </Link>
      </div>
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SEED_VAULTS.slice(0, 3).map((v, i) => (
          <VaultCard key={v.address} vault={v} index={i} />
        ))}
      </div>
    </section>
  );
}

const RISKS = [
  {
    icon: KeyRound,
    title: 'Lost recipient key',
    desc: 'If the recipient loses access to their wallet, unclaimed funds are stranded forever. The program cannot redirect them.',
  },
  {
    icon: Snowflake,
    title: 'Frozen tokens',
    desc: 'A mint\'s freeze authority can freeze the vault\'s token account. The program operates below the SPL freeze layer and cannot override it.',
  },
  {
    icon: AlertTriangle,
    title: 'No early exit',
    desc: 'There is no way to cancel, accelerate, or withdraw early — for anyone. Choose your schedule carefully before creating a vault.',
  },
];

function RisksSection() {
  return (
    <section id="risks" className="relative border-t border-border/40 bg-card/20">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Risks you should understand"
          title="The cost of immutability"
          subtitle="These constraints are features, not bugs. They are what makes the guarantee credible."
        />
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {RISKS.map((r, i) => (
            <div
              key={r.title}
              className="rounded-xl border border-warning/20 bg-warning/5 p-5 animate-slide-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-warning/10 ring-1 ring-warning/25">
                <r.icon className="h-5 w-5 text-warning" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold">{r.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{r.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CtaSection() {
  return (
    <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/10 via-card/40 to-card/20 p-8 text-center sm:p-12">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-10" />
        <div className="relative">
          <h2 className="font-display text-2xl font-bold tracking-tight sm:text-4xl">
            Ready to lock it in?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
            Create a vault in under a minute. Connect a wallet, pick a token,
            define the schedule, and sign. That&apos;s the last decision anyone
            gets to make about it.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/create">
              <Button size="lg" className="group w-full bg-primary text-primary-foreground hover:bg-primary/90 sm:w-auto">
                Create a vault
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Button>
            </Link>
            <Link href="/vaults">
              <Button size="lg" variant="outline" className="w-full border-border/80 bg-transparent hover:bg-accent/40 sm:w-auto">
                View my vaults
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'center',
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
}) {
  return (
    <div className={align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      <p className="text-xs font-medium uppercase tracking-widest text-primary">{eyebrow}</p>
      <h2 className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      {subtitle && <p className="mt-3 text-sm text-muted-foreground sm:text-base">{subtitle}</p>}
    </div>
  );
}
