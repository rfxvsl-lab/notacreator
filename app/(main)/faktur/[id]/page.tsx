import Link from 'next/link';
import { auth, signIn } from '@/auth';
import { getDocAction, getSettingsAction } from '@/lib/actions';
import { generateDocNumber, getLocalTodayISO } from '@/lib/invoiceUtils';
import { InvoiceEditor } from '@/components/InvoiceEditor';
import { ArrowUpRight, Lock } from 'lucide-react';
import type { DocumentData } from '@/lib/docStore';

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ print?: string }>;
}

export default async function FakturDetailPage({ params, searchParams }: PageProps) {
  const session = await auth();
  const { id } = await params;
  const query = await searchParams;

  if (!session?.user?.id) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-violet-100 text-plum-800 flex items-center justify-center mx-auto">
          <Lock size={24} />
        </div>
        <h1 className="text-2xl font-bold font-outfit text-plum-950">Masuk untuk Mengelola Faktur</h1>
        <p className="text-sm text-ink-muted leading-relaxed">
          Anda perlu masuk dengan akun Google untuk menyimpan dan mengelola faktur di dashboard
          pribadi Anda.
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
              Masuk dengan Google
              <ArrowUpRight size={15} />
            </button>
          </form>
          <Link
            href="/embed/faktur"
            className="inline-flex items-center px-5 py-3 rounded-full border border-border bg-surface hover:bg-surface-subtle text-sm font-semibold text-ink transition-colors"
          >
            Coba Mode Cepat
          </Link>
        </div>
      </div>
    );
  }

  const [existingDoc, settings] = await Promise.all([getDocAction(id), getSettingsAction()]);

  const now = Date.now();
  const initialDoc: DocumentData =
    existingDoc && existingDoc.type === 'faktur'
      ? existingDoc
      : {
          id,
          type: 'faktur',
          createdAt: now,
          updatedAt: now,
          docNumber: generateDocNumber('INV'),
          date: getLocalTodayISO(),
          customerName: '',
          customerAddress: '',
          customerPhone: '',
          customerEmail: '',
          items: [{ id: crypto.randomUUID(), description: '', quantity: 1, price: 0, total: 0 }],
          subtotal: 0,
          discount: 0,
          tax: 0,
          downPayment: 0,
          isDpBilling: false,
          totalAmount: 0,
          notes: 'Terima kasih atas kepercayaan Anda.',
          signatureName: '',
          signatureLocation: '',
        };

  return (
    <InvoiceEditor
      initialDoc={initialDoc}
      company={settings}
      defaultPrintMode={query.print === 'true'}
    />
  );
}
