'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { v4 as uuidv4 } from 'uuid';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
import { InvoicePreview } from '@/components/InvoicePreview';
import { SignatureStampFields } from '@/components/SignatureStampFields';
import { useToast } from '@/components/ToastProvider';

const STEPS = [
  { id: 1, label: 'Profil Usaha', icon: Building2 },
  { id: 2, label: 'Detail Faktur', icon: FileText },
  { id: 3, label: 'Preview & Cetak', icon: Eye },
] as const;

function createEmptyFaktur(): DocumentData {
  const now = Date.now();
  return {
    id: uuidv4(),
    type: 'faktur',
    createdAt: now,
    updatedAt: now,
    docNumber: generateDocNumber('INV'),
    date: getLocalTodayISO(),
    customerName: '',
    customerAddress: '',
    customerPhone: '',
    customerEmail: '',
    items: [{ id: uuidv4(), description: '', quantity: 1, price: 0, total: 0 }],
    subtotal: 0,
    discount: 0,
    tax: 0,
    downPayment: 0,
    isDpBilling: false,
    totalAmount: 0,
    notes: 'Terima kasih atas kepercayaan Anda.',
    signatureName: '',
    signatureLocation: '',
    signatureImage: undefined,
    stampImage: undefined,
  };
}

function EmbedFakturForm() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [isPrefilledFromUrl, setIsPrefilledFromUrl] = useState(false);
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSaving, setIsSaving] = useState(false);
  const [editToken, setEditToken] = useState<string | null>(null);
  const [savedDocId, setSavedDocId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [company, setCompany] = useState<CompanySettings>({
    name: '',
    address: '',
    phone: '',
    email: '',
  });

  const [faktur, setFaktur] = useState<DocumentData>(() => createEmptyFaktur());

  useEffect(() => {
    const urlName = searchParams.get('name');
    const urlAddress = searchParams.get('address');
    const urlPhone = searchParams.get('phone');
    const urlEmail = searchParams.get('email');

    if (urlName && urlName.trim()) {
      setCompany({
        name: urlName.trim(),
        address: urlAddress?.trim() || '',
        phone: urlPhone?.trim() || '',
        email: urlEmail?.trim() || '',
      });
      setIsPrefilledFromUrl(true);
      setCurrentStep(2);
    }
  }, [searchParams]);

  const updateFaktur = (patch: Partial<DocumentData>) => {
    setFormError(null);
    setFaktur((prev) => {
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
    const nextItems = (faktur.items ?? []).map((item) => {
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
    updateFaktur({ items: nextItems });
  };

  const addItem = () => {
    updateFaktur({
      items: [
        ...(faktur.items ?? []),
        { id: uuidv4(), description: '', quantity: 1, price: 0, total: 0 },
      ],
    });
  };

  const removeItem = (itemId: string) => {
    const remaining = (faktur.items ?? []).filter((i) => i.id !== itemId);
    updateFaktur({
      items:
        remaining.length > 0
          ? remaining
          : [{ id: uuidv4(), description: '', quantity: 1, price: 0, total: 0 }],
    });
  };

  const handleStep1Next = () => {
    if (!company.name.trim()) {
      setFormError('Nama perusahaan wajib diisi sebelum melanjutkan.');
      return;
    }
    setFormError(null);
    setCurrentStep(2);
  };

  const handleSave = async () => {
    setFormError(null);
    if (!company.name.trim()) {
      setFormError('Nama perusahaan wajib diisi.');
      setCurrentStep(1);
      return;
    }
    if (!faktur.docNumber.trim()) {
      setFormError('Nomor faktur wajib diisi.');
      return;
    }

    setIsSaving(true);
    try {
      const embedToken = searchParams.get('token') || undefined;
      const payload = {
        ...faktur,
        id: savedDocId || undefined,
        editToken: editToken || undefined,
        embedToken,
        senderProfile: company,
      };

      const res = await fetch('/api/embed/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal menyimpan faktur. Silakan coba lagi.');
      }

      setSavedDocId(data.id);
      if (data.editToken) setEditToken(data.editToken);
      setFaktur((prev) => ({ ...prev, id: data.id }));
      setCurrentStep(3);
      showToast(data.message || 'Faktur berhasil disimpan.', 'success');

      if (window.parent !== window) {
        window.parent.postMessage(
          {
            type: 'quicknota-embed-saved',
            data: {
              id: data.id,
              companyProfile: company,
              document: {
                ...faktur,
                id: data.id,
              },
            },
          },
          '*'
        );
      }
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : 'Terjadi kesalahan. Silakan coba lagi.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateAnother = () => {
    setFaktur(createEmptyFaktur());
    setSavedDocId(null);
    setEditToken(null);
    setFormError(null);
    // Keep prefilled company profile locked on Step 2 when embedded with URL params
    setCurrentStep(isPrefilledFromUrl ? 2 : 1);
  };

  return (
    <div className="min-h-screen bg-canvas">
      {/* Stepper Header — Hidden when printing */}
      <div className="hidden-print sticky top-0 z-40 bg-canvas/90 backdrop-blur-md border-b border-border">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-plum-800 text-white flex items-center justify-center">
              <FileText size={15} />
            </div>
            <span className="text-sm font-bold font-outfit text-plum-950 hidden sm:inline">
              QuickNota
            </span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            {STEPS.map((step, idx) => {
              const isActive = currentStep === step.id;
              const isCompleted = currentStep > step.id;
              const canJumpBack = isCompleted && !(isPrefilledFromUrl && step.id === 1);
              return (
                <div key={step.id} className="flex items-center">
                  <button
                    type="button"
                    disabled={!canJumpBack}
                    onClick={() => {
                      if (canJumpBack) setCurrentStep(step.id);
                    }}
                    className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-plum-800 text-white'
                        : isCompleted
                          ? 'bg-violet-100 text-plum-900 hover:bg-violet-200/70 cursor-pointer'
                          : 'text-ink-subtle'
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : isCompleted
                            ? 'bg-plum-800 text-white'
                            : 'bg-surface-subtle text-ink-subtle'
                      }`}
                    >
                      {isCompleted ? '✓' : step.id}
                    </span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`w-4 sm:w-7 h-0.5 mx-1 rounded-full ${
                        currentStep > step.id ? 'bg-violet-600' : 'bg-border'
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
        {formError && (
          <div
            role="alert"
            className="hidden-print mb-5 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#FFF1F2] border border-[#FECDD3] text-sm font-medium text-[#BE123C]"
          >
            <AlertCircle size={18} className="shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* STEP 1: Company Profile */}
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="max-w-xl mx-auto"
            >
              <div className="text-center mb-7">
                <div className="inline-flex items-center justify-center w-14 h-14 bg-violet-100 text-plum-800 rounded-2xl mb-4">
                  <Building2 size={26} />
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold font-outfit text-plum-950 mb-1.5">
                  Profil Usaha Pengirim
                </h1>
                <p className="text-sm text-ink-muted">
                  Informasi ini akan ditampilkan di bagian header faktur Anda.
                </p>
              </div>

              <div className="bento-card rounded-3xl p-6 sm:p-8 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                    Nama Perusahaan / Usaha <span className="text-[#BE123C]">*</span>
                  </label>
                  <input
                    type="text"
                    value={company.name}
                    onChange={(e) => {
                      setFormError(null);
                      setCompany((p) => ({ ...p, name: e.target.value }));
                    }}
                    placeholder="PT Contoh Sukses Makmur"
                    className="w-full px-4 py-3 bg-surface-subtle border border-border rounded-xl text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                    Alamat Perusahaan
                  </label>
                  <textarea
                    rows={3}
                    value={company.address}
                    onChange={(e) => setCompany((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Jl. Sudirman No. 123&#10;Jakarta, 12345"
                    className="w-full px-4 py-3 bg-surface-subtle border border-border rounded-xl text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                      Telepon
                    </label>
                    <input
                      type="text"
                      value={company.phone}
                      onChange={(e) => setCompany((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="0812-3456-7890"
                      className="w-full px-4 py-3 bg-surface-subtle border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={company.email}
                      onChange={(e) => setCompany((p) => ({ ...p, email: e.target.value }))}
                      placeholder="billing@usaha.com"
                      className="w-full px-4 py-3 bg-surface-subtle border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end mt-6">
                <button
                  type="button"
                  onClick={handleStep1Next}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold transition-all cursor-pointer"
                >
                  Lanjut ke Faktur
                  <ArrowRight size={16} />
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Invoice Details */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <div className="bento-card rounded-3xl overflow-hidden">
                <div className="bg-violet-50 px-6 py-4 border-b border-violet-200/80 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h1 className="text-base font-bold font-outfit text-plum-950">
                      Faktur dari {company.name}
                    </h1>
                    <p className="text-xs text-ink-muted">
                      Lengkapi rincian pelanggan & item, lalu simpan dan cetak PDF.
                    </p>
                  </div>
                  <span className="text-xs font-bold px-3.5 py-1.5 bg-surface text-plum-800 rounded-full border border-violet-200">
                    {faktur.docNumber}
                  </span>
                </div>

                <div className="p-6 sm:p-8 space-y-7">
                  {/* Doc + Customer */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4 bg-surface-subtle/70 p-5 rounded-2xl border border-border">
                      <h2 className="text-xs font-bold uppercase tracking-widest text-plum-900">
                        Detail Dokumen
                      </h2>
                      <div>
                        <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                          Nomor Faktur
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={faktur.docNumber}
                            onChange={(e) => updateFaktur({ docNumber: e.target.value })}
                            className="flex-1 px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                          />
                          <button
                            type="button"
                            onClick={() => updateFaktur({ docNumber: generateDocNumber('INV') })}
                            className="px-3 py-2.5 bg-surface hover:bg-violet-100 border border-border rounded-xl text-plum-800 transition-colors cursor-pointer"
                            title="Generate Acak"
                            aria-label="Generate nomor acak"
                          >
                            <RefreshCw size={15} />
                          </button>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                          Tanggal
                        </label>
                        <input
                          type="date"
                          value={faktur.date}
                          onChange={(e) => updateFaktur({ date: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 bg-surface-subtle/70 p-5 rounded-2xl border border-border">
                      <h2 className="text-xs font-bold uppercase tracking-widest text-plum-900">
                        Ditagihkan Kepada
                      </h2>
                      <div>
                        <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                          Nama Pelanggan / Perusahaan
                        </label>
                        <input
                          type="text"
                          value={faktur.customerName || ''}
                          onChange={(e) => updateFaktur({ customerName: e.target.value })}
                          placeholder="PT Contoh Sukses"
                          className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={faktur.customerPhone || ''}
                          onChange={(e) => updateFaktur({ customerPhone: e.target.value })}
                          placeholder="Telepon (opsional)"
                          className="w-full px-3.5 py-2 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                        <input
                          type="email"
                          value={faktur.customerEmail || ''}
                          onChange={(e) => updateFaktur({ customerEmail: e.target.value })}
                          placeholder="Email (opsional)"
                          className="w-full px-3.5 py-2 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={faktur.customerAddress || ''}
                        onChange={(e) => updateFaktur({ customerAddress: e.target.value })}
                        placeholder="Alamat lengkap tujuan penagihan"
                        className="w-full px-3.5 py-2 bg-surface border border-border rounded-xl text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                      />
                    </div>
                  </div>

                  {/* Items */}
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
                      {(faktur.items ?? []).map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 bg-surface-subtle/50 rounded-2xl border border-border"
                        >
                          <div className="w-full sm:flex-1">
                            <input
                              type="text"
                              value={item.description}
                              onChange={(e) =>
                                handleItemChange(item.id, 'description', e.target.value)
                              }
                              placeholder="Nama barang atau jasa..."
                              className="w-full px-3 py-2 bg-surface border border-border rounded-xl text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                            />
                          </div>
                          <div className="flex items-center w-full sm:w-auto gap-2.5">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={item.quantity === 0 ? '' : item.quantity}
                              onChange={(e) =>
                                handleItemChange(item.id, 'quantity', e.target.value)
                              }
                              aria-label="Kuantitas"
                              placeholder="Qty"
                              className="w-20 px-2.5 py-2 bg-surface border border-border rounded-xl text-sm text-center font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                            />
                            <input
                              type="number"
                              min="0"
                              value={item.price === 0 ? '' : item.price}
                              onChange={(e) => handleItemChange(item.id, 'price', e.target.value)}
                              aria-label="Harga satuan"
                              placeholder="Harga"
                              className="flex-1 sm:w-36 px-3 py-2 bg-surface border border-border rounded-xl text-sm text-right font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                            />
                            <div className="w-32 hidden md:flex items-center justify-end font-bold text-sm text-plum-800 tabular-nums">
                              {formatCurrency(item.total)}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              className="p-2 text-ink-subtle hover:text-[#BE123C] hover:bg-[#FFF1F2] rounded-xl transition-colors cursor-pointer"
                              aria-label="Hapus baris"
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
                    signatureName={faktur.signatureName || ''}
                    signatureLocation={faktur.signatureLocation || ''}
                    signatureImage={faktur.signatureImage}
                    stampImage={faktur.stampImage}
                    onChange={(patch) => updateFaktur(patch)}
                  />

                  {/* Notes & Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pt-6 border-t border-border">
                    <div className="md:col-span-6">
                      <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                        Catatan / Keterangan
                      </label>
                      <textarea
                        rows={5}
                        value={faktur.notes || ''}
                        onChange={(e) => updateFaktur({ notes: e.target.value })}
                        placeholder="Instruksi pembayaran, ucapan terima kasih, dll."
                        className="w-full px-4 py-3 bg-surface-subtle/70 border border-border rounded-2xl text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface"
                      />
                    </div>

                    <div className="md:col-span-6 bg-violet-50/70 border border-violet-200/80 rounded-2xl p-5 space-y-3.5">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-ink-muted font-medium">Subtotal</span>
                        <span className="font-bold text-ink tabular-nums">
                          {formatCurrency(faktur.subtotal ?? 0)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm gap-4">
                        <span className="text-ink-muted font-medium">Diskon (Rp)</span>
                        <input
                          type="number"
                          min="0"
                          value={faktur.discount ? faktur.discount : ''}
                          onChange={(e) =>
                            updateFaktur({ discount: sanitizeNonNegative(e.target.value, 0) })
                          }
                          placeholder="0"
                          className="w-36 px-3 py-1.5 text-right bg-surface border border-border rounded-xl text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                      </div>
                      <div className="flex justify-between items-center text-sm gap-4">
                        <span className="text-ink-muted font-medium">Pajak (%)</span>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={faktur.tax ? faktur.tax : ''}
                          onChange={(e) =>
                            updateFaktur({
                              tax: Math.min(100, sanitizeNonNegative(e.target.value, 0)),
                            })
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
                          value={faktur.downPayment ? faktur.downPayment : ''}
                          onChange={(e) =>
                            updateFaktur({ downPayment: sanitizeNonNegative(e.target.value, 0) })
                          }
                          placeholder="0"
                          className="w-36 px-3 py-1.5 text-right bg-surface border border-border rounded-xl text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
                        />
                      </div>
                      <label className="flex items-center justify-between gap-3 text-xs font-medium text-ink-muted cursor-pointer">
                        <span>Penagihan faktur ini khusus untuk DP?</span>
                        <input
                          type="checkbox"
                          checked={Boolean(faktur.isDpBilling)}
                          onChange={(e) => updateFaktur({ isDpBilling: e.target.checked })}
                          className="w-4 h-4 accent-plum-800 rounded"
                        />
                      </label>
                      <div className="flex justify-between items-center pt-3.5 border-t border-violet-200">
                        <span className="font-bold text-plum-950 uppercase tracking-wider text-xs">
                          Total
                        </span>
                        <span className="font-bold font-outfit text-2xl text-plum-800 tabular-nums">
                          {formatCurrency(faktur.totalAmount ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2 Footer Controls */}
              <div className="flex justify-between items-center mt-6">
                {isPrefilledFromUrl ? (
                  <div className="inline-flex items-center gap-2 text-xs font-semibold text-ink-subtle">
                    <Building2 size={14} />
                    {company.name}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCurrentStep(1)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-ink-muted hover:text-plum-900 transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                    Kembali
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save size={15} />
                      Simpan & Preview
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Preview & Print */}
          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              {/* Success Banner — Hidden when printing */}
              <div className="hidden-print bg-[#ECFDF3] border border-[#BBF7D0] rounded-2xl p-4 mb-6 flex items-center gap-3">
                <CheckCircle2 size={22} className="text-[#166534] shrink-0" />
                <div>
                  <p className="text-[#166534] font-bold text-sm">Faktur berhasil disimpan!</p>
                  <p className="text-[#166534]/80 text-xs mt-0.5">
                    Anda dapat mencetak atau menyimpannya sebagai PDF A4 di bawah ini.
                  </p>
                </div>
              </div>

              {/* Print Controls — Hidden when printing */}
              <div className="hidden-print flex flex-wrap justify-between items-center gap-3 mb-6">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-ink-muted hover:text-plum-900 transition-colors cursor-pointer"
                >
                  <ArrowLeft size={16} />
                  Edit Kembali
                </button>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleCreateAnother}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-surface border border-border hover:bg-surface-subtle text-ink text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Sparkles size={15} className="text-violet-600" />
                    Buat Faktur Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Printer size={15} />
                    Cetak / Simpan PDF
                  </button>
                </div>
              </div>

              {/* A4 Printable Invoice */}
              <InvoicePreview doc={faktur} company={company} />

              <div className="hidden-print text-center mt-6">
                <p className="text-xs text-ink-subtle">
                  Dibuat dengan{' '}
                  <a
                    href="https://quicknota.rfx.web.id"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-plum-800 hover:text-violet-700 font-semibold"
                  >
                    QuickNota
                  </a>
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function EmbedFakturPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-canvas">
          <div className="w-8 h-8 border-4 border-plum-800 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <EmbedFakturForm />
    </Suspense>
  );
}
