'use client';

import * as React from 'react';
import { Droplets, ShieldCheck, Github, Twitter } from 'lucide-react';
import Link from 'next/link';
import { PROGRAM_ID } from '@/lib/vaults';
import { shortAddress } from '@/lib/token';

export function SiteFooter() {
  return (
    <footer className="relative border-t border-border/60 bg-card/30">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 ring-1 ring-primary/30">
                <Droplets className="h-5 w-5 text-primary" />
              </div>
              <span className="font-display text-base font-bold">Drip Vault</span>
            </div>
            <p className="mt-4 max-w-sm text-sm text-muted-foreground">
              Trust-minimized token vesting on Solana. Lock tokens into a
              time-released schedule that no one can change, cancel, or redirect.
            </p>
            <div className="mt-4 flex items-center gap-3">
              <a href="#" className="text-muted-foreground transition-colors hover:text-foreground">
                <Github className="h-5 w-5" />
              </a>
              <a href="#" className="text-muted-foreground transition-colors hover:text-foreground">
                <Twitter className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold">Product</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li><Link href="/create" className="hover:text-foreground">Create vault</Link></li>
              <li><Link href="/vaults" className="hover:text-foreground">My vaults</Link></li>
              <li><Link href="/#how-it-works" className="hover:text-foreground">How it works</Link></li>
              <li><Link href="/#risks" className="hover:text-foreground">Risks</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold">Program</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-success" />
                Authority revoked
              </li>
              <li>
                <span className="font-mono text-xs">{shortAddress(PROGRAM_ID, 6)}</span>
              </li>
              <li><a href="#" className="hover:text-foreground">Verify build</a></li>
              <li><a href="#" className="hover:text-foreground">Audit report</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>Not financial advice. Interact at your own risk.</p>
          <p>Built on Solana · Open source</p>
        </div>
      </div>
    </footer>
  );
}
