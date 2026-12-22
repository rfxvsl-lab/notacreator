import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-outfit' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://quicknota.rfx.web.id'),
  title: {
    default: 'QuickNota | Buat Faktur & Kwitansi Online Profesional',
    template: '%s | QuickNota',
  },
  description:
    'Aplikasi modern, aman, dan gratis untuk membuat faktur (invoice), kwitansi otomatis terbilang, serta embed widget ke website Anda. Cetak PDF A4 rapi seketika.',
  keywords: [
    'buat nota online',
    'buat kwitansi online',
    'aplikasi invoice gratis',
    'faktur online',
    'kwitansi terbilang',
    'embed invoice widget',
  ],
  authors: [{ name: 'QuickNota' }],
  creator: 'QuickNota',
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    url: 'https://quicknota.rfx.web.id',
    title: 'QuickNota | Buat Faktur & Kwitansi Online Profesional',
    description:
      'Buat, kelola, dan cetak faktur serta kwitansi bisnis Anda dengan tampilan modern dan siap PDF A4.',
    siteName: 'QuickNota',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'QuickNota | Buat Faktur & Kwitansi Online Profesional',
    description:
      'Buat, kelola, dan cetak faktur serta kwitansi bisnis Anda dengan tampilan modern dan siap PDF A4.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body
        className={`${inter.variable} ${outfit.variable} font-sans bg-canvas text-ink min-h-screen antialiased flex flex-col`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
