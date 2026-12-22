'use client';

import Link from 'next/link';
import { signIn } from 'next-auth/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Code2,
  FileText,
  Printer,
  Receipt,
  ShieldCheck,
  Stamp,
} from 'lucide-react';
import { motion } from 'motion/react';

export function LandingView() {
  return (
    <div className="w-full">
      {/* Hero Section — Soft Lavender Editorial Bento */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-14">
        <div className="relative overflow-hidden rounded-[2rem] bg-violet-50 border border-violet-200/80 px-6 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20">
          {/* Subtle architectural arcs (Flowpay-inspired, no messy blur blobs) */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-[520px] h-[520px] text-violet-200/60"
            viewBox="0 0 400 400"
            fill="none"
          >
            <circle cx="200" cy="200" r="190" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="135" stroke="currentColor" strokeWidth="1.5" />
          </svg>

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 space-y-6"
            >
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-violet-700 bg-surface border border-violet-200 rounded-full px-3.5 py-1.5">
                <ShieldCheck size={14} />
                Faktur & Kwitansi Bisnis Indonesia
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-bold font-outfit tracking-tight text-plum-950 leading-[1.08]">
                Buat Faktur & Kwitansi{' '}
                <span className="text-violet-600">Lebih Cepat</span> dan Terpercaya.
              </h1>

              <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-xl">
                Satu workspace rapi untuk membuat invoice, kwitansi terbilang otomatis,
                tanda tangan digital, hingga widget embed aman untuk website usaha Anda.
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => signIn('google')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold whitespace-nowrap shadow-sm transition-all active:scale-[0.98] cursor-pointer"
                >
                  Mulai Gratis dengan Google
                  <ArrowUpRight size={16} className="shrink-0" />
                </button>
                <Link
                  href="/embed/faktur"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-surface hover:bg-surface-subtle text-plum-900 border border-border text-sm font-semibold whitespace-nowrap transition-colors"
                >
                  Coba Editor Faktur
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-violet-600" />
                  Cetak PDF A4 Presisi
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-violet-600" />
                  Terbilang Otomatis (IDR)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={14} className="text-violet-600" />
                  Gratis Tanpa Watermark
                </span>
              </div>
            </motion.div>

            {/* Right Interactive-Style Bento Preview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Dark Focal Summary Card */}
                <div className="sm:col-span-2 bento-card-dark rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-violet-200 font-semibold mb-1">
                      Total Tagihan Bulan Ini
                    </p>
                    <p className="text-3xl font-bold font-outfit tabular-nums tracking-tight">
                      Rp 48.750.000
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3.5 py-1.5 rounded-full bg-white/15 text-xs font-semibold text-white whitespace-nowrap">
                      14 Faktur
                    </span>
                    <span className="px-3.5 py-1.5 rounded-full bg-violet-100 text-xs font-bold text-plum-950 whitespace-nowrap">
                      Siap Cetak
                    </span>
                  </div>
                </div>

                {/* Live Mini Invoice Preview */}
                <div className="bento-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-plum-800 bg-violet-100 px-2.5 py-1 rounded-full whitespace-nowrap">
                      <FileText size={12} className="shrink-0" />
                      INV-2026-088
                    </span>
                    <span className="text-[11px] font-medium text-ink-subtle whitespace-nowrap">
                      22 Des 2026
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs text-ink-subtle">Ditagihkan Kepada</p>
                    <p className="text-sm font-bold text-ink">PT Karya Nusantara Digital</p>
                    <p className="text-xs text-ink-muted">Jasa Desain & Pengembangan Web</p>
                  </div>
                  <div className="pt-3 border-t border-border flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-ink-muted whitespace-nowrap">
                      Sisa Tagihan
                    </span>
                    <span className="text-base font-bold font-outfit tabular-nums text-plum-800 whitespace-nowrap">
                      Rp 12.500.000
                    </span>
                  </div>
                </div>

                {/* Live Mini Receipt Preview */}
                <div className="bento-card rounded-3xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 bg-violet-50 border border-violet-200 px-2.5 py-1 rounded-full whitespace-nowrap">
                      <Receipt size={12} className="shrink-0" />
                      KWT-2026-019
                    </span>
                    <span className="text-[11px] font-semibold text-[#166534] bg-[#ECFDF3] px-2.5 py-0.5 rounded-full whitespace-nowrap">
                      Lunas
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs text-ink-subtle">Terbilang Otomatis</p>
                    <p className="text-xs font-semibold italic text-plum-900 bg-surface-subtle rounded-xl p-2.5 leading-relaxed">
                      &ldquo;Lima Juta Dua Ratus Lima Puluh Ribu Rupiah&rdquo;
                    </p>
                  </div>
                  <div className="pt-2 flex items-center justify-between text-xs text-ink-muted">
                    <span>Termasuk TTD & Stempel</span>
                    <Stamp size={15} className="text-violet-600" />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section id="fitur" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600 mb-2">
              Fitur Utama
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold font-outfit tracking-tight text-plum-950">
              Dirancang untuk Alur Bisnis Harian
            </h2>
          </div>
          <p className="text-sm text-ink-muted max-w-md leading-relaxed">
            Setiap komponen dibuat agar pengisian cepat, kalkulasi anti-selisih, dan hasil PDF
            langsung pantas dikirim ke klien.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Card 1: Dark Focal */}
          <div className="md:col-span-7 bento-card-dark rounded-3xl p-8 flex flex-col justify-between gap-6">
            <div className="w-11 h-11 rounded-2xl bg-white/12 flex items-center justify-center">
              <Printer size={22} className="text-violet-200" />
            </div>
            <div>
              <h3 className="text-2xl font-bold font-outfit mb-2.5">
                Faktur & Kwitansi Siap Cetak A4
              </h3>
              <p className="text-sm text-violet-100/85 leading-relaxed max-w-lg">
                Mendukung rincian item, diskon nominal, pajak PPN (%), skema tagihan Down Payment
                (DP) maupun pelunasan, lengkap dengan tanda tangan & stempel PNG transparan yang
                presisi di kertas A4.
              </p>
            </div>
          </div>

          {/* Card 2: Lavender Tint */}
          <div className="md:col-span-5 bento-card-tint rounded-3xl p-8 flex flex-col justify-between gap-6">
            <div className="w-11 h-11 rounded-2xl bg-surface border border-violet-200 flex items-center justify-center text-plum-800">
              <Receipt size={22} />
            </div>
            <div>
              <h3 className="text-xl font-bold font-outfit text-plum-950 mb-2">
                Kwitansi dengan Auto-Terbilang
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Ketik nominal Rupiah dan teks terbilang Bahasa Indonesia otomatis terisi secara
                akurat hingga triliun, tetap bisa disunting bila perlu.
              </p>
            </div>
          </div>

          {/* Card 3: White */}
          <div className="md:col-span-6 bento-card rounded-3xl p-8 flex flex-col justify-between gap-5">
            <div className="w-11 h-11 rounded-2xl bg-violet-100 flex items-center justify-center text-plum-800">
              <Code2 size={22} />
            </div>
            <div>
              <h3 className="text-xl font-bold font-outfit text-plum-950 mb-2">
                Embed Widget White-Label & Aman
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Pasang pembuat faktur di website Anda memakai iframe bertanda tangan kriptografi
                (HMAC). Data tersimpan terstruktur tanpa mencampuri catatan klien.
              </p>
            </div>
          </div>

          {/* Card 4: White */}
          <div className="md:col-span-6 bento-card rounded-3xl p-8 flex flex-col justify-between gap-5">
            <div className="w-11 h-11 rounded-2xl bg-violet-100 flex items-center justify-center text-plum-800">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h3 className="text-xl font-bold font-outfit text-plum-950 mb-2">
                Isolasi Data Per Akun & Riwayat Rapi
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                Setiap dokumen hanya dapat diakses, diedit, atau dihapus oleh pemilik akunnya.
                Filter cepat antara Faktur dan Kwitansi kapan saja.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Steps Strip — Flowpay "Key Reasons" Rhythm */}
      <section id="cara-kerja" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 pb-20">
        <div className="rounded-[2rem] bg-violet-100/70 border border-violet-200/80 p-8 sm:p-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold font-outfit tracking-tight text-plum-950">
                Mulai dalam 3 Langkah Singkat
              </h2>
            </div>
            <button
              type="button"
              onClick={() => signIn('google')}
              className="self-start md:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Masuk Sekarang
              <ArrowUpRight size={15} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                num: '01',
                title: 'Atur Profil Usaha',
                desc: 'Simpan nama perusahaan, alamat, telepon, dan email sekali saja sebagai header otomatis setiap dokumen.',
              },
              {
                num: '02',
                title: 'Isi Detail Dokumen',
                desc: 'Tambahkan item faktur atau nominal kwitansi, unggah tanda tangan & stempel, total dihitung otomatis.',
              },
              {
                num: '03',
                title: 'Cetak PDF atau Embed',
                desc: 'Simpan ke riwayat akun, cetak langsung ke PDF A4 bersih, atau bagikan lewat widget iframe.',
              },
            ].map((step) => (
              <div key={step.num} className="bg-surface border border-border rounded-2xl p-6">
                <p className="text-3xl font-bold font-outfit text-plum-800 mb-3 tabular-nums">
                  {step.num}
                </p>
                <h3 className="text-base font-bold text-ink mb-1.5">{step.title}</h3>
                <p className="text-sm text-ink-muted leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-8 bg-surface/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ink-subtle">
          <p className="font-semibold text-ink-muted">QuickNota — Pembuat Faktur & Kwitansi</p>
          <p>© {new Date().getFullYear()} QuickNota. Siap cetak A4 & embed aman.</p>
        </div>
      </footer>
    </div>
  );
}
