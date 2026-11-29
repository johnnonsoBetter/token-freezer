"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { PublicKey, Transaction } from "@solana/web3.js";
import { getAssociatedTokenAddressSync, getAccount } from "@solana/spl-token";
import ImmutabilityPanel from "@/components/ImmutabilityPanel";
import { USDC_MINT, explorerTx } from "@/lib/config";
import { createVaultIx, mintInfo } from "@/lib/program";
import { endTime, fmtDate, formatUnits, parseUnits, scheduleRows } from "@/lib/schedule";

const PERIODS = [
  { label: "Hour", seconds: 3600 },
  { label: "Day", seconds: 86400 },
  { label: "Week", seconds: 604800 },
  { label: "30 days", seconds: 2592000 },
  { label: "Custom (seconds)", seconds: 0 },
];
const CONFIRM_PHRASE = "LOCK IT";

export default function CreatePage() {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();
  const router = useRouter();

  const [mintStr, setMintStr] = useState(USDC_MINT);
  const [decimals, setDecimals] = useState(6);
  const [amount, setAmount] = useState("1");
  const [preset, setPreset] = useState(86400);
  const [customSecs, setCustomSecs] = useState("60");
  const [numPeriods, setNumPeriods] = useState("30");
  const [recipientStr, setRecipientStr] = useState("");
  const [startMode, setStartMode] = useState<"now" | "later">("now");
  const [startLocal, setStartLocal] = useState("");
  const [ack, setAck] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ sig: string; vault: string } | null>(null);

  const periodSeconds = BigInt(preset === 0 ? Math.max(0, Math.floor(Number(customSecs) || 0)) : preset);
  const amt = parseUnits(amount, decimals);
  const n = /^\d+$/.test(numPeriods) ? BigInt(numPeriods) : null;
  const total = amt !== null && n !== null ? amt * n : null;
  const startUnix = useMemo(() => {
    if (startMode === "now") return BigInt(Math.floor(Date.now() / 1000) + 60); // small buffer so it is never "in the past" on-chain
    const t = Date.parse(startLocal);
    return Number.isNaN(t) ? null : BigInt(Math.floor(t / 1000));
  }, [startMode, startLocal]);

  const recipientKey = useMemo(() => {
    const s = recipientStr.trim() || publicKey?.toBase58();
    if (!s) return null;
    try { return new PublicKey(s); } catch { return null; }
  }, [recipientStr, publicKey]);

  const valid =
    !!publicKey && amt !== null && amt > 0n && n !== null && n > 0n && n <= 10_000n &&
    periodSeconds > 0n && startUnix !== null && recipientKey !== null;
  const rows = valid ? scheduleRows({ amountPerPeriod: amt!, periodSeconds, numPeriods: n!, startTime: startUnix! }) : [];

  async function refreshDecimals(m: string) {
    setMintStr(m);
    try { setDecimals((await mintInfo(connection, new PublicKey(m))).decimals); } catch { /* shown on submit */ }
  }

  async function submit() {
    if (!valid || !publicKey) return;
    setBusy(true); setErr(null);
    try {
      const mint = new PublicKey(mintStr.trim());
      const info = await mintInfo(connection, mint);
      if (info.hasExtensions)
        throw new Error("This token uses Token-2022 extensions (fees, hooks, delegates...). It is not supported.");
      const ownerAta = getAssociatedTokenAddressSync(mint, publicKey, false, info.tokenProgram);
      let bal = 0n;
      try { bal = (await getAccount(connection, ownerAta, "confirmed", info.tokenProgram)).amount; } catch {}
      if (bal < total!) throw new Error(`Insufficient balance: you have ${formatUnits(bal, info.decimals)}, need ${formatUnits(total!, info.decimals)}.`);

      const { ix, vault } = createVaultIx({
        owner: publicKey, mint, tokenProgram: info.tokenProgram,
        vaultId: BigInt(Date.now()), recipient: recipientKey!,
        amountPerPeriod: amt!, periodSeconds, numPeriods: n!, startTime: startUnix!,
      });
      const tx = new Transaction().add(ix);
      const sig = await sendTransaction(tx, connection);
      const latest = await connection.getLatestBlockhash();
      await connection.confirmTransaction({ signature: sig, ...latest }, "confirmed");
      setDone({ sig, vault: vault.toBase58() });
    } catch (e: any) {
      setErr(e?.message ?? String(e));
    } finally { setBusy(false); }
  }

  if (done)
    return (
      <div className="space-y-4">
        <div className="card">
          <h1 className="text-xl font-bold text-emerald-400">Vault created and locked</h1>
          <p className="mt-2 text-sm text-zinc-400">The schedule is now fixed on-chain. Share the vault link with the recipient.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="btn" onClick={() => router.push(`/vault/${done.vault}`)}>Open vault</button>
            <a className="btn-ghost" href={explorerTx(done.sig)} target="_blank" rel="noreferrer">View transaction</a>
          </div>
        </div>
      </div>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Create an immutable drip vault</h1>
        <p className="mt-1 text-sm text-zinc-400">Deposit once. Tokens release on your schedule. Nobody can change it, speed it up, or cancel it.</p>
      </div>

      <div className="card grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Token mint</label>
          <input className="input font-mono" value={mintStr} onChange={(e) => refreshDecimals(e.target.value)} />
          <p className="mt-1 text-xs text-zinc-500">Defaults to USDC. Standard SPL tokens only (no Token-2022 extensions).</p>
        </div>
        <div>
          <label className="label">Amount per period</label>
          <input className="input" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" />
        </div>
        <div>
          <label className="label">Number of periods</label>
          <input className="input" value={numPeriods} onChange={(e) => setNumPeriods(e.target.value)} inputMode="numeric" />
        </div>
        <div>
          <label className="label">Period length</label>
          <select className="input" value={preset} onChange={(e) => setPreset(Number(e.target.value))}>
            {PERIODS.map((p) => <option key={p.label} value={p.seconds}>{p.label}</option>)}
          </select>
          {preset === 0 && <input className="input mt-2" value={customSecs} onChange={(e) => setCustomSecs(e.target.value)} inputMode="numeric" />}
        </div>
        <div>
          <label className="label">Start</label>
          <select className="input" value={startMode} onChange={(e) => setStartMode(e.target.value as any)}>
            <option value="now">Now (first release after one period)</option>
            <option value="later">Pick a date</option>
          </select>
          {startMode === "later" && <input type="datetime-local" className="input mt-2" value={startLocal} onChange={(e) => setStartLocal(e.target.value)} />}
        </div>
        <div className="sm:col-span-2">
          <label className="label">Recipient wallet (permanent)</label>
          <input className="input font-mono" placeholder={publicKey?.toBase58() ?? "Connect wallet, or paste an address"} value={recipientStr} onChange={(e) => setRecipientStr(e.target.value)} />
          <p className="mt-1 text-xs text-zinc-500">Blank = your own wallet. This can never be changed after creation.</p>
          {recipientStr.trim() && !recipientKey && <p className="mt-1 text-xs text-red-400">Not a valid address.</p>}
        </div>
      </div>

      {valid && (
        <div className="card">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <div className="font-semibold">You deposit {formatUnits(total!, decimals)} now</div>
            <div className="text-xs text-zinc-400">Ends {fmtDate(endTime({ amountPerPeriod: amt!, periodSeconds, numPeriods: n!, startTime: startUnix!, totalDeposited: total!, totalWithdrawn: 0n }))}</div>
          </div>
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-zinc-500"><tr><th className="py-1">#</th><th>Unlocks at</th><th className="text-right">Cumulative</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.n} className="border-t border-zinc-800"><td className="py-1">{r.n}</td><td>{fmtDate(r.at)}</td><td className="text-right">{formatUnits(r.cumulative, decimals)}</td></tr>
              ))}
            </tbody>
          </table>
          {Number(n) > rows.length && <p className="mt-2 text-xs text-zinc-500">...and {Number(n) - rows.length} more periods.</p>}
        </div>
      )}

      <div className="card border-amber-700/60 bg-amber-950/20 text-sm">
        <div className="mb-2 font-semibold text-amber-300">Read this. It cannot be undone.</div>
        <ul className="list-disc space-y-1 pl-5 text-zinc-300">
          <li>No early withdrawal, no cancel, no refund, not even for you or us.</li>
          <li>If the recipient wallet's keys are lost, the tokens are lost for good.</li>
          <li>The token issuer (e.g. Circle for USDC) may freeze tokens. This program cannot override that.</li>
          <li>Check the panel below: the rules are only guaranteed if the program's upgrade authority is revoked.</li>
        </ul>
        <label className="mt-3 flex items-start gap-2"><input type="checkbox" className="mt-1" checked={ack} onChange={(e) => setAck(e.target.checked)} /><span>I understand this schedule is permanent and funds cannot be recovered early.</span></label>
        <div className="mt-3">
          <label className="label">Type {CONFIRM_PHRASE} to confirm</label>
          <input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>
      </div>

      {err && <div className="rounded-lg border border-red-800 bg-red-950/40 p-3 text-sm text-red-300">{err}</div>}
      <button className="btn w-full" disabled={!valid || !ack || typed !== CONFIRM_PHRASE || busy} onClick={submit}>
        {!publicKey ? "Connect a wallet first" : busy ? "Creating..." : "Deposit and lock schedule"}
      </button>

      <ImmutabilityPanel />
    </div>
  );
}
