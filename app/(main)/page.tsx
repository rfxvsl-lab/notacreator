'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { v4 as uuidv4 } from 'uuid';
import { useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  Building2,
  Check,
  Code2,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  Printer,
  Receipt,
  Save,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_COMPANY_SETTINGS,
  DocumentData,
  formatCurrency,
  formatDate,
  CompanySettings,
} from '@/lib/docStore';
import {
  getDocsAction,
  deleteDocAction,
  getSettingsAction,
  saveSettingsAction,
  getEmbedTokenAction,
} from '@/lib/actions';
import { motion, AnimatePresence } from 'motion/react';
import { useSession } from 'next-auth/react';
import { LandingView } from '@/components/LandingView';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useToast } from '@/components/ToastProvider';

type FilterType = 'all' | 'faktur' | 'kwitansi';

export default function DashboardPage() {
  const { status } = useSession();
  const router = useRouter();
  const { showToast } = useToast();

  const [docs, setDocs] = useState<DocumentData[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [settings, setSettingsState] = useState<CompanySettings>(DEFAULT_COMPANY_SETTINGS);
  const [embedToken, setEmbedToken] = useState<string>('');
  const [origin, setOrigin] = useState('');

  // UI states
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [isEmbedOpen, setIsEmbedOpen] = useState(false);
  const [embedCopied, setEmbedCopied] = useState<'iframe' | 'url' | 'script' | null>(null);
  const [usePrefilledProfile, setUsePrefilledProfile] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<DocumentData | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setOrigin(typeof window !== 'undefined' ? window.location.origin : '');
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      if (status !== 'authenticated') {
        if (status === 'unauthenticated') setLoadingData(false);
        return;
      }
      setLoadingData(true);
      try {
        const [dbDocs, dbSettings, token] = await Promise.all([
          getDocsAction(),
          getSettingsAction(),
          getEmbedTokenAction(),
        ]);
        if (mounted) {
          setDocs(dbDocs);
          setSettingsState(dbSettings);
          setEmbedToken(token || '');
        }
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
        if (mounted) {
          showToast('Gagal memuat data dashboard. Coba muat ulang halaman.', 'error');
        }
      } finally {
        if (mounted) setLoadingData(false);
      }
    };
    loadData();
    return () => {
      mounted = false;
    };
  }, [status, showToast]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteDocAction(deleteTarget.id);
      if (!res.success) {
        showToast(res.error, 'error');
        return;
      }
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      showToast('Dokumen berhasil dihapus.', 'success');
      setDeleteTarget(null);
    } catch {
      showToast('Terjadi kesalahan saat menghapus dokumen.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateNew = (type: 'faktur' | 'kwitansi') => {
    const id = uuidv4();
    router.push(`/${type}/${id}`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings.name.trim()) {
      showToast('Nama perusahaan wajib diisi.', 'error');
      return;
    }
    setSavingSettings(true);
    try {
      const res = await saveSettingsAction(settings);
      if (!res.success) {
        showToast(res.error, 'error');
        return;
      }
      setSettingsState(res.data);
      setIsSettingsOpen(false);
      showToast('Profil perusahaan berhasil disimpan.', 'success');
    } catch {
      showToast('Gagal menyimpan profil perusahaan.', 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const fakturDocs = useMemo(() => docs.filter((d) => d.type === 'faktur'), [docs]);
  const kwitansiDocs = useMemo(() => docs.filter((d) => d.type === 'kwitansi'), [docs]);

  const totalRevenue = useMemo(
    () => fakturDocs.reduce((sum, doc) => sum + (doc.totalAmount ?? 0), 0),
    [fakturDocs]
  );

  const totalReceipts = useMemo(
    () => kwitansiDocs.reduce((sum, doc) => sum + (doc.amountNumber ?? 0), 0),
    [kwitansiDocs]
  );

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docs.filter((doc) => {
      if (filterType !== 'all' && doc.type !== filterType) return false;
      if (!q) return true;
      const party = (doc.type === 'faktur' ? doc.customerName : doc.receivedFrom) || '';
      return (
        doc.docNumber.toLowerCase().includes(q) ||
        party.toLowerCase().includes(q) ||
        (doc.paymentFor || '').toLowerCase().includes(q)
      );
    });
  }, [docs, filterType, searchQuery]);

  // Loading auth state skeleton
  if (status === 'loading') {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-6">
        <div className="h-10 w-56 rounded-2xl bg-violet-100/70 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="h-44 rounded-3xl bg-violet-100/80 animate-pulse" />
          <div className="h-44 rounded-3xl bg-violet-50 animate-pulse border border-violet-200/60" />
          <div className="h-44 rounded-3xl bg-surface animate-pulse border border-border" />
        </div>
        <div className="h-72 rounded-3xl bg-surface animate-pulse border border-border" />
      </div>
    );
  }

  // Unauthenticated -> Full Bento Landing Page
  if (status === 'unauthenticated') {
    return <LandingView />;
  }

  const baseUrl = origin || process.env.NEXT_PUBLIC_APP_URL || 'https://quicknota.rfx.web.id';
  const embedParams = new URLSearchParams();
  if (embedToken) embedParams.set('token', embedToken);
  if (usePrefilledProfile && settings.name.trim()) {
    embedParams.set('name', settings.name);
    if (settings.address) embedParams.set('address', settings.address);
    if (settings.phone) embedParams.set('phone', settings.phone);
    if (settings.email) embedParams.set('email', settings.email);
  }
  const embedUrl = `${baseUrl}/embed/faktur?${embedParams.toString()}`;

  const iframeCode = `<iframe
  src="${embedUrl}"
  width="100%"
  height="920"
  style="border: none; border-radius: 16px;"
  allow="clipboard-write"
></iframe>`;

  const integrationScript = `<script>
window.addEventListener('message', function(event) {
  // Penting: selalu verifikasi origin pengirim demi keamanan
  if (event.origin !== '${baseUrl}') return;
  if (event.data && event.data.type === 'quicknota-embed-saved') {
    const payload = event.data.data;
    console.log('Faktur tersimpan:', payload);
    // Kirim ke backend Anda:
    // fetch('/api/invoices', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(payload)
    // });
  }
});
</script>`;

  const copyText = async (text: string, key: 'iframe' | 'url' | 'script') => {
    try {
      await navigator.clipboard.writeText(text);
      setEmbedCopied(key);
      showToast('Berhasil disalin ke clipboard.', 'success');
      setTimeout(() => setEmbedCopied(null), 2000);
    } catch {
      showToast('Gagal menyalin. Salin secara manual.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 w-full space-y-8">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-violet-600 mb-1.5">
            Workspace Keuangan
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold font-outfit text-plum-950 tracking-tight">
            Dashboard Dokumen
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCreateNew('faktur')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold transition-all shadow-xs active:scale-[0.98] cursor-pointer"
          >
            <FileText size={16} />
            Buat Faktur
            <ArrowUpRight size={15} />
          </button>
          <button
            type="button"
            onClick={() => handleCreateNew('kwitansi')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-violet-700 hover:bg-plum-800 text-white text-sm font-semibold transition-all shadow-xs active:scale-[0.98] cursor-pointer"
          >
            <Receipt size={16} />
            Buat Kwitansi
            <ArrowUpRight size={15} />
          </button>
        </div>
      </div>

      {/* Bento Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
        {/* Card 1: Dark Focal Card — Faktur */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="md:col-span-5 bento-card-dark rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-violet-200 mb-2">
                Total Nilai Faktur
              </p>
              {loadingData ? (
                <div className="h-9 w-44 rounded-xl bg-white/15 animate-pulse" />
              ) : (
                <p className="text-3xl sm:text-[2rem] font-bold font-outfit tabular-nums tracking-tight">
                  {formatCurrency(totalRevenue)}
                </p>
              )}
            </div>
            <div className="w-11 h-11 rounded-2xl bg-white/12 flex items-center justify-center shrink-0">
              <FileText size={20} className="text-violet-200" />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/12">
            <span className="text-xs font-medium text-violet-100/80 tabular-nums">
              {fakturDocs.length} dokumen faktur tersimpan
            </span>
            <button
              type="button"
              onClick={() => handleCreateNew('faktur')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-white bg-white/15 hover:bg-white/25 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              Faktur Baru
              <ArrowUpRight size={13} />
            </button>
          </div>
        </motion.div>

        {/* Card 2: Soft Lavender Card — Kwitansi */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="md:col-span-4 bento-card-tint rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-violet-700 mb-2">
                Total Kwitansi
              </p>
              {loadingData ? (
                <div className="h-9 w-40 rounded-xl bg-violet-200/70 animate-pulse" />
              ) : (
                <p className="text-3xl font-bold font-outfit text-plum-950 tabular-nums tracking-tight">
                  {formatCurrency(totalReceipts)}
                </p>
              )}
            </div>
            <div className="w-11 h-11 rounded-2xl bg-surface border border-violet-200 flex items-center justify-center text-violet-700 shrink-0">
              <Receipt size={20} />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-violet-200/70">
            <span className="text-xs font-medium text-ink-muted tabular-nums">
              {kwitansiDocs.length} kwitansi diterbitkan
            </span>
            <button
              type="button"
              onClick={() => handleCreateNew('kwitansi')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-plum-800 bg-surface hover:bg-violet-100 border border-violet-200 px-3.5 py-1.5 rounded-full transition-colors cursor-pointer"
            >
              Kwitansi Baru
              <ArrowUpRight size={13} />
            </button>
          </div>
        </motion.div>

        {/* Card 3: Quick Tools & Profile */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-3 bento-card rounded-3xl p-6 flex flex-col justify-between gap-5"
        >
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-ink-subtle mb-2">
              <Building2 size={14} className="text-violet-600" />
              Profil Aktif
            </div>
            <p className="text-base font-bold font-outfit text-ink truncate" title={settings.name}>
              {settings.name || 'Belum diatur'}
            </p>
            <p className="text-xs text-ink-muted truncate mt-0.5">
              {settings.email || 'Atur email & alamat usaha'}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-surface-subtle hover:bg-violet-100/70 text-ink text-xs font-semibold transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Settings size={14} className="text-violet-700" />
                Profil Perusahaan
              </span>
              <ArrowUpRight size={14} className="text-ink-subtle" />
            </button>
            <button
              type="button"
              onClick={() => setIsEmbedOpen(true)}
              className="w-full inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-violet-50 hover:bg-violet-100 border border-violet-200 text-plum-800 text-xs font-semibold transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Code2 size={14} className="text-violet-700" />
                Kode Embed Iframe
              </span>
              <ArrowUpRight size={14} className="text-violet-700" />
            </button>
          </div>
        </motion.div>
      </div>

      {/* Documents History Bento Table */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14 }}
        className="bento-card rounded-3xl overflow-hidden"
      >
        <div className="p-5 sm:p-6 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold font-outfit text-plum-950 mr-2">Riwayat Dokumen</h2>
            <div className="inline-flex items-center bg-surface-subtle p-1 rounded-full border border-border">
              {(
                [
                  { id: 'all', label: `Semua (${docs.length})` },
                  { id: 'faktur', label: `Faktur (${fakturDocs.length})` },
                  { id: 'kwitansi', label: `Kwitansi (${kwitansiDocs.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterType(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    filterType === tab.id
                      ? 'bg-plum-800 text-white shadow-xs'
                      : 'text-ink-muted hover:text-plum-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nomor atau nama klien..."
              aria-label="Cari dokumen"
              className="w-full pl-9 pr-4 py-2 rounded-full bg-surface-subtle border border-border text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-subtle/80 text-ink-subtle text-[11px] uppercase tracking-widest font-bold border-b border-border">
                <th className="px-6 py-3.5">Jenis</th>
                <th className="px-6 py-3.5">Nomor</th>
                <th className="px-6 py-3.5">Klien / Penerima</th>
                <th className="px-6 py-3.5">Tanggal</th>
                <th className="px-6 py-3.5 text-right">Nominal</th>
                <th className="px-6 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {loadingData ? (
                Array.from({ length: 3 }).map((_, idx) => (
                  <tr key={idx}>
                    <td colSpan={6} className="px-6 py-4">
                      <div className="h-8 rounded-xl bg-surface-subtle animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center max-w-sm mx-auto space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-violet-50 border border-violet-200 text-violet-600 flex items-center justify-center">
                        <FileText size={26} />
                      </div>
                      <p className="text-sm font-bold text-ink">
                        {docs.length === 0
                          ? 'Belum ada dokumen yang dibuat'
                          : 'Tidak ada dokumen yang cocok dengan pencarian'}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {docs.length === 0
                          ? 'Mulai buat faktur atau kwitansi pertama Anda, lalu cetak langsung ke PDF A4.'
                          : 'Coba ubah filter jenis dokumen atau kata kunci pencarian.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDocs.map((doc) => (
                  <tr key={doc.id} className="hover:bg-violet-50/50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      {doc.type === 'faktur' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-plum-800 text-white">
                          <FileText size={12} />
                          Faktur
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-100 text-plum-800 border border-violet-200">
                          <Receipt size={12} />
                          Kwitansi
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-ink whitespace-nowrap">
                      {doc.docNumber || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-ink-muted max-w-[220px] truncate">
                      {(doc.type === 'faktur' ? doc.customerName : doc.receivedFrom) || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-ink-subtle whitespace-nowrap">
                      {formatDate(doc.date)}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-plum-950 text-right tabular-nums whitespace-nowrap">
                      {formatCurrency(
                        doc.type === 'faktur' ? (doc.totalAmount ?? 0) : (doc.amountNumber ?? 0)
                      )}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          href={`/${doc.type}/${doc.id}?print=true`}
                          className="p-2 text-ink-muted hover:text-plum-900 hover:bg-violet-100 rounded-xl transition-colors"
                          title="Cetak / Preview"
                          aria-label={`Cetak ${doc.docNumber}`}
                        >
                          <Printer size={16} />
                        </Link>
                        <Link
                          href={`/${doc.type}/${doc.id}`}
                          className="p-2 text-violet-700 hover:text-plum-900 hover:bg-violet-100 rounded-xl transition-colors"
                          title="Edit"
                          aria-label={`Edit ${doc.docNumber}`}
                        >
                          <Edit3 size={16} />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          className="p-2 text-[#BE123C] hover:bg-[#FFF1F2] rounded-xl transition-colors cursor-pointer"
                          title="Hapus"
                          aria-label={`Hapus ${doc.docNumber}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.section>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-plum-950/45 backdrop-blur-xs p-4 hidden-print"
            role="dialog"
            aria-modal="true"
            aria-labelledby="settings-modal-title"
          >
            <motion.form
              onSubmit={handleSaveSettings}
              initial={{ scale: 0.96, y: 14 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 14 }}
              className="bg-surface rounded-3xl shadow-xl w-full max-w-md overflow-hidden border border-border"
            >
              <div className="px-6 py-4 border-b border-border flex justify-between items-center bg-violet-50">
                <h2
                  id="settings-modal-title"
                  className="text-lg font-bold text-plum-950 font-outfit flex items-center gap-2"
                >
                  <Settings size={18} className="text-violet-700" />
                  Profil Perusahaan
                </h2>
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="text-ink-subtle hover:text-ink p-1.5 rounded-full hover:bg-white transition-colors"
                  aria-label="Tutup modal profil"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                    Nama Perusahaan <span className="text-[#BE123C]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={settings.name}
                    onChange={(e) => setSettingsState({ ...settings, name: e.target.value })}
                    placeholder="PT Contoh Sukses Makmur"
                    className="w-full px-3.5 py-2.5 bg-surface-subtle border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                    Alamat
                  </label>
                  <textarea
                    rows={3}
                    value={settings.address}
                    onChange={(e) => setSettingsState({ ...settings, address: e.target.value })}
                    placeholder="Jl. Sudirman No. 123&#10;Jakarta Selatan"
                    className="w-full px-3.5 py-2.5 bg-surface-subtle border border-border rounded-xl text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface transition-all"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                      Telepon
                    </label>
                    <input
                      type="text"
                      value={settings.phone}
                      onChange={(e) => setSettingsState({ ...settings, phone: e.target.value })}
                      placeholder="0812-3456-7890"
                      className="w-full px-3.5 py-2.5 bg-surface-subtle border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      value={settings.email}
                      onChange={(e) => setSettingsState({ ...settings, email: e.target.value })}
                      placeholder="billing@perusahaan.com"
                      className="w-full px-3.5 py-2.5 bg-surface-subtle border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600 focus:bg-surface transition-all"
                    />
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t border-border bg-surface-subtle flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4 py-2 rounded-full text-sm font-semibold text-ink-muted hover:text-ink transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <Save size={15} />
                  {savingSettings ? 'Menyimpan...' : 'Simpan Profil'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Embed Code Generator Modal */}
      <AnimatePresence>
        {isEmbedOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-plum-950/45 backdrop-blur-xs p-4 hidden-print"
            role="dialog"
            aria-modal="true"
            aria-labelledby="embed-modal-title"
          >
            <motion.div
              initial={{ scale: 0.96, y: 14 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96, y: 14 }}
              className="bg-surface rounded-3xl shadow-xl w-full max-w-2xl overflow-hidden border border-border max-h-[90vh] flex flex-col"
            >
              <div className="px-6 py-4 border-b border-border flex justify-between items-center bg-violet-50 shrink-0">
                <h2
                  id="embed-modal-title"
                  className="text-lg font-bold text-plum-950 font-outfit flex items-center gap-2"
                >
                  <Code2 size={18} className="text-violet-700" />
                  Embed Code Generator
                </h2>
                <button
                  type="button"
                  onClick={() => setIsEmbedOpen(false)}
                  className="text-ink-subtle hover:text-ink p-1.5 rounded-full hover:bg-white transition-colors"
                  aria-label="Tutup modal embed"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto">
                <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4 text-sm text-plum-900">
                  Link embed dilindungi <strong>token tanda tangan (HMAC)</strong> sehingga faktur
                  yang dibuat dari iframe Anda masuk ke dashboard ini tanpa mengekspos ID akun
                  mentah.
                </div>

                <label
                  htmlFor="prefillToggle"
                  className="bg-surface border border-border rounded-2xl p-4 flex items-start gap-3 cursor-pointer hover:border-violet-200 transition-colors"
                >
                  <input
                    type="checkbox"
                    id="prefillToggle"
                    checked={usePrefilledProfile}
                    onChange={(e) => setUsePrefilledProfile(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-plum-800 rounded"
                  />
                  <div>
                    <span className="text-sm font-bold text-ink block mb-0.5">
                      Gunakan Profil Perusahaan Saya (Terkunci)
                    </span>
                    <span className="text-xs text-ink-muted leading-relaxed block">
                      Jika dicentang, nama dan alamat usaha Anda otomatis terpasang di faktur.
                      Matikan opsi ini untuk mode white-label agar pengguna embed mengisi profilnya
                      sendiri.
                    </span>
                  </div>
                </label>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      Kode Iframe
                    </label>
                    <button
                      type="button"
                      onClick={() => copyText(iframeCode, 'iframe')}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {embedCopied === 'iframe' ? (
                        <>
                          <Check size={13} /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy size={13} /> Salin Iframe
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="bg-plum-950 text-violet-100 p-4 rounded-2xl text-xs font-mono overflow-x-auto whitespace-pre-wrap break-all leading-relaxed">
                    {iframeCode}
                  </pre>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
                    Tautan Langsung Embed
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={embedUrl}
                      className="flex-1 px-3.5 py-2.5 bg-surface-subtle border border-border rounded-xl text-xs font-mono text-ink-muted truncate"
                    />
                    <button
                      type="button"
                      onClick={() => copyText(embedUrl, 'url')}
                      className="px-3.5 py-2.5 bg-surface-subtle hover:bg-violet-100 border border-border rounded-xl text-ink transition-colors cursor-pointer"
                      title="Salin tautan"
                    >
                      {embedCopied === 'url' ? <Check size={15} /> : <Copy size={15} />}
                    </button>
                    <a
                      href={embedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2.5 bg-plum-800 hover:bg-plum-900 text-white rounded-xl transition-colors inline-flex items-center"
                      title="Buka di tab baru"
                    >
                      <ExternalLink size={15} />
                    </a>
                  </div>
                </div>

                <div className="border-t border-border pt-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
                      Integrasi Event postMessage (Aman dengan Cek Origin)
                    </h3>
                    <button
                      type="button"
                      onClick={() => copyText(integrationScript, 'script')}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-subtle hover:bg-violet-100 border border-border text-plum-800 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {embedCopied === 'script' ? (
                        <>
                          <Check size={13} /> Tersalin
                        </>
                      ) : (
                        <>
                          <Copy size={13} /> Salin Script
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="bg-plum-950 text-violet-100 p-4 rounded-2xl text-xs font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed">
                    {integrationScript}
                  </pre>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-border bg-surface-subtle flex justify-end shrink-0">
                <button
                  type="button"
                  onClick={() => setIsEmbedOpen(false)}
                  className="px-5 py-2 rounded-full bg-plum-800 hover:bg-plum-900 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Dokumen?"
        description={`Dokumen "${deleteTarget?.docNumber || ''}" akan dihapus permanen dari riwayat akun Anda. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
