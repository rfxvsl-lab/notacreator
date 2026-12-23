'use client';

import { AlertTriangle, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-plum-950/45 backdrop-blur-xs p-4 hidden-print"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
          <motion.div
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            className="bg-surface border border-border rounded-3xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="w-11 h-11 rounded-2xl bg-[#FFF1F2] text-[#BE123C] flex items-center justify-center shrink-0">
                  <AlertTriangle size={22} />
                </div>
                <button
                  type="button"
                  onClick={onCancel}
                  className="text-ink-subtle hover:text-ink p-1.5 rounded-full hover:bg-surface-subtle transition-colors"
                  aria-label="Tutup dialog"
                >
                  <X size={18} />
                </button>
              </div>
              <h3 id="confirm-modal-title" className="text-lg font-bold font-outfit text-ink mb-1.5">
                {title}
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">{description}</p>
            </div>
            <div className="px-6 py-4 bg-surface-subtle border-t border-border flex justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="px-4 py-2 rounded-full text-sm font-semibold text-ink-muted hover:text-ink hover:bg-white transition-colors"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className="px-5 py-2 rounded-full text-sm font-semibold bg-[#BE123C] hover:bg-[#9F1239] text-white transition-colors disabled:opacity-60"
              >
                {loading ? 'Memproses...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
