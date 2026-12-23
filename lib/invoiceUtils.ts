import type { InvoiceItem } from './docStore';

export function getLocalTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateDocNumber(prefix: 'INV' | 'KWT'): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const rand = String(Math.floor(100 + Math.random() * 900));
  return `${prefix}-${y}${m}-${rand}`;
}

export function sanitizeNonNegative(value: unknown, fallback = 0): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return num;
}

export interface FakturTotals {
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  tax: number;
  taxAmount: number;
  grandTotal: number;
  downPayment: number;
  totalAmount: number;
}

export function calculateFakturTotals(input: {
  items?: InvoiceItem[];
  discount?: number;
  tax?: number;
  downPayment?: number;
  isDpBilling?: boolean;
}): FakturTotals {
  const safeItems = (input.items ?? []).map((item) => {
    const quantity = sanitizeNonNegative(item.quantity, 0);
    const price = sanitizeNonNegative(item.price, 0);
    const total = Math.round(quantity * price * 100) / 100;
    return {
      ...item,
      quantity,
      price,
      total,
    };
  });

  const subtotal = safeItems.reduce((sum, item) => sum + item.total, 0);
  const rawDiscount = sanitizeNonNegative(input.discount, 0);
  const discount = Math.min(rawDiscount, subtotal);
  const rawTax = sanitizeNonNegative(input.tax, 0);
  const tax = Math.min(rawTax, 100);
  const taxableBase = Math.max(0, subtotal - discount);
  const taxAmount = Math.round(taxableBase * (tax / 100));
  const grandTotal = Math.max(0, taxableBase + taxAmount);

  const downPayment = sanitizeNonNegative(input.downPayment, 0);
  let totalAmount = grandTotal;

  if (downPayment > 0) {
    if (input.isDpBilling) {
      totalAmount = Math.min(downPayment, grandTotal > 0 ? grandTotal : downPayment);
    } else {
      totalAmount = Math.max(0, grandTotal - downPayment);
    }
  }

  return {
    items: safeItems,
    subtotal,
    discount,
    tax,
    taxAmount,
    grandTotal,
    downPayment,
    totalAmount,
  };
}

const ONES = [
  '',
  'Satu',
  'Dua',
  'Tiga',
  'Empat',
  'Lima',
  'Enam',
  'Tujuh',
  'Delapan',
  'Sembilan',
  'Sepuluh',
  'Sebelas',
];

function convertChunk(n: number): string {
  if (n < 12) return ONES[n];
  if (n < 20) return `${ONES[n - 10]} Belas`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const rem = n % 10;
    return `${ONES[tens]} Puluh${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  if (n < 200) {
    const rem = n - 100;
    return `Seratus${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  if (n < 1000) {
    const hundreds = Math.floor(n / 100);
    const rem = n % 100;
    return `${ONES[hundreds]} Ratus${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  if (n < 2000) {
    const rem = n - 1000;
    return `Seribu${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  if (n < 1_000_000) {
    const thousands = Math.floor(n / 1000);
    const rem = n % 1000;
    return `${convertChunk(thousands)} Ribu${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const millions = Math.floor(n / 1_000_000);
    const rem = n % 1_000_000;
    return `${convertChunk(millions)} Juta${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  if (n < 1_000_000_000_000) {
    const billions = Math.floor(n / 1_000_000_000);
    const rem = n % 1_000_000_000;
    return `${convertChunk(billions)} Miliar${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  if (n < 1_000_000_000_000_000) {
    const trillions = Math.floor(n / 1_000_000_000_000);
    const rem = n % 1_000_000_000_000;
    return `${convertChunk(trillions)} Triliun${rem > 0 ? ` ${convertChunk(rem)}` : ''}`;
  }
  return '';
}

export function numberToTerbilangID(amount: number): string {
  const safe = Math.floor(sanitizeNonNegative(amount, 0));
  if (safe === 0) return 'Nol Rupiah';
  const words = convertChunk(safe).replace(/\s+/g, ' ').trim();
  return words ? `${words} Rupiah` : '';
}
