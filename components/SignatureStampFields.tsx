'use client';

import { useState } from 'react';
import { Trash2, Upload } from 'lucide-react';

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

interface SignatureStampFieldsProps {
  signatureName: string;
  signatureLocation: string;
  signatureImage?: string;
  stampImage?: string;
  onChange: (patch: {
    signatureName?: string;
    signatureLocation?: string;
    signatureImage?: string;
    stampImage?: string;
  }) => void;
}

export function SignatureStampFields({
  signatureName,
  signatureLocation,
  signatureImage,
  stampImage,
  onChange,
}: SignatureStampFieldsProps) {
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = (
    field: 'signatureImage' | 'stampImage',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setUploadError('Format gambar harus PNG, JPG, atau WebP (SVG tidak diizinkan).');
      e.target.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError('Ukuran gambar maksimal 2MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        onChange({ [field]: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      {uploadError && (
        <div
          role="alert"
          className="px-4 py-2.5 rounded-xl bg-[#FFF1F2] border border-[#FECDD3] text-xs font-semibold text-[#BE123C]"
        >
          {uploadError}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Signature */}
        <div className="space-y-4 bg-surface-subtle/70 p-5 rounded-2xl border border-border">
          <h3 className="text-xs font-bold text-plum-900 uppercase tracking-widest">
            Tanda Tangan
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Nama Penandatangan
              </label>
              <input
                type="text"
                value={signatureName}
                onChange={(e) => onChange({ signatureName: e.target.value })}
                placeholder="Budi Santoso"
                className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-ink-muted mb-1.5">
                Kota / Lokasi
              </label>
              <input
                type="text"
                value={signatureLocation}
                onChange={(e) => onChange({ signatureLocation: e.target.value })}
                placeholder="Jakarta"
                className="w-full px-3.5 py-2.5 bg-surface border border-border rounded-xl text-sm text-ink focus:outline-none focus:ring-2 focus:ring-violet-600/20 focus:border-violet-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">
              Gambar Tanda Tangan (PNG/JPG/WebP, maks 2MB)
            </label>
            {signatureImage ? (
              <div className="relative inline-flex items-center border border-border rounded-xl p-2.5 bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={signatureImage} alt="Tanda Tangan" className="h-16 object-contain" />
                <button
                  type="button"
                  onClick={() => onChange({ signatureImage: '' })}
                  className="absolute -top-2 -right-2 bg-[#BE123C] text-white rounded-full p-1.5 hover:bg-[#9F1239] shadow-xs cursor-pointer"
                  aria-label="Hapus tanda tangan"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl border border-dashed border-violet-200 bg-surface hover:bg-violet-50 text-xs font-semibold text-plum-800 cursor-pointer transition-colors">
                <Upload size={15} className="text-violet-600" />
                Pilih Gambar Tanda Tangan
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFileChange('signatureImage', e)}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Stamp */}
        <div className="space-y-4 bg-surface-subtle/70 p-5 rounded-2xl border border-border">
          <h3 className="text-xs font-bold text-plum-900 uppercase tracking-widest">
            Stempel Perusahaan
          </h3>
          <div>
            <label className="block text-xs font-semibold text-ink-muted mb-1.5">
              Gambar Stempel (PNG Transparan disarankan, maks 2MB)
            </label>
            {stampImage ? (
              <div className="relative inline-flex items-center border border-border rounded-xl p-2.5 bg-surface">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={stampImage}
                  alt="Stempel Perusahaan"
                  className="h-16 object-contain mix-blend-multiply"
                />
                <button
                  type="button"
                  onClick={() => onChange({ stampImage: '' })}
                  className="absolute -top-2 -right-2 bg-[#BE123C] text-white rounded-full p-1.5 hover:bg-[#9F1239] shadow-xs cursor-pointer"
                  aria-label="Hapus stempel"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl border border-dashed border-violet-200 bg-surface hover:bg-violet-50 text-xs font-semibold text-plum-800 cursor-pointer transition-colors">
                <Upload size={15} className="text-violet-600" />
                Pilih Gambar Stempel
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => handleFileChange('stampImage', e)}
                  className="hidden"
                />
              </label>
            )}
          </div>
          <p className="text-xs text-ink-subtle leading-relaxed">
            Stempel otomatis diposisikan miring halus di atas area tanda tangan pada dokumen cetak
            A4.
          </p>
        </div>
      </div>
    </div>
  );
}
