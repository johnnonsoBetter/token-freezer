import {
  Connection,
  PublicKey,
  SystemProgram,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Buffer } from "buffer";
import { PROGRAM_ID } from "./config";

// Anchor discriminators: sha256("global:<ix>")[..8] / sha256("account:Vault")[..8]
const IX_CREATE = Buffer.from("1dedf7d0c1523687", "hex");
const IX_WITHDRAW = Buffer.from("b712469c946da122", "hex");
const ACC_VAULT = Buffer.from("d308e82b02987577", "hex");

export const VAULT_ACCOUNT_SIZE = 161; // 8 discriminator + 153 data
export const BASE_MINT_LEN = 82;

export interface Vault {
  address: PublicKey;
  owner: PublicKey;
  recipient: PublicKey;
  mint: PublicKey;
  vaultId: bigint;
  amountPerPeriod: bigint;
  periodSeconds: bigint;
  numPeriods: bigint;
  startTime: bigint;
  totalDeposited: bigint;
  totalWithdrawn: bigint;
  bump: number;
}

export function vaultPda(owner: PublicKey, vaultId: bigint) {
  const id = Buffer.alloc(8);
  id.writeBigUInt64LE(vaultId);
  return PublicKey.findProgramAddressSync(
    [Buffer.from("vault"), owner.toBuffer(), id],
    PROGRAM_ID
  )[0];
}

export function decodeVault(address: PublicKey, raw: Uint8Array): Vault | null {
  const d = Buffer.from(raw);
  if (d.length !== VAULT_ACCOUNT_SIZE || !d.subarray(0, 8).equals(ACC_VAULT)) return null;
  return {
    address,
    owner: new PublicKey(d.subarray(8, 40)),
    recipient: new PublicKey(d.subarray(40, 72)),
    mint: new PublicKey(d.subarray(72, 104)),
    vaultId: d.readBigUInt64LE(104),
    amountPerPeriod: d.readBigUInt64LE(112),
    periodSeconds: d.readBigInt64LE(120),
    numPeriods: d.readBigUInt64LE(128),
    startTime: d.readBigInt64LE(136),
    totalDeposited: d.readBigUInt64LE(144),
    totalWithdrawn: d.readBigUInt64LE(152),
    bump: d[160],
  };
}

export async function fetchVault(conn: Connection, address: PublicKey) {
  const info = await conn.getAccountInfo(address);
  if (!info || !info.owner.equals(PROGRAM_ID)) return null;
  return decodeVault(address, info.data);
}

/** All vaults where `wallet` is the owner or the recipient. */
export async function fetchVaultsFor(conn: Connection, wallet: PublicKey) {
  const query = (offset: number) =>
    conn.getProgramAccounts(PROGRAM_ID, {
      filters: [
        { dataSize: VAULT_ACCOUNT_SIZE },
        { memcmp: { offset, bytes: wallet.toBase58() } },
      ],
    });
  const [asOwner, asRecipient] = await Promise.all([query(8), query(40)]);
  const seen = new Map<string, Vault>();
  for (const { pubkey, account } of [...asOwner, ...asRecipient]) {
    const v = decodeVault(pubkey, account.data);
    if (v) seen.set(pubkey.toBase58(), v);
  }
  return [...seen.values()].sort((a, b) => Number(b.startTime - a.startTime));
}

export async function mintInfo(conn: Connection, mint: PublicKey) {
  const info = await conn.getAccountInfo(mint);
  if (!info) throw new Error("Mint not found on this cluster");
  const tokenProgram = info.owner;
  if (!tokenProgram.equals(TOKEN_PROGRAM_ID) && !tokenProgram.equals(TOKEN_2022_PROGRAM_ID))
    throw new Error("Address is not an SPL token mint");
  if (info.data.length < BASE_MINT_LEN) throw new Error("Malformed mint account");
  const decimals = info.data[44];
  return {
    tokenProgram,
    decimals,
    hasExtensions: info.data.length !== BASE_MINT_LEN,
  };
}

const u64 = (v: bigint) => {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(v);
  return b;
};
const i64 = (v: bigint) => {
  const b = Buffer.alloc(8);
  b.writeBigInt64LE(v);
  return b;
};

export function createVaultIx(p: {
  owner: PublicKey;
  mint: PublicKey;
  tokenProgram: PublicKey;
  vaultId: bigint;
  recipient: PublicKey;
  amountPerPeriod: bigint;
  periodSeconds: bigint;
  numPeriods: bigint;
  startTime: bigint;
}) {
  const vault = vaultPda(p.owner, p.vaultId);
  const data = Buffer.concat([
    IX_CREATE,
    u64(p.vaultId),
    p.recipient.toBuffer(),
    u64(p.amountPerPeriod),
    i64(p.periodSeconds),
    u64(p.numPeriods),
    i64(p.startTime),
  ]);
  const ix = new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: p.owner, isSigner: true, isWritable: true },
      { pubkey: p.mint, isSigner: false, isWritable: false },
      {
        pubkey: getAssociatedTokenAddressSync(p.mint, p.owner, false, p.tokenProgram),
        isSigner: false,
        isWritable: true,
      },
      { pubkey: vault, isSigner: false, isWritable: true },
      {
        pubkey: getAssociatedTokenAddressSync(p.mint, vault, true, p.tokenProgram),
        isSigner: false,
        isWritable: true,
      },
      { pubkey: p.tokenProgram, isSigner: false, isWritable: false },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });
  return { ix, vault };
}

export function withdrawIx(caller: PublicKey, v: Vault, tokenProgram: PublicKey) {
  return new TransactionInstruction({
    programId: PROGRAM_ID,
    keys: [
      { pubkey: caller, isSigner: true, isWritable: true },
      { pubkey: v.address, isSigner: false, isWritable: true },
      { pubkey: v.recipient, isSigner: false, isWritable: false },
      { pubkey: v.mint, isSigner: false, isWritable: false },
      {
        pubkey: getAssociatedTokenAddressSync(v.mint, v.address, true, tokenProgram),
        isSigner: false,
        isWritable: true,
      },
      {
        pubkey: getAssociatedTokenAddressSync(v.mint, v.recipient, true, tokenProgram),
        isSigner: false,
        isWritable: true,
      },
      { pubkey: tokenProgram, isSigner: false, isWritable: false },
      { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data: IX_WITHDRAW,
  });
}

export type UpgradeStatus =
  | { state: "missing" }
  | { state: "revoked" }
  | { state: "upgradeable"; authority: PublicKey };

/** Reads the BPF upgradeable loader accounts to report whether the program can still be changed. */
export async function upgradeStatus(conn: Connection): Promise<UpgradeStatus> {
  const prog = await conn.getAccountInfo(PROGRAM_ID);
  if (!prog) return { state: "missing" };
  if (prog.data.length < 36) return { state: "revoked" }; // non-upgradeable loader
  const programData = new PublicKey(prog.data.subarray(4, 36));
  const pd = await conn.getAccountInfo(programData, { dataSlice: { offset: 0, length: 45 } });
  if (!pd) return { state: "missing" };
  const hasAuthority = pd.data[12] === 1;
  return hasAuthority
    ? { state: "upgradeable", authority: new PublicKey(pd.data.subarray(13, 45)) }
    : { state: "revoked" };
}
