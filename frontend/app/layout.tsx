import './globals.css';
import type { Metadata } from 'next';
import { AuthProvider } from '@/components/auth/auth-provider';
import { LanguageProvider } from '@/lib/i18n/language';

export const metadata: Metadata = {
  title: 'HisabNaki',
  description: 'Voice-first digital ledger for small businesses.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
  openGraph: {
    title: 'HisabNaki — Voice-first digital ledger',
    description: 'Record sales, expenses, and credit by speaking. Built for small Indian shopkeepers.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased"><LanguageProvider><AuthProvider>{children}</AuthProvider></LanguageProvider></body>
    </html>
  );
}
