export type DocType = 'faktur' | 'kwitansi';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  price: number;
  total: number;
}

export interface CompanySettings {
  name: string;
  address: string;
  phone: string;
  email: string;
}

export interface DocumentData {
  id: string;
  type: DocType;
  createdAt: number;
  updatedAt: number;

  docNumber: string;
  date: string;

  senderProfile?: CompanySettings;

  // For Faktur
  customerName?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  items?: InvoiceItem[];
  subtotal?: number;
  discount?: number;
  tax?: number;
  downPayment?: number;
  isDpBilling?: boolean;
  totalAmount?: number;
  notes?: string;

  // For Kwitansi
  receivedFrom?: string;
  paymentFor?: string;
  amountNumber?: number;
  amountText?: string;

  // Shared Print specific
  signatureName?: string;
  signatureLocation?: string;
  signatureImage?: string;
  stampImage?: string;
}

export const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  name: 'Perusahaan Anda',
  address: 'Jl. Contoh Alamat No. 123\nJakarta, Indonesia',
  phone: '',
  email: 'info@perusahaan.com',
};

export const formatCurrency = (amount: number): string => {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(safe);
};

export const formatDate = (dateStr?: string | null): string => {
  if (!dateStr) return '-';
  // Parse YYYY-MM-DD in local time to prevent UTC day shift
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const date = isoMatch
    ? new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]))
    : new Date(dateStr);

  if (Number.isNaN(date.getTime())) {
    return dateStr;
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
};
