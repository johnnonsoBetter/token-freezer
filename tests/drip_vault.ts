import * as anchor from "@coral-xyz/anchor";
import { Program, BN } from "@coral-xyz/anchor";
import {
  Keypair,
  PublicKey,
  SystemProgram,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import {
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
  createMint,
  createAssociatedTokenAccount,
  getAssociatedTokenAddressSync,
  mintTo,
  getAccount,
} from "@solana/spl-token";
import { expect } from "chai";
import { DripVault } from "../target/types/drip_vault";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("drip_vault", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.dripVault as Program<DripVault>;
  const conn = provider.connection;

  const owner = Keypair.generate();
  const recipient = Keypair.generate();
  const stranger = Keypair.generate();
  let mint: PublicKey;
  let ownerAta: PublicKey;
  let nextId = 1;

  const DECIMALS = 6;
  const U = (n: number) => new BN(n * 10 ** DECIMALS);

  const airdrop = async (pk: PublicKey) => {
    const sig = await conn.requestAirdrop(pk, 5 * LAMPORTS_PER_SOL);
    await conn.confirmTransaction(sig, "confirmed");
  };

  const now = async () => {
    const slot = await conn.getSlot();
    return (await conn.getBlockTime(slot)) as number;
  };

  const vaultPda = (id: BN) =>
    PublicKey.findProgramAddressSync(
      [Buffer.from("vault"), owner.publicKey.toBuffer(), id.toArrayLike(Buffer, "le", 8)],
      program.programId
    )[0];

  async function create(opts: {
    amount: BN;
    period: number;
    periods: number;
    startOffset?: number;
    to?: PublicKey;
  }) {
    const id = new BN(nextId++);
    const vault = vaultPda(id);
    const start = (await now()) + (opts.startOffset ?? 0);
    const vaultAta = getAssociatedTokenAddressSync(mint, vault, true);
    await program.methods
      .createVault(
        id,
        opts.to ?? recipient.publicKey,
        opts.amount,
        new BN(opts.period),
        new BN(opts.periods),
        new BN(start)
      )
      .accountsPartial({
        owner: owner.publicKey,
        mint,
        ownerTokenAccount: ownerAta,
        vault,
        vaultTokenAccount: vaultAta,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([owner])
      .rpc();
    return { id, vault, vaultAta, start };
  }

  async function crank(
    vault: PublicKey,
    vaultAta: PublicKey,
    opts: { caller?: Keypair; recipientKey?: PublicKey } = {}
  ) {
    const caller = opts.caller ?? stranger;
    const rec = opts.recipientKey ?? recipient.publicKey;
    return program.methods
      .withdraw()
      .accountsPartial({
        caller: caller.publicKey,
        vault,
        recipient: rec,
        mint,
        vaultTokenAccount: vaultAta,
        recipientTokenAccount: getAssociatedTokenAddressSync(mint, rec),
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .signers([caller])
      .rpc();
  }

  const recipientBalance = async () => {
    try {
      const a = await getAccount(
        conn,
        getAssociatedTokenAddressSync(mint, recipient.publicKey)
      );
      return Number(a.amount);
    } catch {
      return 0;
    }
  };

  const expectFail = async (p: Promise<unknown>, needle?: string) => {
    try {
      await p;
    } catch (e: any) {
      if (needle) expect(String(e)).to.include(needle);
      return;
    }
    throw new Error("expected transaction to fail");
  };

  before(async () => {
    await Promise.all([owner, recipient, stranger].map((k) => airdrop(k.publicKey)));
    mint = await createMint(conn, owner, owner.publicKey, null, DECIMALS);
    ownerAta = await createAssociatedTokenAccount(conn, owner, mint, owner.publicKey);
    await mintTo(conn, owner, mint, ownerAta, owner, 10_000 * 10 ** DECIMALS);
  });

  describe("create_vault", () => {
    it("locks the exact deposit and stores the rule", async () => {
      const { vault, vaultAta } = await create({ amount: U(1), period: 86400, periods: 30, startOffset: 3600 });
      const v = await program.account.vault.fetch(vault);
      expect(v.totalDeposited.toString()).to.equal(U(30).toString());
      expect(v.totalWithdrawn.toNumber()).to.equal(0);
      expect(v.recipient.toBase58()).to.equal(recipient.publicKey.toBase58());
      expect(Number((await getAccount(conn, vaultAta)).amount)).to.equal(30 * 10 ** DECIMALS);
    });

    it("rejects zero params", async () => {
      await expectFail(create({ amount: new BN(0), period: 10, periods: 5 }), "InvalidParams");
      await expectFail(create({ amount: U(1), period: 0, periods: 5 }), "InvalidParams");
      await expectFail(create({ amount: U(1), period: 10, periods: 0 }), "InvalidParams");
    });

    it("rejects a start time in the past", async () => {
      await expectFail(create({ amount: U(1), period: 10, periods: 5, startOffset: -1000 }), "StartInPast");
    });

    it("rejects overflow of amount * periods", async () => {
      await expectFail(
        create({ amount: new BN("18446744073709551615"), period: 10, periods: 2 }),
        "MathOverflow"
      );
    });

    it("fails when the owner lacks the balance", async () => {
      await expectFail(create({ amount: U(10_000), period: 10, periods: 2 }));
    });
  });

  describe("withdraw", function () {
    this.timeout(120_000);

    it("pays nothing before start", async () => {
      const { vault, vaultAta } = await create({ amount: U(1), period: 5, periods: 3, startOffset: 3600 });
      await expectFail(crank(vault, vaultAta), "NothingToWithdraw");
    });

    it("pays per elapsed period, never twice for the same period", async () => {
      const before = await recipientBalance();
      const { vault, vaultAta } = await create({ amount: U(1), period: 3, periods: 5 });
      await expectFail(crank(vault, vaultAta), "NothingToWithdraw"); // period 0 not elapsed
      await sleep(4500);
      await crank(vault, vaultAta);
      expect((await recipientBalance()) - before).to.equal(1 * 10 ** DECIMALS);
      await expectFail(crank(vault, vaultAta), "NothingToWithdraw"); // same period
    });

    it("catches up after several unclaimed periods and drains exactly the deposit", async () => {
      const before = await recipientBalance();
      const { vault, vaultAta } = await create({ amount: U(2), period: 2, periods: 3 });
      await sleep(9000); // schedule fully elapsed
      await crank(vault, vaultAta);
      expect((await recipientBalance()) - before).to.equal(6 * 10 ** DECIMALS);
      const v = await program.account.vault.fetch(vault);
      expect(v.totalWithdrawn.toString()).to.equal(v.totalDeposited.toString());
      expect(Number((await getAccount(conn, vaultAta)).amount)).to.equal(0);
      await expectFail(crank(vault, vaultAta), "NothingToWithdraw");
    });

    it("any caller can crank but funds only reach the recipient", async () => {
      const { vault, vaultAta } = await create({ amount: U(1), period: 2, periods: 2 });
      await sleep(3500);
      const strangerAta = getAssociatedTokenAddressSync(mint, stranger.publicKey);
      await crank(vault, vaultAta, { caller: stranger });
      let strangerBal = 0;
      try { strangerBal = Number((await getAccount(conn, strangerAta)).amount); } catch {}
      expect(strangerBal).to.equal(0);
    });

    it("rejects a wrong recipient", async () => {
      const { vault, vaultAta } = await create({ amount: U(1), period: 2, periods: 2 });
      await sleep(2500);
      await expectFail(crank(vault, vaultAta, { recipientKey: stranger.publicKey }));
    });

    it("rejects another vault's token account", async () => {
      const a = await create({ amount: U(1), period: 2, periods: 2 });
      const b = await create({ amount: U(1), period: 2, periods: 2 });
      await sleep(2500);
      await expectFail(crank(a.vault, b.vaultAta));
    });
  });

  describe("immutability surface", () => {
    it("exposes only create_vault and withdraw", () => {
      const names = program.idl.instructions.map((i) => i.name).sort();
      expect(names).to.deep.equal(["createVault", "withdraw"]);
    });
  });
});
