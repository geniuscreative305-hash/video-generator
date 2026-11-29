import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { VOUCHER_PACKAGES, type VoucherPackageKey } from '@/lib/packages';
import {
  createSandboxVoucherForPackage,
  generateVoucherCode,
  getSandboxState,
} from '@/lib/sandbox-store';

interface MidtransWebhookBody {
  order_id?: string;
  status_code?: string;
  gross_amount?: string | number;
  signature_key?: string;
  transaction_status?: string;
  transaction_id?: string;
  fraud_status?: string;
  sandboxSimulate?: boolean;
}

function isMidtransConfigured(): boolean {
  const key = process.env.MIDTRANS_SERVER_KEY?.trim();
  return Boolean(key && !key.includes('your_key'));
}

function verifyMidtransSignature(body: MidtransWebhookBody): boolean {
  const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
  if (!serverKey || serverKey.includes('your_key')) {
    return Boolean(body.sandboxSimulate);
  }
  if (!body.order_id || !body.status_code || !body.gross_amount || !body.signature_key) {
    return false;
  }
  const raw = `${body.order_id}${body.status_code}${String(body.gross_amount)}${serverKey}`;
  const expected = crypto.createHash('sha512').update(raw).digest('hex');
  return expected === body.signature_key;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as MidtransWebhookBody;
    const orderId = body.order_id?.trim();

    if (!orderId) {
      return NextResponse.json({ error: 'order_id is required' }, { status: 400 });
    }

    if (isMidtransConfigured() && !body.sandboxSimulate && !verifyMidtransSignature(body)) {
      return NextResponse.json({ error: 'Invalid Midtrans signature_key' }, { status: 403 });
    }

    const txStatus = (body.transaction_status ?? (body.sandboxSimulate ? 'settlement' : '')).toLowerCase();
    const isSettled =
      txStatus === 'settlement' ||
      (txStatus === 'capture' && (body.fraud_status ?? 'accept').toLowerCase() === 'accept');

    const mappedStatus: 'SETTLEMENT' | 'EXPIRE' | 'FAILED' | 'PENDING' = isSettled
      ? 'SETTLEMENT'
      : txStatus === 'expire'
        ? 'EXPIRE'
        : txStatus === 'cancel' || txStatus === 'deny' || txStatus === 'failure'
          ? 'FAILED'
          : 'PENDING';

    const db = getDb();
    if (db) {
      const existingRows = await db
        .select()
        .from(schema.transactions)
        .where(eq(schema.transactions.order_id, orderId))
        .limit(1);

      if (existingRows.length === 0) {
        return NextResponse.json({ error: 'Order not found' }, { status: 404 });
      }

      const tx = existingRows[0];

      // Idempotency: if already settled with voucher, return existing voucher
      if (tx.payment_status === 'SETTLEMENT' && tx.voucher_id) {
        const existingVoucher = await db
          .select()
          .from(schema.vouchers)
          .where(eq(schema.vouchers.id, tx.voucher_id))
          .limit(1);
        return NextResponse.json({
          ok: true,
          orderId,
          paymentStatus: 'SETTLEMENT',
          voucherCode: existingVoucher[0]?.code ?? null,
        });
      }

      if (mappedStatus !== 'SETTLEMENT') {
        await db
          .update(schema.transactions)
          .set({
            payment_status: mappedStatus,
            midtrans_transaction_id: body.transaction_id ?? tx.midtrans_transaction_id,
          })
          .where(eq(schema.transactions.id, tx.id));

        return NextResponse.json({
          ok: true,
          orderId,
          paymentStatus: mappedStatus,
          voucherCode: null,
        });
      }

      const pkgKey = tx.package_name as VoucherPackageKey;
      const spec = VOUCHER_PACKAGES[pkgKey] ?? VOUCHER_PACKAGES['30_MIN'];
      const expiresAt = new Date(Date.now() + spec.validDays * 24 * 60 * 60 * 1000);

      let voucherCode = generateVoucherCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const collision = await db
          .select({ id: schema.vouchers.id })
          .from(schema.vouchers)
          .where(eq(schema.vouchers.code, voucherCode))
          .limit(1);
        if (collision.length === 0) break;
        voucherCode = generateVoucherCode();
      }

      const insertedVouchers = await db
        .insert(schema.vouchers)
        .values({
          code: voucherCode,
          package_name: spec.key,
          initial_seconds: spec.seconds,
          remaining_seconds: spec.seconds,
          expires_at: expiresAt,
          status: 'ACTIVE',
        })
        .returning();

      const voucher = insertedVouchers[0];

      await db
        .update(schema.transactions)
        .set({
          voucher_id: voucher.id,
          payment_status: 'SETTLEMENT',
          midtrans_transaction_id: body.transaction_id ?? `SNAP-${orderId}`,
          paid_at: new Date(),
        })
        .where(eq(schema.transactions.id, tx.id));

      return NextResponse.json({
        ok: true,
        orderId,
        paymentStatus: 'SETTLEMENT',
        voucherCode: voucher.code,
      });
    }

    // Sandbox Mode
    const state = getSandboxState();
    const tx = state.transactions.get(orderId);
    if (!tx) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    if (tx.payment_status === 'SETTLEMENT' && tx.voucher_id) {
      let existingCode: string | null = null;
      for (const v of state.vouchers.values()) {
        if (v.id === tx.voucher_id) {
          existingCode = v.code;
          break;
        }
      }
      return NextResponse.json({
        ok: true,
        orderId,
        paymentStatus: 'SETTLEMENT',
        voucherCode: existingCode,
        sandboxMode: true,
      });
    }

    if (mappedStatus !== 'SETTLEMENT') {
      tx.payment_status = mappedStatus;
      return NextResponse.json({
        ok: true,
        orderId,
        paymentStatus: mappedStatus,
        voucherCode: null,
        sandboxMode: true,
      });
    }

    const voucher = createSandboxVoucherForPackage(tx.package_name);
    tx.voucher_id = voucher.id;
    tx.payment_status = 'SETTLEMENT';
    tx.midtrans_transaction_id = body.transaction_id ?? `SANDBOX-${orderId}`;
    tx.paid_at = new Date();

    return NextResponse.json({
      ok: true,
      orderId,
      paymentStatus: 'SETTLEMENT',
      voucherCode: voucher.code,
      sandboxMode: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Webhook processing error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

