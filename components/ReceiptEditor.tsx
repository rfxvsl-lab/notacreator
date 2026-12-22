'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Eye,
  Pencil,
  Printer,
  Receipt,
  RefreshCw,
  Save,
  Wand2,
} from 'lucide-react';
import {
  type CompanySettings,
  type DocumentData,
  formatCurrency,
} from '@/lib/docStore';
import {
  generateDocNumber,
  getLocalTodayISO,
  numberToTerbilangID,
  sanitizeNonNegative,
} from '@/lib/invoiceUtils';
import { saveDocAction } from '@/lib/actions';
import { useToast } from '@/components/ToastProvider';
import { SignatureStampFields } from '@/components/SignatureStampFields';
import { ReceiptPreview } from '@/components/ReceiptPreview';

interface ReceiptEditorProps {
  initialDoc: DocumentData;
  company: CompanySettings;
  defaultPrintMode?: boolean;
}

export function ReceiptEditor({
  initialDoc,
  company,
  defaultPrintMode = false,
}: ReceiptEditorProps) {
  const { showToast } = useToast();
  const [doc, setDoc] = useState<DocumentData>(() => ({
    ...initialDoc,
    type: 'kwitansi',
    date: initialDoc.date || getLocalTodayISO(),
    docNumber: initialDoc.docNumber || generateDocNumber('KWT'),
    amountNumber: initialDoc.amountNumber ?? 0,
    amountText:
      initialDoc.amountText ??
      (initialDoc.amountNumber ? numberToTerbilangID(initialDoc.amountNumber) : ''),
  }));
  const [autoTerbilang, setAutoTerbilang] = useState(!initialDoc.amountText);
  const [mode, setMode] = useState<'edit' | 'preview'>(defaultPrintMode ? 'preview' : 'edit');
  const [saving, setSaving] = useState(false);

  const effectiveCompany = doc.senderProfile ?? company;

  const handleAmountChange = (raw: string) => {
    const num = sanitizeNonNegative(raw, 0);
    setDoc((prev) => ({
      ...prev,
      amountNumber: num,
      amountText: autoTerbilang ? (num > 0 ? numberToTerbilangID(num) : '') : prev.amountText,
    }));
  };

  const handleSave = async (openPreview = false) => {
    if (!doc.docNumber.trim()) {
      showToast('Nomor kwitansi wajib diisi.', 'error');
      return;
    }
    if (!doc.receivedFrom?.trim()) {
      showToast('Kolom "Sudah Terima Dari" wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload: DocumentData = {
        ...doc,
        amountText:
          doc.amountText?.trim() || numberToTerbilangID(sanitizeNonNegative(doc.amountNumber, 0)),
      };
      const res = await saveDocAction(payload);
      if (!res.success) {
        showToast(res.error, 'error');
        return;
      }
      setDoc(payload);
      showToast('Kwitansi berhasil disimpan.', 'success');
      if (openPreview) setMode('preview');
    } catch {
      showToast('Terjadi kesalahan saat menyimpan kwitansi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 w-full">
      {/* Top Action Bar */}
      <div className="hidden-print flex flex-wrap items-center justify-between gap-3 mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-plum-900 transition-colors"
        >
          <ArrowLeft size={16} />
          Kembali ke Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-surface-subtle p-1 rounded-full border border-border">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                mode === 'edit' ? 'bg-plum-800 text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Pencil size={13} />
              Editor
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                mode === 'preview' ? 'bg-plum-800 text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Eye size={13} />
              Preview A4
            </button>
          </div>

          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-violet-100 hover:bg-violet-200/70 text-plum-900 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Save size={14} />
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>

          {mode === 'preview' ? (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Printer size={14} />
              Cetak / PDF
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Eye size={14} />
              Simpan & Preview
            </button>
          )}
        </div>
      </div>

      {mode === 'preview' ? (
        <ReceiptPreview doc={doc} company={effectiveCompany} />
      ) : (
        <div className="bento-card rounded-3xl overflow-hidden">
          <div className="bg-violet-50 px-6 py-4 border-b border-violet-200/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-violet-700 text-white flex items-center justify-center">
                <Receipt size={15} />
              </div>
              <div>
                <h1 className="text-base font-bold font-outfit text-plum-950">Editor Kwitansi</h1>
                <p className="text-xs text-ink-muted">
                  Penerbit: <span className="font-semibold text-ink">{effectiveCompany.name}</span>
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-surface border border-violet-200 text-plum-800">
              {doc.docNumber}
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-7">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-surface-subtle/70 p-5 rounded-2xl border border-border">
              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                  Nomor Kwitansi <span className="text-[#BE123C]">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={doc.docNumber}
                    onChange={(e) => setDoc((p) => ({ ...p, docNumber: e.target.value }))}
                    className="flex-1 px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                  <button
                    type="button"
                    onClick={() => setDoc((p) => ({ ...p, docNumber: generateDocNumber('KWT') }))}
                    className="px-3 py-2.5 bg-surface hover:bg-violet-100 border border-border rounded-xl text-plum-800 transition-colors cursor-pointer"
                    title="Generate nomor acak"
                    aria-label="Generate nomor kwitansi acak"
                  >
                    <RefreshCw size={15} />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                  Tanggal Kwitansi
                </label>
                <input
                  type="date"
                  value={doc.date}
                  onChange={(e) => setDoc((p) => ({ ...p, date: e.target.value }))}
                  className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                />
              </div>
            </div>

            {/* Main Receipt Details */}
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                  Sudah Terima Dari <span className="text-[#BE123C]">*</span>
                </label>
                <input
                  type="text"
                  value={doc.receivedFrom || ''}
                  onChange={(e) => setDoc((p) => ({ ...p, receivedFrom: e.target.value }))}
                  placeholder="Nama pembayar atau perusahaan..."
                  className="w-full px-4 py-3 bg-surface-subtle/60 border border-border rounded-xl text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                    Nominal (Rp) <span className="text-[#BE123C]">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={doc.amountNumber ? doc.amountNumber : ''}
                    onChange={(e) => handleAmountChange(e.target.value)}
                    placeholder="500000"
                    className="w-full px-4 py-3 bg-surface-subtle/60 border border-border rounded-xl text-base font-bold font-outfit tabular-nums text-plum-950 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                  />
                  <p className="text-xs text-violet-700 font-semibold mt-1.5 tabular-nums">
                    Format: {formatCurrency(doc.amountNumber ?? 0)}
                  </p>
                </div>

                <div className="md:col-span-7">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      Uang Sejumlah (Terbilang)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setAutoTerbilang(true);
                        setDoc((p) => ({
                          ...p,
                          amountText: numberToTerbilangID(sanitizeNonNegative(p.amountNumber, 0)),
                        }));
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 hover:text-plum-900 cursor-pointer"
                    >
                      <Wand2 size={12} />
                      Isi Otomatis
                    </button>
                  </div>
                  <input
                    type="text"
                    value={doc.amountText || ''}
                    onChange={(e) => {
                      setAutoTerbilang(false);
                      setDoc((p) => ({ ...p, amountText: e.target.value }));
                    }}
                    placeholder="Lima Ratus Ribu Rupiah"
                    className="w-full px-4 py-3 bg-violet-50/70 border border-violet-200 rounded-xl text-sm font-semibold italic text-plum-950 focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                  Untuk Pembayaran
                </label>
                <textarea
                  rows={3}
                  value={doc.paymentFor || ''}
                  onChange={(e) => setDoc((p) => ({ ...p, paymentFor: e.target.value }))}
                  placeholder="Pelunasan jasa desain website & maintenance bulan Desember..."
                  className="w-full px-4 py-3 bg-surface-subtle/60 border border-border rounded-xl text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                />
              </div>
            </div>

            {/* Signature & Stamp */}
            <SignatureStampFields
              signatureName={doc.signatureName || ''}
              signatureLocation={doc.signatureLocation || ''}
              signatureImage={doc.signatureImage}
              stampImage={doc.stampImage}
              onChange={(patch) => setDoc((p) => ({ ...p, ...patch }))}
            />
          </div>
        </div>
      )}
    </div>
  );
}
