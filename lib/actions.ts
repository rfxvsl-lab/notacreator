'use server';

import { auth } from '@/auth';
import { db } from './db';
import { companySettings, documents } from './db/schema';
import { and, desc, eq } from 'drizzle-orm';
import {
  DEFAULT_COMPANY_SETTINGS,
  type CompanySettings,
  type DocumentData,
  type InvoiceItem,
} from './docStore';
import { calculateFakturTotals, sanitizeNonNegative } from './invoiceUtils';
import { companySettingsSchema, documentInputSchema } from './validation';
import { signEmbedOwnerToken } from './embedToken';

export async function getSessionUserId(): Promise<string | undefined> {
  const session = await auth();
  return session?.user?.id;
}

export async function getEmbedTokenAction(): Promise<string | null> {
  const userId = await getSessionUserId();
  if (!userId) return null;
  return signEmbedOwnerToken(userId);
}

function mapDbDocToClient(doc: typeof documents.$inferSelect): DocumentData {
  return {
    id: doc.id,
    type: doc.type as 'faktur' | 'kwitansi',
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    docNumber: doc.docNumber,
    date: doc.date,
    senderProfile: (doc.senderProfile as CompanySettings | null) ?? undefined,
    customerName: doc.customerName ?? undefined,
    customerAddress: doc.customerAddress ?? undefined,
    customerPhone: doc.customerPhone ?? undefined,
    customerEmail: doc.customerEmail ?? undefined,
    items: (doc.items as InvoiceItem[] | null) ?? undefined,
    subtotal: doc.subtotal ?? undefined,
    discount: doc.discount ?? undefined,
    tax: doc.tax ?? undefined,
    downPayment: doc.downPayment ?? undefined,
    isDpBilling: doc.isDpBilling ?? undefined,
    totalAmount: doc.totalAmount ?? undefined,
    notes: doc.notes ?? undefined,
    receivedFrom: doc.receivedFrom ?? undefined,
    paymentFor: doc.paymentFor ?? undefined,
    amountNumber: doc.amountNumber ?? undefined,
    amountText: doc.amountText ?? undefined,
    signatureName: doc.signatureName ?? undefined,
    signatureLocation: doc.signatureLocation ?? undefined,
    signatureImage: doc.signatureImage ?? undefined,
    stampImage: doc.stampImage ?? undefined,
  };
}

export async function getDocsAction(): Promise<DocumentData[]> {
  const userId = await getSessionUserId();
  if (!userId) return [];

  const docs = await db
    .select()
    .from(documents)
    .where(eq(documents.userId, userId))
    .orderBy(desc(documents.updatedAt));

  return docs.map(mapDbDocToClient);
}

export async function getDocAction(id: string): Promise<DocumentData | null> {
  const userId = await getSessionUserId();
  if (!userId || !id || id.length > 100) return null;

  const docs = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.userId, userId)))
    .limit(1);

  const doc = docs[0];
  if (!doc) return null;

  return mapDbDocToClient(doc);
}

export async function saveDocAction(
  rawDoc: DocumentData
): Promise<{ success: true; id: string } | { success: false; error: string }> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: 'Silakan masuk terlebih dahulu.' };
  }

  const parsed = documentInputSchema.safeParse(rawDoc);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      success: false,
      error: firstIssue?.message || 'Data dokumen tidak valid.',
    };
  }

  const doc = parsed.data;

  // Anti-IDOR ownership check before update
  const existingRows = await db
    .select({ id: documents.id, userId: documents.userId, createdAt: documents.createdAt })
    .from(documents)
    .where(eq(documents.id, doc.id))
    .limit(1);

  const existing = existingRows[0];
  if (existing && existing.userId !== userId) {
    return { success: false, error: 'Anda tidak memiliki akses ke dokumen ini.' };
  }

  const now = Date.now();
  const isFaktur = doc.type === 'faktur';
  const calculated = isFaktur
    ? calculateFakturTotals({
        items: doc.items ?? [],
        discount: doc.discount ?? 0,
        tax: doc.tax ?? 0,
        downPayment: doc.downPayment ?? 0,
        isDpBilling: doc.isDpBilling ?? false,
      })
    : null;

  const dataToSave = {
    userId,
    type: doc.type,
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now,
    docNumber: doc.docNumber,
    date: doc.date,
    senderProfile: doc.senderProfile ?? null,
    customerName: doc.customerName ?? null,
    customerAddress: doc.customerAddress ?? null,
    customerPhone: doc.customerPhone ?? null,
    customerEmail: doc.customerEmail ?? null,
    items: calculated ? calculated.items : null,
    subtotal: calculated ? calculated.subtotal : null,
    discount: calculated ? calculated.discount : null,
    tax: calculated ? calculated.tax : null,
    downPayment: calculated ? calculated.downPayment : null,
    isDpBilling: isFaktur ? Boolean(doc.isDpBilling) : null,
    totalAmount: calculated ? calculated.totalAmount : null,
    notes: doc.notes ?? null,
    receivedFrom: doc.receivedFrom ?? null,
    paymentFor: doc.paymentFor ?? null,
    amountNumber: !isFaktur ? sanitizeNonNegative(doc.amountNumber, 0) : null,
    amountText: !isFaktur ? (doc.amountText ?? null) : null,
    signatureName: doc.signatureName ?? null,
    signatureLocation: doc.signatureLocation ?? null,
    signatureImage: doc.signatureImage ?? null,
    stampImage: doc.stampImage ?? null,
  };

  if (existing) {
    await db
      .update(documents)
      .set(dataToSave)
      .where(and(eq(documents.id, doc.id), eq(documents.userId, userId)));
  } else {
    await db.insert(documents).values({ id: doc.id, ...dataToSave });
  }

  return { success: true, id: doc.id };
}

export async function deleteDocAction(
  id: string
): Promise<{ success: true } | { success: false; error: string }> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: 'Silakan masuk terlebih dahulu.' };
  }
  if (!id || id.length > 100) {
    return { success: false, error: 'ID dokumen tidak valid.' };
  }

  await db
    .delete(documents)
    .where(and(eq(documents.id, id), eq(documents.userId, userId)));

  return { success: true };
}

export async function getSettingsAction(): Promise<CompanySettings> {
  const userId = await getSessionUserId();
  if (!userId) return DEFAULT_COMPANY_SETTINGS;

  const res = await db
    .select()
    .from(companySettings)
    .where(eq(companySettings.userId, userId))
    .limit(1);

  if (res.length > 0) {
    return {
      name: res[0].name,
      address: res[0].address,
      phone: res[0].phone,
      email: res[0].email,
    };
  }
  return DEFAULT_COMPANY_SETTINGS;
}

export async function saveSettingsAction(
  rawSettings: CompanySettings
): Promise<{ success: true; data: CompanySettings } | { success: false; error: string }> {
  const userId = await getSessionUserId();
  if (!userId) {
    return { success: false, error: 'Silakan masuk terlebih dahulu.' };
  }

  const parsed = companySettingsSchema.safeParse(rawSettings);
  if (!parsed.success) {
    return {
      success: false,
      error: parsed.error.issues[0]?.message || 'Profil perusahaan tidak valid.',
    };
  }

  const settings = parsed.data;
  const existing = await db
    .select({ userId: companySettings.userId })
    .from(companySettings)
    .where(eq(companySettings.userId, userId))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(companySettings)
      .set({
        name: settings.name,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
      })
      .where(eq(companySettings.userId, userId));
  } else {
    await db.insert(companySettings).values({
      userId,
      name: settings.name,
      address: settings.address,
      phone: settings.phone,
      email: settings.email,
    });
  }

  return { success: true, data: settings };
}
