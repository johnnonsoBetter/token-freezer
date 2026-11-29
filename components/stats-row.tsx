'use client';

import * as React from 'react';
import { TrendingUp, Lock, Users, Droplets } from 'lucide-react';
import { PLATFORM_STATS } from '@/lib/vaults';

function useCountUp(target: number, duration = 1400) {
  const [value, setValue] = React.useState(0);
  React.useEffect(() => {
    let raf: number;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.floor(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

const STATS = [
  { label: 'Total locked', value: PLATFORM_STATS.totalLockedUsd, prefix: '$', icon: Lock },
  { label: 'Total claimed', value: PLATFORM_STATS.totalClaimedUsd, prefix: '$', icon: TrendingUp },
  { label: 'Active vaults', value: PLATFORM_STATS.totalVaults, prefix: '', icon: Droplets },
  { label: 'Recipients', value: PLATFORM_STATS.activeRecipients, prefix: '', icon: Users },
];

export function StatsRow() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
      {STATS.map((s, i) => (
        <StatCard key={s.label} stat={s} index={i} />
      ))}
    </div>
  );
}

function StatCard({
  stat,
  index,
}: {
  stat: { label: string; value: number; prefix: string; icon: React.ComponentType<{ className?: string }> };
  index: number;
}) {
  const animated = useCountUp(stat.value);
  const Icon = stat.icon;
  return (
    <div
      className="group relative overflow-hidden rounded-xl border border-border/60 bg-card/40 p-4 transition-all hover:border-primary/30 hover:bg-card/60 animate-slide-up"
      style={{ animationDelay: `${index * 80}ms` }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{stat.label}</span>
        <Icon className="h-4 w-4 text-primary/70" />
      </div>
      <p className="mt-2 font-display text-xl font-bold tracking-tight sm:text-2xl">
        {stat.prefix}{formatCompact(animated)}
      </p>
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
    </div>
  );
}
