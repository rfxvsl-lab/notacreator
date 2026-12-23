'use client';

import {
  type CompanySettings,
  type DocumentData,
  formatCurrency,
  formatDate,
} from '@/lib/docStore';
import { calculateFakturTotals } from '@/lib/invoiceUtils';

interface InvoicePreviewProps {
  doc: DocumentData;
  company: CompanySettings;
}

export function InvoicePreview({ doc, company }: InvoicePreviewProps) {
  const totals = calculateFakturTotals({
    items: doc.items ?? [],
    discount: doc.discount ?? 0,
    tax: doc.tax ?? 0,
    downPayment: doc.downPayment ?? 0,
    isDpBilling: doc.isDpBilling ?? false,
  });

  return (
    <div className="print-sheet bg-surface max-w-[210mm] mx-auto p-6 sm:p-[14mm] text-ink shadow-md rounded-3xl border border-border">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-8 border-b-2 border-plum-800">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-600 mb-1.5">
            Dokumen Penagihan
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold font-outfit tracking-tight text-plum-950">
            {doc.isDpBilling ? 'FAKTUR (DP)' : 'FAKTUR'}
          </h1>
          <p className="text-sm font-semibold text-ink-muted tracking-wider mt-1.5">
            {doc.docNumber || '-'}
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

      {/* Customer & Highlight Box */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 py-8 border-b border-border">
        <div className="sm:col-span-7 min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700 mb-2">
            Ditagihkan Kepada
          </p>
          <h3 className="font-bold text-lg font-outfit text-ink break-words">
            {doc.customerName || '-'}
          </h3>
          {doc.customerAddress && (
            <p className="text-sm text-ink-muted whitespace-pre-wrap break-words mt-1 leading-relaxed">
              {doc.customerAddress}
            </p>
          )}
          {(doc.customerPhone || doc.customerEmail) && (
            <div className="text-xs text-ink-subtle mt-2 space-y-0.5 break-words">
              {doc.customerPhone && <p>Telp: {doc.customerPhone}</p>}
              {doc.customerEmail && <p>Email: {doc.customerEmail}</p>}
            </div>
          )}
        </div>

        <div className="sm:col-span-5 flex flex-col justify-between sm:items-end gap-4">
          <div className="sm:text-right">
            <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700 mb-1">
              Tanggal Faktur
            </p>
            <p className="text-sm font-semibold text-ink">{formatDate(doc.date)}</p>
          </div>

          <div className="w-full sm:w-auto bg-violet-50 border border-violet-200 rounded-2xl px-5 py-3.5 sm:text-right">
            <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700 mb-0.5">
              {doc.isDpBilling ? 'Total Tagihan DP' : 'Total Tagihan'}
            </p>
            <p className="text-2xl font-bold font-outfit text-plum-950 tabular-nums tracking-tight">
              {formatCurrency(totals.totalAmount)}
            </p>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="py-6 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-plum-800 text-white text-[11px] uppercase tracking-wider">
              <th className="py-3 px-4 font-semibold rounded-l-xl">Deskripsi Barang / Jasa</th>
              <th className="py-3 px-3 font-semibold text-center whitespace-nowrap">Qty</th>
              <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">Harga Satuan</th>
              <th className="py-3 px-4 font-semibold text-right whitespace-nowrap rounded-r-xl">
                Jumlah
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {totals.items.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-sm text-ink-subtle">
                  Belum ada baris barang/jasa.
                </td>
              </tr>
            ) : (
              totals.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3.5 px-4 text-sm font-medium text-ink break-words">
                    {item.description || '-'}
                  </td>
                  <td className="py-3.5 px-3 text-sm text-ink-muted text-center tabular-nums whitespace-nowrap">
                    {item.quantity}
                  </td>
                  <td className="py-3.5 px-3 text-sm text-ink-muted text-right tabular-nums whitespace-nowrap">
                    {formatCurrency(item.price)}
                  </td>
                  <td className="py-3.5 px-4 text-sm font-bold text-ink text-right tabular-nums whitespace-nowrap">
                    {formatCurrency(item.total)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Bottom Summary & Signature */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-8 pt-6 pb-8">
        {/* Signature & Stamp */}
        <div className="sm:col-span-6 flex flex-col justify-end">
          <div className="inline-block text-center self-start min-w-[190px]">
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

        {/* Totals Box */}
        <div className="sm:col-span-6 space-y-2.5 text-sm">
          <div className="flex justify-between py-1">
            <span className="text-ink-muted">Subtotal</span>
            <span className="font-semibold text-ink tabular-nums">
              {formatCurrency(totals.subtotal)}
            </span>
          </div>

          {totals.discount > 0 && (
            <div className="flex justify-between py-1">
              <span className="text-ink-muted">Diskon</span>
              <span className="font-semibold text-[#BE123C] tabular-nums">
                -{formatCurrency(totals.discount)}
              </span>
            </div>
          )}

          {totals.tax > 0 && (
            <div className="flex justify-between py-1 border-b border-border pb-2.5">
              <span className="text-ink-muted">Pajak ({totals.tax}%)</span>
              <span className="font-semibold text-ink tabular-nums">
                {formatCurrency(totals.taxAmount)}
              </span>
            </div>
          )}

          {totals.downPayment > 0 && (
            <>
              <div className="flex justify-between py-1 pt-2 border-t border-border">
                <span className="text-ink-muted">Total Harga</span>
                <span className="font-semibold text-ink tabular-nums">
                  {formatCurrency(totals.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="font-semibold text-violet-700">
                  {doc.isDpBilling ? 'Uang Muka (Ditagihkan)' : 'Uang Muka (Dibayar)'}
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  {doc.isDpBilling
                    ? formatCurrency(totals.downPayment)
                    : `-${formatCurrency(totals.downPayment)}`}
                </span>
              </div>
            </>
          )}

          <div className="flex justify-between items-center py-3.5 px-4 rounded-2xl bg-plum-800 text-white mt-3">
            <span className="font-bold text-sm">
              {doc.isDpBilling ? 'Total Tagihan DP' : totals.downPayment > 0 ? 'Sisa Tagihan' : 'Total Tagihan'}
            </span>
            <span className="font-bold font-outfit text-xl tabular-nums tracking-tight">
              {formatCurrency(totals.totalAmount)}
            </span>
          </div>
        </div>
      </div>

      {/* Notes */}
      {doc.notes && (
        <div className="pt-6 border-t border-border">
          <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700 mb-1.5">
            Catatan Tambahan
          </p>
          <p className="text-xs text-ink-muted whitespace-pre-wrap break-words leading-relaxed">
            {doc.notes}
          </p>
        </div>
      )}
    </div>
  );
}
