import { SUPPORTED_TOKENS, type TokenInfo } from './token';
import { computeWithdrawable, SECONDS_PER_DAY, SECONDS_PER_HOUR, SECONDS_PER_MONTH, SECONDS_PER_WEEK } from './schedule';

export const PROGRAM_ID = 'Dr1pV4uLt5x7QmN9PqR2sK8WfYzBcEaHgJjT6oL3vSd';
export const CLUSTER = 'mainnet-beta';

export interface VaultEvent {
  type: 'created' | 'withdraw';
  amount: bigint;
  timestamp: number;
  signature: string;
}

export interface Vault {
  address: string;
  owner: string;
  recipient: string;
  mint: string;
  vaultId: number;
  amountPerPeriod: bigint;
  periodSeconds: number;
  numPeriods: number;
  startTime: number;
  totalDeposited: bigint;
  totalWithdrawn: bigint;
  bump: number;
  token: TokenInfo;
  createdAt: number;
  events: VaultEvent[];
}

export const DEMO_WALLET = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA3Qa4J3xQ9Yqgp';

const NOW = Math.floor(Date.now() / 1000);

function makeEvents(vault: Omit<Vault, 'events' | 'token'>): VaultEvent[] {
  const events: VaultEvent[] = [];
  events.push({
    type: 'created',
    amount: vault.totalDeposited,
    timestamp: vault.createdAt,
    signature: '5KJ' + vault.address.slice(0, 6) + 'xQ9Vt' + Math.random().toString(36).slice(2, 10),
  });
  const { state } = computeWithdrawable(
    {
      amountPerPeriod: vault.amountPerPeriod,
      periodSeconds: vault.periodSeconds,
      numPeriods: vault.numPeriods,
      startTime: vault.startTime,
    },
    vault.totalWithdrawn,
    NOW
  );
  const periodsToClaim = Math.min(state.periodsElapsed, vault.numPeriods);
  // simulate a handful of real withdrawals
  const claims = Math.max(0, Math.min(periodsToClaim, 5));
  for (let i = 0; i < claims; i++) {
    const ts = vault.startTime + (i + 1) * vault.periodSeconds;
    if (ts > NOW) break;
    events.push({
      type: 'withdraw',
      amount: vault.amountPerPeriod,
      timestamp: ts + Math.floor(Math.random() * 3600),
      signature: '3Hz' + Math.random().toString(36).slice(2, 14) + 'pRt',
    });
  }
  return events.sort((a, b) => b.timestamp - a.timestamp);
}

function vault(
  partial: Omit<Vault, 'token' | 'events' | 'createdAt' | 'totalDeposited' | 'bump'> & {
    totalDeposited?: bigint;
    createdAt?: number;
    bump?: number;
  }
): Vault {
  const total = partial.totalDeposited ?? partial.amountPerPeriod * BigInt(partial.numPeriods);
  const token = SUPPORTED_TOKENS.find((t) => t.mint === partial.mint) ?? SUPPORTED_TOKENS[0];
  const base: Omit<Vault, 'events' | 'token'> = {
    ...partial,
    bump: partial.bump ?? 254,
    totalDeposited: total,
    createdAt: partial.createdAt ?? partial.startTime - 60,
  };
  return { ...base, token, events: makeEvents(base) };
}

const USDC = SUPPORTED_TOKENS[0].mint;
const USDT = SUPPORTED_TOKENS[1].mint;

export const SEED_VAULTS: Vault[] = [
  vault({
    address: 'DriP8kQmN3vFzB4aLpR7sWtYuHeJcVdXg2bQ9fT5nSw1',
    owner: DEMO_WALLET,
    recipient: DEMO_WALLET,
    mint: USDC,
    vaultId: 1,
    amountPerPeriod: 1_000_000n, // 1 USDC
    periodSeconds: SECONDS_PER_DAY,
    numPeriods: 30,
    startTime: NOW - 12 * SECONDS_PER_DAY,
    totalWithdrawn: 12_000_000n,
  }),
  vault({
    address: 'DriP2bFqR9sN4vKpLm8xWtYuJcHdXgVfB3aQ7wT5nSe2',
    owner: DEMO_WALLET,
    recipient: '9wBsT3fQkM6nLpVxRjH8cYaUdKfG2sN5vBmQ7xR1tHj',
    mint: USDC,
    vaultId: 2,
    amountPerPeriod: 5_000_000n, // 5 USDC
    periodSeconds: SECONDS_PER_HOUR,
    numPeriods: 168, // 1 week of hourly
    startTime: NOW - 3 * SECONDS_PER_DAY,
    totalWithdrawn: 72_000_000n, // ~14.4 USDC
  }),
  vault({
    address: 'DriP5xLm8kQnF2vRpB7sWtYuJcHdXgVfB3aQ9wT4nSe3',
    owner: '9wBsT3fQkM6nLpVxRjH8cYaUdKfG2sN5vBmQ7xR1tHj',
    recipient: DEMO_WALLET,
    mint: USDT,
    vaultId: 1,
    amountPerPeriod: 250_000_000n, // 250 USDT
    periodSeconds: SECONDS_PER_MONTH,
    numPeriods: 24, // 2 years
    startTime: NOW - 4 * SECONDS_PER_MONTH,
    totalWithdrawn: 1_000_000_000n, // 1000 USDT
  }),
  vault({
    address: 'DriP1aVpB7sWtYuJcHdXgF2vRm8kQnLqB3aQ9wT4nSe4',
    owner: DEMO_WALLET,
    recipient: DEMO_WALLET,
    mint: USDC,
    vaultId: 3,
    amountPerPeriod: 10_000_000n, // 10 USDC
    periodSeconds: SECONDS_PER_WEEK,
    numPeriods: 52, // 1 year
    startTime: NOW + 2 * SECONDS_PER_DAY, // starts in future
    totalWithdrawn: 0n,
  }),
  vault({
    address: 'DriP3kQnF2vRpB7sWtYuJcHdXgVfB9aLm8xQ4wT5nSe5',
    owner: DEMO_WALLET,
    recipient: '2fKjN5vBmQ7xR1tHpLcVxRjH8cYaUdKfGsN9wBsT3fQ',
    mint: USDC,
    vaultId: 4,
    amountPerPeriod: 500_000_000n, // 500 USDC
    periodSeconds: SECONDS_PER_DAY,
    numPeriods: 90,
    startTime: NOW - 90 * SECONDS_PER_DAY, // fully unlocked
    totalWithdrawn: 45_000_000_000n, // 45000 USDC (all claimed)
  }),
];

export function getVaultByAddress(address: string): Vault | undefined {
  return SEED_VAULTS.find((v) => v.address === address);
}

export function vaultsForWallet(wallet: string): Vault[] {
  return SEED_VAULTS.filter(
    (v) => v.owner === wallet || v.recipient === wallet
  );
}

export function allVaults(): Vault[] {
  return SEED_VAULTS;
}

export interface UpgradeAuthorityStatus {
  programId: string;
  authority: string | null;
  revoked: boolean;
}

export const UPGRADE_AUTHORITY: UpgradeAuthorityStatus = {
  programId: PROGRAM_ID,
  authority: null,
  revoked: true,
};

// Aggregate stats for the landing page
export const PLATFORM_STATS = {
  totalVaults: 12847,
  totalLockedUsd: 48_920_000,
  totalClaimedUsd: 31_240_000,
  activeRecipients: 6432,
};
