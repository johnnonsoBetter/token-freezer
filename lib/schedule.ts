export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_DAY = 86400;
export const SECONDS_PER_WEEK = 604800;
export const SECONDS_PER_MONTH = 2592000; // 30 days, matches on-chain constant

export type PeriodPreset = 'hour' | 'day' | 'week' | 'month' | 'custom';

export interface PeriodOption {
  id: PeriodPreset;
  label: string;
  seconds: number;
}

export const PERIOD_PRESETS: PeriodOption[] = [
  { id: 'hour', label: 'Hourly', seconds: SECONDS_PER_HOUR },
  { id: 'day', label: 'Daily', seconds: SECONDS_PER_DAY },
  { id: 'week', label: 'Weekly', seconds: SECONDS_PER_WEEK },
  { id: 'month', label: 'Monthly', seconds: SECONDS_PER_MONTH },
];

export interface ScheduleConfig {
  amountPerPeriod: bigint;
  periodSeconds: number;
  numPeriods: number;
  startTime: number;
}

export interface ScheduleState {
  now: number;
  totalDeposited: bigint;
  unlocked: bigint;
  withdrawn: bigint;
  withdrawable: bigint;
  periodsElapsed: number;
  periodsRemaining: number;
  fullyUnlocked: boolean;
  progressPct: number;
  nextUnlockTime: number | null;
  endTime: number;
}

export function computeSchedule(config: ScheduleConfig, now: number): ScheduleState {
  const total = config.amountPerPeriod * BigInt(config.numPeriods);

  if (now < config.startTime) {
    return {
      now,
      totalDeposited: total,
      unlocked: 0n,
      withdrawn: 0n,
      withdrawable: 0n,
      periodsElapsed: 0,
      periodsRemaining: config.numPeriods,
      fullyUnlocked: false,
      progressPct: 0,
      nextUnlockTime: config.startTime,
      endTime: config.startTime + config.periodSeconds * config.numPeriods,
    };
  }

  const elapsed = now - config.startTime;
  const periodsElapsed = Math.min(
    Math.floor(elapsed / config.periodSeconds),
    config.numPeriods
  );
  const unlockedRaw = BigInt(periodsElapsed) * config.amountPerPeriod;
  const unlocked = unlockedRaw < total ? unlockedRaw : total;
  const fullyUnlocked = periodsElapsed >= config.numPeriods;
  const endTime = config.startTime + config.periodSeconds * config.numPeriods;
  const nextUnlockTime = fullyUnlocked
    ? null
    : config.startTime + periodsElapsed * config.periodSeconds + config.periodSeconds;

  return {
    now,
    totalDeposited: total,
    unlocked,
    withdrawn: 0n, // caller overlays actual withdrawn
    withdrawable: 0n, // caller overlays
    periodsElapsed,
    periodsRemaining: config.numPeriods - periodsElapsed,
    fullyUnlocked,
    progressPct: Math.min(100, (periodsElapsed / config.numPeriods) * 100),
    nextUnlockTime,
    endTime,
  };
}

export function computeWithdrawable(
  config: ScheduleConfig,
  withdrawn: bigint,
  now: number
): { state: ScheduleState; withdrawable: bigint } {
  const state = computeSchedule(config, now);
  const withdrawable = state.unlocked - withdrawn;
  return { state: { ...state, withdrawn, withdrawable }, withdrawable };
}

export function formatDuration(seconds: number): string {
  if (seconds < SECONDS_PER_MINUTE) return `${seconds}s`;
  if (seconds < SECONDS_PER_HOUR)
    return `${Math.floor(seconds / SECONDS_PER_MINUTE)}m`;
  if (seconds < SECONDS_PER_DAY)
    return `${Math.floor(seconds / SECONDS_PER_HOUR)}h`;
  if (seconds < SECONDS_PER_WEEK)
    return `${Math.floor(seconds / SECONDS_PER_DAY)}d`;
  if (seconds < SECONDS_PER_MONTH)
    return `${Math.floor(seconds / SECONDS_PER_WEEK)}w`;
  const months = Math.floor(seconds / SECONDS_PER_MONTH);
  return `${months}mo`;
}

export function periodPresetFromSeconds(seconds: number): PeriodPreset {
  const match = PERIOD_PRESETS.find((p) => p.seconds === seconds);
  return match ? match.id : 'custom';
}

export function formatCountdown(target: number, now: number): string {
  const diff = target - now;
  if (diff <= 0) return 'now';
  const d = Math.floor(diff / SECONDS_PER_DAY);
  const h = Math.floor((diff % SECONDS_PER_DAY) / SECONDS_PER_HOUR);
  const m = Math.floor((diff % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const s = Math.floor(diff % SECONDS_PER_MINUTE);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
