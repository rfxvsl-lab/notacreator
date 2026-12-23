import { db } from '@/lib/db';
import { documents, users } from '@/lib/db/schema';
import {
  signEmbedDocToken,
  verifyEmbedDocToken,
  verifyEmbedOwnerToken,
} from '@/lib/embedToken';
import { calculateFakturTotals, getLocalTodayISO, sanitizeNonNegative } from '@/lib/invoiceUtils';
import { embedDocumentPayloadSchema } from '@/lib/validation';
import { and, eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuidv4 } from 'uuid';

const EMBED_USER_ID = 'embed-public';
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;
const ipRequests = new Map<string, number[]>();

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function checkRateLimit(request: NextRequest): boolean {
  const forwarded = request.headers.get('x-forwarded-for');
  const ip = forwarded?.split(',')[0]?.trim() || request.headers.get('x-real-ip') || 'unknown';
  const now = Date.now();
  const timestamps = (ipRequests.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipRequests.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  ipRequests.set(ip, timestamps);
  // Periodic cleanup to keep map bounded
  if (ipRequests.size > 1000) {
    for (const [key, vals] of ipRequests.entries()) {
      if (vals.every((t) => now - t >= RATE_LIMIT_WINDOW_MS)) {
        ipRequests.delete(key);
      }
    }
  }
  return true;
}

async function ensureEmbedPublicUser() {
  await db
    .insert(users)
    .values({
      id: EMBED_USER_ID,
      name: 'Embed Public',
      email: 'embed@quicknota.local',
    })
    .onConflictDoNothing();
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  try {
    if (!checkRateLimit(request)) {
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak permintaan. Coba lagi sebentar.' },
        { status: 429, headers: corsHeaders }
      );
    }

    const contentLength = Number(request.headers.get('content-length') || '0');
    if (contentLength > 6_500_000) {
      return NextResponse.json(
        { success: false, error: 'Ukuran payload terlalu besar.' },
        { status: 413, headers: corsHeaders }
      );
    }

    const rawBody = await request.json().catch(() => null);
    if (!rawBody || typeof rawBody !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Payload JSON tidak valid.' },
        { status: 400, headers: corsHeaders }
      );
    }

    const parsed = embedDocumentPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || 'Data faktur tidak valid.',
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const body = parsed.data;

    // Resolve owner ONLY from cryptographically signed embedToken (never trust raw body.userId)
    let ownerId = EMBED_USER_ID;
    if (body.embedToken) {
      const verifiedUserId = verifyEmbedOwnerToken(body.embedToken);
      if (verifiedUserId) {
        const userExists = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, verifiedUserId))
          .limit(1);
        if (userExists.length > 0) {
          ownerId = verifiedUserId;
        }
      }
    }

    if (ownerId === EMBED_USER_ID) {
      await ensureEmbedPublicUser();
    }

    const now = Date.now();
    const isFaktur = body.type === 'faktur';
    const calculated = isFaktur
      ? calculateFakturTotals({
          items: body.items ?? [],
          discount: body.discount ?? 0,
          tax: body.tax ?? 0,
          downPayment: body.downPayment ?? 0,
          isDpBilling: body.isDpBilling ?? false,
        })
      : null;

    // Safe idempotent update only if a valid HMAC editToken matches an existing document owned by ownerId
    let existingDoc: { id: string; createdAt: number } | undefined;
    if (body.id && body.editToken && verifyEmbedDocToken(body.id, ownerId, body.editToken)) {
      const rows = await db
        .select({ id: documents.id, createdAt: documents.createdAt })
        .from(documents)
        .where(and(eq(documents.id, body.id), eq(documents.userId, ownerId)))
        .limit(1);
      existingDoc = rows[0];
    }

    // Server always generates UUID on new inserts to prevent predictable ID injection
    const docId = existingDoc ? existingDoc.id : uuidv4();
    const editToken = signEmbedDocToken(docId, ownerId);

    const dataToSave = {
      userId: ownerId,
      type: body.type,
      createdAt: existingDoc ? existingDoc.createdAt : now,
      updatedAt: now,
      docNumber: body.docNumber,
      date: body.date || getLocalTodayISO(),
      senderProfile: body.senderProfile ?? null,
      customerName: body.customerName ?? null,
      customerAddress: body.customerAddress ?? null,
      customerPhone: body.customerPhone ?? null,
      customerEmail: body.customerEmail ?? null,
      items: calculated ? calculated.items : null,
      subtotal: calculated ? calculated.subtotal : null,
      discount: calculated ? calculated.discount : null,
      tax: calculated ? calculated.tax : null,
      downPayment: calculated ? calculated.downPayment : null,
      isDpBilling: isFaktur ? Boolean(body.isDpBilling) : null,
      totalAmount: calculated ? calculated.totalAmount : null,
      notes: body.notes ?? null,
      receivedFrom: body.receivedFrom ?? null,
      paymentFor: body.paymentFor ?? null,
      amountNumber: !isFaktur ? sanitizeNonNegative(body.amountNumber, 0) : null,
      amountText: !isFaktur ? (body.amountText ?? null) : null,
      signatureName: body.signatureName ?? null,
      signatureLocation: body.signatureLocation ?? null,
      signatureImage: body.signatureImage ?? null,
      stampImage: body.stampImage ?? null,
    };

    if (existingDoc) {
      await db
        .update(documents)
        .set(dataToSave)
        .where(and(eq(documents.id, docId), eq(documents.userId, ownerId)));
    } else {
      await db.insert(documents).values({ id: docId, ...dataToSave });
    }

    return NextResponse.json(
      {
        success: true,
        id: docId,
        editToken,
        message: existingDoc ? 'Dokumen berhasil diperbarui' : 'Dokumen berhasil disimpan',
      },
      { status: existingDoc ? 200 : 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Embed API POST Error:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan saat menyimpan dokumen.' },
      { status: 500, headers: corsHeaders }
    );
  }
}
