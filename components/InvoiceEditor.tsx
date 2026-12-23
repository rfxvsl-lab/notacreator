'use client';

import { useState } from 'react';
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid';
import {
  ArrowLeft,
  Eye,
  FileText,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import {
  type CompanySettings,
  type DocumentData,
  type InvoiceItem,
  formatCurrency,
} from '@/lib/docStore';
import {
  calculateFakturTotals,
  generateDocNumber,
  getLocalTodayISO,
  sanitizeNonNegative,
} from '@/lib/invoiceUtils';
import { saveDocAction } from '@/lib/actions';
import { useToast } from '@/components/ToastProvider';
import { SignatureStampFields } from '@/components/SignatureStampFields';
import { InvoicePreview } from '@/components/InvoicePreview';

interface InvoiceEditorProps {
  initialDoc: DocumentData;
  company: CompanySettings;
  defaultPrintMode?: boolean;
}

export function InvoiceEditor({
  initialDoc,
  company,
  defaultPrintMode = false,
}: InvoiceEditorProps) {
  const { showToast } = useToast();
  const [doc, setDoc] = useState<DocumentData>(() => {
    const baseItems =
      initialDoc.items && initialDoc.items.length > 0
        ? initialDoc.items
        : [{ id: uuidv4(), description: '', quantity: 1, price: 0, total: 0 }];
    const totals = calculateFakturTotals({
      items: baseItems,
      discount: initialDoc.discount ?? 0,
      tax: initialDoc.tax ?? 0,
      downPayment: initialDoc.downPayment ?? 0,
      isDpBilling: initialDoc.isDpBilling ?? false,
    });
    return {
      ...initialDoc,
      date: initialDoc.date || getLocalTodayISO(),
      docNumber: initialDoc.docNumber || generateDocNumber('INV'),
      items: totals.items,
      subtotal: totals.subtotal,
      discount: totals.discount,
      tax: totals.tax,
      downPayment: totals.downPayment,
      totalAmount: totals.totalAmount,
    };
  });

  const [mode, setMode] = useState<'edit' | 'preview'>(defaultPrintMode ? 'preview' : 'edit');
  const [saving, setSaving] = useState(false);

  const effectiveCompany = doc.senderProfile ?? company;

  const updateDoc = (patch: Partial<DocumentData>) => {
    setDoc((prev) => {
      const merged = { ...prev, ...patch };
      const totals = calculateFakturTotals({
        items: merged.items ?? [],
        discount: merged.discount ?? 0,
        tax: merged.tax ?? 0,
        downPayment: merged.downPayment ?? 0,
        isDpBilling: merged.isDpBilling ?? false,
      });
      return {
        ...merged,
        items: totals.items,
        subtotal: totals.subtotal,
        discount: totals.discount,
        tax: totals.tax,
        downPayment: totals.downPayment,
        totalAmount: totals.totalAmount,
      };
    });
  };

  const handleItemChange = (itemId: string, field: keyof InvoiceItem, value: string | number) => {
    const nextItems = (doc.items ?? []).map((item) => {
      if (item.id !== itemId) return item;
      const updated = {
        ...item,
        [field]:
          field === 'quantity' || field === 'price'
            ? sanitizeNonNegative(value, 0)
            : String(value),
      };
      updated.total = Math.round(updated.quantity * updated.price * 100) / 100;
      return updated;
    });
    updateDoc({ items: nextItems });
  };

  const addItem = () => {
    updateDoc({
      items: [
        ...(doc.items ?? []),
        { id: uuidv4(), description: '', quantity: 1, price: 0, total: 0 },
      ],
    });
  };

  const removeItem = (itemId: string) => {
    const remaining = (doc.items ?? []).filter((i) => i.id !== itemId);
    updateDoc({
      items:
        remaining.length > 0
          ? remaining
          : [{ id: uuidv4(), description: '', quantity: 1, price: 0, total: 0 }],
    });
  };

  const handleSave = async (openPreview = false) => {
    if (!doc.docNumber.trim()) {
      showToast('Nomor faktur wajib diisi.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await saveDocAction(doc);
      if (!res.success) {
        showToast(res.error, 'error');
        return;
      }
      showToast('Faktur berhasil disimpan.', 'success');
      if (openPreview) setMode('preview');
    } catch {
      showToast('Terjadi kesalahan saat menyimpan faktur.', 'error');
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
        <InvoicePreview doc={doc} company={effectiveCompany} />
      ) : (
        <div className="bento-card rounded-3xl overflow-hidden">
          <div className="bg-violet-50 px-6 py-4 border-b border-violet-200/80 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-plum-800 text-white flex items-center justify-center">
                <FileText size={15} />
              </div>
              <div>
                <h1 className="text-base font-bold font-outfit text-plum-950">Editor Faktur</h1>
                <p className="text-xs text-ink-muted">
                  Pengirim: <span className="font-semibold text-ink">{effectiveCompany.name}</span>
                </p>
              </div>
            </div>
            <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-surface border border-violet-200 text-plum-800">
              {doc.docNumber}
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-8">
            {/* Document & Customer Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4 bg-surface-subtle/70 p-5 rounded-2xl border border-border">
                <h2 className="text-xs font-bold text-plum-900 uppercase tracking-widest">
                  Detail Dokumen
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                    Nomor Faktur <span className="text-[#BE123C]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={doc.docNumber}
                      onChange={(e) => updateDoc({ docNumber: e.target.value })}
                      className="flex-1 px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                    <button
                      type="button"
                      onClick={() => updateDoc({ docNumber: generateDocNumber('INV') })}
                      className="px-3 py-2.5 bg-surface hover:bg-violet-100 border border-border rounded-xl text-plum-800 transition-colors cursor-pointer"
                      title="Generate nomor acak"
                      aria-label="Generate nomor faktur acak"
                    >
                      <RefreshCw size={15} />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                    Tanggal Faktur
                  </label>
                  <input
                    type="date"
                    value={doc.date}
                    onChange={(e) => updateDoc({ date: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
              </div>

              <div className="space-y-4 bg-surface-subtle/70 p-5 rounded-2xl border border-border">
                <h2 className="text-xs font-bold text-plum-900 uppercase tracking-widest">
                  Ditagihkan Kepada
                </h2>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                    Nama Pelanggan / Perusahaan
                  </label>
                  <input
                    type="text"
                    value={doc.customerName || ''}
                    onChange={(e) => updateDoc({ customerName: e.target.value })}
                    placeholder="PT Karya Nusantara"
                    className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                      Telepon Pelanggan
                    </label>
                    <input
                      type="text"
                      value={doc.customerPhone || ''}
                      onChange={(e) => updateDoc({ customerPhone: e.target.value })}
                      placeholder="0812-xxxx-xxxx"
                      className="w-full px-3.5 py-2 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                      Email Pelanggan
                    </label>
                    <input
                      type="email"
                      value={doc.customerEmail || ''}
                      onChange={(e) => updateDoc({ customerEmail: e.target.value })}
                      placeholder="finance@klien.com"
                      className="w-full px-3.5 py-2 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                    Alamat Pelanggan
                  </label>
                  <textarea
                    rows={2}
                    value={doc.customerAddress || ''}
                    onChange={(e) => updateDoc({ customerAddress: e.target.value })}
                    placeholder="Alamat lengkap tujuan penagihan"
                    className="w-full px-3.5 py-2 bg-surface border border-border rounded-xl text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>
              </div>
            </div>

            {/* Line Items */}
            <div>
              <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                <h2 className="text-base font-bold font-outfit text-plum-950">
                  Daftar Barang / Jasa
                </h2>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-violet-100 hover:bg-violet-200/70 text-plum-900 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  Tambah Baris
                </button>
              </div>

              <div className="space-y-3">
                {(doc.items ?? []).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 bg-surface-subtle/50 rounded-2xl border border-border"
                  >
                    <div className="w-full sm:flex-1">
                      <label className="block text-[11px] font-bold text-ink-subtle uppercase mb-1 sm:hidden">
                        Deskripsi
                      </label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => handleItemChange(item.id, 'description', e.target.value)}
                        placeholder="Nama barang atau jasa..."
                        className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                    <div className="flex items-end sm:items-center w-full sm:w-auto gap-2.5">
                      <div className="w-20">
                        <label className="block text-[11px] font-bold text-ink-subtle uppercase mb-1 sm:hidden">
                          Qty
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={item.quantity === 0 ? '' : item.quantity}
                          onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)}
                          placeholder="0"
                          className="w-full px-2.5 py-2 bg-surface border border-border rounded-xl text-sm text-center font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                      </div>
                      <div className="flex-1 sm:w-36">
                        <label className="block text-[11px] font-bold text-ink-subtle uppercase mb-1 sm:hidden">
                          Harga (Rp)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={item.price === 0 ? '' : item.price}
                          onChange={(e) => handleItemChange(item.id, 'price', e.target.value)}
                          placeholder="Harga"
                          className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm text-right font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                      </div>
                      <div className="w-32 hidden md:flex items-center justify-end font-bold text-sm text-plum-800 tabular-nums">
                        {formatCurrency(item.total)}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="p-2 text-ink-subtle hover:text-[#BE123C] hover:bg-[#FFF1F2] rounded-xl transition-colors cursor-pointer"
                        title="Hapus baris"
                        aria-label="Hapus baris item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Signature & Stamp */}
            <SignatureStampFields
              signatureName={doc.signatureName || ''}
              signatureLocation={doc.signatureLocation || ''}
              signatureImage={doc.signatureImage}
              stampImage={doc.stampImage}
              onChange={(patch) => updateDoc(patch)}
            />

            {/* Notes & Financial Summary */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t border-border">
              <div className="md:col-span-6">
                <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                  Catatan / Instruksi Pembayaran
                </label>
                <textarea
                  rows={5}
                  value={doc.notes || ''}
                  onChange={(e) => updateDoc({ notes: e.target.value })}
                  placeholder="Nomor rekening, tenggat waktu pembayaran, atau ucapan terima kasih..."
                  className="w-full px-4 py-3 bg-surface-subtle/70 border border-border rounded-2xl text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                />
              </div>

              <div className="md:col-span-6 bg-violet-50/70 border border-violet-200/80 rounded-2xl p-5 space-y-3.5">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-ink-muted font-medium">Subtotal</span>
                  <span className="font-bold text-ink tabular-nums">
                    {formatCurrency(doc.subtotal ?? 0)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-sm gap-4">
                  <span className="text-ink-muted font-medium">Diskon (Rp)</span>
                  <input
                    type="number"
                    min="0"
                    value={doc.discount ? doc.discount : ''}
                    onChange={(e) =>
                      updateDoc({ discount: sanitizeNonNegative(e.target.value, 0) })
                    }
                    placeholder="0"
                    className="w-36 px-3 py-1.5 text-right bg-surface border border-border rounded-xl text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>

                <div className="flex justify-between items-center text-sm gap-4">
                  <span className="text-ink-muted font-medium">Pajak / PPN (%)</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={doc.tax ? doc.tax : ''}
                    onChange={(e) =>
                      updateDoc({ tax: Math.min(100, sanitizeNonNegative(e.target.value, 0)) })
                    }
                    placeholder="0"
                    className="w-36 px-3 py-1.5 text-right bg-surface border border-border rounded-xl text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>

                <div className="flex justify-between items-center text-sm gap-4 pt-2 border-t border-violet-200/80">
                  <span className="text-ink-muted font-medium">Down Payment (Rp)</span>
                  <input
                    type="number"
                    min="0"
                    value={doc.downPayment ? doc.downPayment : ''}
                    onChange={(e) =>
                      updateDoc({ downPayment: sanitizeNonNegative(e.target.value, 0) })
                    }
                    placeholder="0"
                    className="w-36 px-3 py-1.5 text-right bg-surface border border-border rounded-xl text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                  />
                </div>

                <label className="flex items-center justify-between gap-3 text-xs font-medium text-ink-muted cursor-pointer pt-1">
                  <span>Faktur ini menagih nominal DP saja?</span>
                  <input
                    type="checkbox"
                    checked={Boolean(doc.isDpBilling)}
                    onChange={(e) => updateDoc({ isDpBilling: e.target.checked })}
                    className="w-4 h-4 accent-plum-800 rounded"
                  />
                </label>

                <div className="flex justify-between items-center pt-3.5 border-t border-violet-200">
                  <span className="font-bold text-plum-950 uppercase tracking-wider text-xs">
                    {doc.isDpBilling ? 'Total Tagihan DP' : 'Total Akhir'}
                  </span>
                  <span className="font-bold font-outfit text-2xl text-plum-800 tabular-nums">
                    {formatCurrency(doc.totalAmount ?? 0)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
