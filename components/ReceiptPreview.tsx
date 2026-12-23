'use client';

import {
  type CompanySettings,
  type DocumentData,
  formatCurrency,
  formatDate,
} from '@/lib/docStore';
import { numberToTerbilangID, sanitizeNonNegative } from '@/lib/invoiceUtils';

interface ReceiptPreviewProps {
  doc: DocumentData;
  company: CompanySettings;
}

export function ReceiptPreview({ doc, company }: ReceiptPreviewProps) {
  const amount = sanitizeNonNegative(doc.amountNumber, 0);
  const terbilang = doc.amountText?.trim() || numberToTerbilangID(amount);

  return (
    <div className="print-sheet bg-surface max-w-[210mm] mx-auto p-6 sm:p-[14mm] text-ink shadow-md rounded-3xl border border-border">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-7 border-b-2 border-plum-800">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-600 mb-1">
            Bukti Pembayaran Resmi
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold font-outfit tracking-tight text-plum-950">
            KWITANSI
          </h1>
          <p className="text-sm font-semibold text-ink-muted tracking-wider mt-1.5">
            No. {doc.docNumber || '-'}
          </p>
        </div>

        <div className="sm:text-right min-w-0 max-w-full sm:max-w-[55%]">
          <h2 className="font-bold text-lg font-outfit text-plum-950 break-words">
            {company.name || 'Perusahaan Anda'}
          </h2>
          {company.address && (
            <p className="text-xs text-ink-muted whitespace-pre-wrap break-words mt-1 leading-relaxed">
              {company.address}
            </p>
          )}
          <div className="text-xs text-ink-muted mt-1 space-y-0.5 break-words">
            {company.phone && <p>{company.phone}</p>}
            {company.email && <p>{company.email}</p>}
          </div>
        </div>
      </div>

      {/* Main Receipt Fields */}
      <div className="py-8 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-baseline pb-4 border-b border-border/80">
          <span className="sm:col-span-4 text-xs font-bold uppercase tracking-wider text-violet-700">
            Sudah Terima Dari
          </span>
          <span className="sm:col-span-8 text-base font-bold text-ink break-words">
            {doc.receivedFrom || '-'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start pb-4 border-b border-border/80">
          <span className="sm:col-span-4 text-xs font-bold uppercase tracking-wider text-violet-700 pt-2">
            Uang Sejumlah
          </span>
          <div className="sm:col-span-8 bg-violet-50 border border-violet-200 rounded-2xl px-4 py-3">
            <p className="text-sm sm:text-base font-semibold italic text-plum-950 break-words leading-relaxed">
              &ldquo;{terbilang || '-'}&rdquo;
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start pb-4 border-b border-border/80">
          <span className="sm:col-span-4 text-xs font-bold uppercase tracking-wider text-violet-700 pt-0.5">
            Untuk Pembayaran
          </span>
          <p className="sm:col-span-8 text-sm text-ink whitespace-pre-wrap break-words leading-relaxed">
            {doc.paymentFor || '-'}
          </p>
        </div>
      </div>

      {/* Nominal Highlight + Signature */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 items-end pt-4">
        <div className="sm:col-span-6">
          <p className="text-[11px] font-bold uppercase tracking-widest text-ink-subtle mb-2">
            Nominal Diterima
          </p>
          <div className="inline-flex items-center px-6 py-4 rounded-2xl bg-plum-800 text-white">
            <span className="text-2xl sm:text-3xl font-bold font-outfit tabular-nums tracking-tight">
              {formatCurrency(amount)}
            </span>
          </div>
        </div>

        <div className="sm:col-span-6 flex sm:justify-end">
          <div className="text-center min-w-[200px]">
            <p className="text-xs text-ink-muted mb-5">
              {doc.signatureLocation
                ? `${doc.signatureLocation}, ${formatDate(doc.date)}`
                : formatDate(doc.date)}
            </p>
            <div className="relative h-24 w-48 flex items-center justify-center mx-auto">
              {doc.stampImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={doc.stampImage}
                  alt="Stempel"
                  className="max-h-28 max-w-28 object-contain absolute z-0 opacity-80 mix-blend-multiply"
                  style={{ transform: 'rotate(-6deg) translate(-18px, -8px)' }}
                />
              )}
              {doc.signatureImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={doc.signatureImage}
                  alt="Tanda Tangan"
                  className="max-h-24 max-w-full object-contain relative z-10"
                />
              )}
            </div>
            {doc.signatureName && (
              <div className="mt-2">
                <p className="font-bold text-sm text-plum-950 border-t border-plum-800/40 pt-1.5 px-4 inline-block">
                  {doc.signatureName}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
