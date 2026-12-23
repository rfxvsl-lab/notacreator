import { z } from 'zod';

// Only allow raster PNG, JPEG, or WebP base64 data URIs up to ~2.7MB base64 (~2MB file).
// Explicitly blocks SVG data URIs to prevent stored XSS.
const RASTER_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;

export const safeImageSchema = z
  .string()
  .max(2_900_000, 'Ukuran gambar terlalu besar (maksimal 2MB)')
  .refine(
    (val) => val === '' || RASTER_DATA_URL_REGEX.test(val),
    'Format gambar harus PNG, JPG, atau WebP (SVG tidak diizinkan)'
  )
  .optional()
  .nullable()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const companySettingsSchema = z.object({
  name: z.string().trim().min(1, 'Nama perusahaan wajib diisi').max(160),
  address: z.string().trim().max(500).default(''),
  phone: z.string().trim().max(50).default(''),
  email: z
    .string()
    .trim()
    .max(160)
    .refine(
      (val) => val === '' || z.string().email().safeParse(val).success,
      'Format email tidak valid'
    )
    .default(''),
});

export const invoiceItemSchema = z.object({
  id: z.string().trim().min(1).max(100),
  description: z.string().max(300).default(''),
  quantity: z.coerce.number().finite().min(0).max(1_000_000).default(0),
  price: z.coerce.number().finite().min(0).max(1_000_000_000_000).default(0),
  total: z.coerce.number().finite().min(0).max(1_000_000_000_000).default(0),
});

export const documentInputSchema = z.object({
  id: z.string().trim().min(1).max(100),
  type: z.enum(['faktur', 'kwitansi']),
  createdAt: z.number().int().nonnegative().optional(),
  updatedAt: z.number().int().nonnegative().optional(),
  docNumber: z.string().trim().min(1, 'Nomor dokumen wajib diisi').max(80),
  date: z.string().trim().min(1, 'Tanggal wajib diisi').max(40),

  senderProfile: companySettingsSchema.optional().nullable(),

  // Faktur fields
  customerName: z.string().trim().max(160).optional().nullable(),
  customerAddress: z.string().trim().max(600).optional().nullable(),
  customerPhone: z.string().trim().max(60).optional().nullable(),
  customerEmail: z.string().trim().max(160).optional().nullable(),
  items: z.array(invoiceItemSchema).max(200).optional().nullable(),
  subtotal: z.coerce.number().finite().min(0).optional().nullable(),
  discount: z.coerce.number().finite().min(0).optional().nullable(),
  tax: z.coerce.number().finite().min(0).max(100).optional().nullable(),
  downPayment: z.coerce.number().finite().min(0).optional().nullable(),
  isDpBilling: z.boolean().optional().nullable(),
  totalAmount: z.coerce.number().finite().min(0).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),

  // Kwitansi fields
  receivedFrom: z.string().trim().max(160).optional().nullable(),
  paymentFor: z.string().trim().max(600).optional().nullable(),
  amountNumber: z.coerce.number().finite().min(0).max(1_000_000_000_000).optional().nullable(),
  amountText: z.string().trim().max(500).optional().nullable(),

  // Print signature / stamp
  signatureName: z.string().trim().max(120).optional().nullable(),
  signatureLocation: z.string().trim().max(120).optional().nullable(),
  signatureImage: safeImageSchema,
  stampImage: safeImageSchema,
});

export const embedDocumentPayloadSchema = documentInputSchema
  .omit({ id: true, type: true })
  .extend({
    id: z.string().trim().max(100).optional(),
    type: z.enum(['faktur', 'kwitansi']).default('faktur'),
    embedToken: z.string().trim().max(500).optional().nullable(),
    editToken: z.string().trim().max(500).optional().nullable(),
    senderProfile: companySettingsSchema.optional().nullable(),
  });
