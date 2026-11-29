import './globals.css';
import type { Metadata } from 'next';
import { Space_Grotesk, JetBrains_Mono, Inter } from 'next/font/google';
import { WalletProvider } from '@/components/providers/wallet-provider';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';

const space = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});
const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Drip Vault — Immutable token vesting on Solana',
  description:
    'Lock SPL tokens into a time-released schedule that no one — not you, not us, not anyone — can change, cancel, or redirect. Trust-minimized vesting, enforced on-chain.',
  openGraph: {
    title: 'Drip Vault — Immutable token vesting on Solana',
    description:
      'Lock SPL tokens into a time-released schedule that no one can change, cancel, or redirect.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`dark ${space.variable} ${mono.variable} ${inter.variable}`}>
      <body className="font-sans antialiased">
        <WalletProvider>
          <div className="relative flex min-h-screen flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </WalletProvider>
      </body>
    </html>
  );
}
