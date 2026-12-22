import { db } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { verifyEmbedDocToken } from '@/lib/embedToken';
import { eq } from 'drizzle-orm';
import { NextRequest, NextResponse } from 'next/server';

const EMBED_USER_ID = 'embed-public';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id || !UUID_REGEX.test(id)) {
      return NextResponse.json(
        { success: false, error: 'Dokumen tidak ditemukan' },
        { status: 404, headers: corsHeaders }
      );
    }

    const docs = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    const doc = docs[0];
    if (!doc) {
      return NextResponse.json(
        { success: false, error: 'Dokumen tidak ditemukan' },
        { status: 404, headers: corsHeaders }
      );
    }

    // Only allow public embed docs OR requests carrying a valid document editToken for this doc
    const token = request.nextUrl.searchParams.get('token');
    const isAuthorized =
      doc.userId === EMBED_USER_ID ||
      (token ? verifyEmbedDocToken(doc.id, doc.userId, token) : false);

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: 'Dokumen tidak ditemukan' },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          id: doc.id,
          type: doc.type,
          createdAt: doc.createdAt,
          updatedAt: doc.updatedAt,
          docNumber: doc.docNumber,
          date: doc.date,
          senderProfile: doc.senderProfile,
          customerName: doc.customerName,
          customerAddress: doc.customerAddress,
          customerPhone: doc.customerPhone,
          customerEmail: doc.customerEmail,
          items: doc.items,
          subtotal: doc.subtotal,
          discount: doc.discount,
          tax: doc.tax,
          downPayment: doc.downPayment,
          isDpBilling: doc.isDpBilling,
          totalAmount: doc.totalAmount,
          notes: doc.notes,
          receivedFrom: doc.receivedFrom,
          paymentFor: doc.paymentFor,
          amountNumber: doc.amountNumber,
          amountText: doc.amountText,
          signatureName: doc.signatureName,
          signatureLocation: doc.signatureLocation,
          signatureImage: doc.signatureImage,
          stampImage: doc.stampImage,
        },
      },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('Embed API GET Error:', error);
    return NextResponse.json(
      { success: false, error: 'Gagal mengambil dokumen' },
      { status: 500, headers: corsHeaders }
    );
  }
}
