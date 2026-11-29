export interface TokenInfo {
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
  logoUrl?: string;
}

export const SUPPORTED_TOKENS: TokenInfo[] = [
  {
    symbol: 'USDC',
    name: 'USD Coin',
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    decimals: 6,
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkYqMcg4nF2p7Q9pN',
    decimals: 6,
  },
];

export function tokenByMint(mint: string): TokenInfo | undefined {
  return SUPPORTED_TOKENS.find((t) => t.mint === mint);
}

export function tokenBySymbol(symbol: string): TokenInfo | undefined {
  return SUPPORTED_TOKENS.find(
    (t) => t.symbol.toLowerCase() === symbol.toLowerCase()
  );
}

export function toBaseUnits(human: string, decimals: number): bigint {
  const trimmed = human.trim();
  if (!trimmed) return 0n;
  const [whole, frac = ''] = trimmed.split('.');
  const paddedFrac = (frac + '0'.repeat(decimals)).slice(0, decimals);
  const negative = whole.startsWith('-');
  const wholeClean = whole.replace(/^-/, '');
  if (!/^\d*$/.test(wholeClean) || !/^\d*$/.test(paddedFrac)) return 0n;
  const base = BigInt(wholeClean || '0') * 10n ** BigInt(decimals) + BigInt(paddedFrac || '0');
  return negative ? -base : base;
}

export function fromBaseUnits(base: bigint, decimals: number): string {
  const negative = base < 0n;
  const abs = negative ? -base : base;
  const divisor = 10n ** BigInt(decimals);
  const whole = abs / divisor;
  const frac = abs % divisor;
  if (frac === 0n) {
    return negative ? `-${whole.toString()}` : whole.toString();
  }
  const fracStr = frac.toString().padStart(decimals, '0').replace(/0+$/, '');
  return negative ? `-${whole.toString()}.${fracStr}` : `${whole.toString()}.${fracStr}`;
}

export function formatToken(base: bigint, token: TokenInfo): string {
  const human = fromBaseUnits(base, token.decimals);
  const [whole, frac = ''] = human.split('.');
  const wholeFormatted = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const trimmedFrac = (frac + '000').slice(0, 2);
  return `${wholeFormatted}.${trimmedFrac} ${token.symbol}`;
}

export function formatTokenAmount(base: bigint, decimals: number, maxFrac = 2): string {
  const human = fromBaseUnits(base, decimals);
  const [whole, frac = ''] = human.split('.');
  const wholeFormatted = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (!frac) return wholeFormatted;
  const trimmedFrac = frac.slice(0, maxFrac).replace(/0+$/, '');
  return trimmedFrac ? `${wholeFormatted}.${trimmedFrac}` : wholeFormatted;
}

export function shortAddress(addr: string, chars = 4): string {
  if (!addr || addr.length <= chars * 2 + 1) return addr;
  return `${addr.slice(0, chars)}…${addr.slice(-chars)}`;
}

export function explorerUrl(address: string, cluster = 'mainnet-beta'): string {
  const base = 'https://explorer.solana.com';
  if (cluster === 'mainnet-beta') return `${base}/address/${address}`;
  return `${base}/address/${address}?cluster=${cluster}`;
}
