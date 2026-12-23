import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth, signIn } from '@/auth';
import { v4 as uuidv4 } from 'uuid';
import { ArrowLeft, ArrowUpRight, Receipt } from 'lucide-react';

export default async function NewKwitansiPage() {
  const session = await auth();
  if (session?.user?.id) {
    redirect(`/kwitansi/${uuidv4()}`);
  }

  return (
    <div className="max-w-xl mx-auto px-4 py-16">
      <div className="bento-card rounded-3xl p-8 sm:p-10 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-violet-100 text-plum-800 flex items-center justify-center mx-auto">
          <Receipt size={26} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold font-outfit text-plum-950">
          Buat Kwitansi Profesional
        </h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Masuk dengan akun Google untuk membuat kwitansi dengan konversi terbilang otomatis,
          tanda tangan & stempel digital, serta riwayat yang tersimpan aman.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <form
            action={async () => {
              'use server';
              await signIn('google');
            }}
          >
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Masuk & Buat Kwitansi
              <ArrowUpRight size={15} />
            </button>
          </form>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink-muted transition-colors"
          >
            <ArrowLeft size={15} />
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
