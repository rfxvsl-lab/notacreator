import Link from 'next/link';
import { auth, signIn, signOut } from '@/auth';
import { Providers } from '@/app/providers';
import { ArrowUpRight, FileSpreadsheet, LogOut } from 'lucide-react';

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <>
      <header className="sticky top-0 z-50 bg-canvas/90 backdrop-blur-md border-b border-border hidden-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-plum-800 text-white flex items-center justify-center shadow-xs group-hover:bg-plum-900 transition-colors">
              <FileSpreadsheet size={18} strokeWidth={2.2} />
            </div>
            <span className="text-lg font-bold font-outfit tracking-tight text-plum-950">
              QuickNota
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-ink-muted">
            {session?.user ? (
              <>
                <Link href="/" className="hover:text-plum-800 transition-colors">
                  Dashboard
                </Link>
                <Link href="/faktur" className="hover:text-plum-800 transition-colors">
                  Buat Faktur
                </Link>
                <Link href="/kwitansi" className="hover:text-plum-800 transition-colors">
                  Buat Kwitansi
                </Link>
              </>
            ) : (
              <>
                <Link href="/#fitur" className="hover:text-plum-800 transition-colors">
                  Fitur
                </Link>
                <Link href="/#cara-kerja" className="hover:text-plum-800 transition-colors">
                  Cara Kerja
                </Link>
                <Link href="/embed/faktur" className="hover:text-plum-800 transition-colors">
                  Coba Editor
                </Link>
              </>
            )}
          </nav>

          <div className="flex items-center gap-3">
            {session?.user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-xs font-bold text-ink leading-tight">
                    {session.user.name}
                  </span>
                  <span className="text-[11px] text-ink-subtle leading-tight">
                    {session.user.email}
                  </span>
                </div>
                {session.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.user.image}
                    alt={session.user.name || 'Pengguna'}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full border border-border object-cover"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-violet-100 text-plum-800 flex items-center justify-center font-bold text-sm">
                    {session.user.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                <form
                  action={async () => {
                    'use server';
                    await signOut();
                  }}
                >
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border bg-surface hover:bg-surface-subtle text-xs font-semibold text-ink-muted hover:text-[#BE123C] transition-colors cursor-pointer"
                    title="Keluar dari akun"
                  >
                    <LogOut size={14} />
                    <span className="hidden sm:inline">Keluar</span>
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/embed/faktur"
                  className="inline-flex items-center px-3 sm:px-4 py-2 rounded-full border border-border bg-surface hover:bg-surface-subtle text-xs sm:text-sm font-semibold text-ink-muted hover:text-plum-800 transition-colors whitespace-nowrap"
                >
                  Editor Cepat
                </Link>
                <form
                  action={async () => {
                    'use server';
                    await signIn('google');
                  }}
                >
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 sm:gap-2 px-4 py-2 sm:py-2.5 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer whitespace-nowrap"
                  >
                    Masuk
                    <ArrowUpRight size={15} />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col w-full relative">
        <Providers>{children}</Providers>
      </main>
    </>
  );
}
