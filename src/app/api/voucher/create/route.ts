import { NextRequest, NextResponse } from 'next/server';
import { eq, like, desc } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getMidtransServerConfig } from '@/lib/env';
import { VOUCHER_PACKAGES, type VoucherPackageKey } from '@/lib/packages';
import {
  formatJakartaDateStamp,
  generateSandboxOrderId,
  getSandboxState,
} from '@/lib/sandbox-store';

async function generateUniqueOrderId(db: NonNullable<ReturnType<typeof getDb>>): Promise<string> {
  const dateStamp = formatJakartaDateStamp();
  const prefix = `INV-${dateStamp}-`;
  const latest = await db
    .select({ order_id: schema.transactions.order_id })
    .from(schema.transactions)
    .where(like(schema.transactions.order_id, `${prefix}%`))
    .orderBy(desc(schema.transactions.order_id))
    .limit(1);

  let nextSeq = 1;
  if (latest.length > 0) {
    const suffix = latest[0].order_id.slice(prefix.length);
    const parsed = parseInt(suffix, 10);
    if (!Number.isNaN(parsed)) {
      nextSeq = parsed + 1;
    }
  }
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

export async function GET(request: NextRequest) {
  const orderId = request.nextUrl.searchParams.get('orderId')?.trim();
  if (!orderId) {
    return NextResponse.json({ error: 'orderId is required' }, { status: 400 });
  }

  const midtrans = getMidtransServerConfig();
  const db = getDb();
  if (db) {
    const rows = await db
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.order_id, orderId))
      .limit(1);

    if (rows.length === 0) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
    }
    const tx = rows[0];
    let voucherCode: string | null = null;
    if (tx.voucher_id) {
      const vRows = await db
        .select({ code: schema.vouchers.code })
        .from(schema.vouchers)
        .where(eq(schema.vouchers.id, tx.voucher_id))
        .limit(1);
      voucherCode = vRows[0]?.code ?? null;
    }

    return NextResponse.json({
      orderId: tx.order_id,
      packageName: tx.package_name,
      amountIdr: tx.amount_idr,
      paymentStatus: tx.payment_status,
      voucherCode,
      paidAt: tx.paid_at?.toISOString() ?? null,
      sandboxMode: !midtrans.configured,
    });
  }

  const state = getSandboxState();
  const tx = state.transactions.get(orderId);
  if (!tx) {
    return NextResponse.json({ error: 'Transaction not found' }, { status: 404 });
  }

  let voucherCode: string | null = null;
  if (tx.voucher_id) {
    for (const v of state.vouchers.values()) {
      if (v.id === tx.voucher_id) {
        voucherCode = v.code;
        break;
      }
    }
  }

  return NextResponse.json({
    orderId: tx.order_id,
    packageName: tx.package_name,
    amountIdr: tx.amount_idr,
    paymentStatus: tx.payment_status,
    voucherCode,
    paidAt: tx.paid_at?.toISOString() ?? null,
    sandboxMode: true,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { packageName?: string };
    const pkgKey = body.packageName as VoucherPackageKey | undefined;
    if (!pkgKey || !(pkgKey in VOUCHER_PACKAGES)) {
      return NextResponse.json(
        { error: 'Invalid packageName. Expected 30_MIN, 60_MIN, or 90_MIN.' },
        { status: 400 }
      );
    }

    const spec = VOUCHER_PACKAGES[pkgKey];
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const db = getDb();
    const midtrans = getMidtransServerConfig();

    let orderId = '';
    if (db) {
      orderId = await generateUniqueOrderId(db);
      await db.insert(schema.transactions).values({
        order_id: orderId,
        package_name: spec.key,
        amount_idr: spec.priceIdr,
        payment_status: 'PENDING',
      });
    } else {
      orderId = generateSandboxOrderId();
      const state = getSandboxState();
      state.transactions.set(orderId, {
        id: crypto.randomUUID(),
        order_id: orderId,
        voucher_id: null,
        package_name: spec.key,
        amount_idr: spec.priceIdr,
        midtrans_transaction_id: null,
        payment_status: 'PENDING',
        paid_at: null,
        created_at: new Date(),
      });
    }

    if (midtrans.configured) {
      const snapResp = await fetch(midtrans.snapApiUrl, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: midtrans.authHeader,
        },
        body: JSON.stringify({
          transaction_details: {
            order_id: orderId,
            gross_amount: spec.priceIdr,
          },
          enabled_payments: ['gopay', 'other_qris'],
          item_details: [
            {
              id: spec.key,
              price: spec.priceIdr,
              quantity: 1,
              name: `AnimasiKu Voucher ${spec.minutes} Minutes`,
            },
          ],
          expiry: {
            unit: 'minutes',
            duration: 60,
          },
        }),
      });

      if (!snapResp.ok) {
        const errText = await snapResp.text();
        let midtransMessage = errText;
        try {
          const parsedErr = JSON.parse(errText) as {
            error_messages?: string[];
            status_message?: string;
          };
          midtransMessage =
            parsedErr.error_messages?.join('; ') ||
            parsedErr.status_message ||
            errText;
        } catch {
          // Keep raw text if not JSON
        }
        const envLabel = midtrans.isProd ? 'production' : 'sandbox';
        console.error('[Midtrans Snap Error]', {
          status: snapResp.status,
          environment: envLabel,
          endpoint: midtrans.snapApiUrl,
          orderId,
          midtransMessage,
        });
        return NextResponse.json(
          {
            error: `Midtrans Snap (${envLabel}) HTTP ${snapResp.status} [${midtrans.snapApiUrl}]: ${midtransMessage}`,
            midtransStatus: snapResp.status,
            endpoint: midtrans.snapApiUrl,
            environment: envLabel,
            midtransMessage,
          },
          { status: snapResp.status >= 400 && snapResp.status < 500 ? snapResp.status : 502 }
        );
      }

      const snapData = (await snapResp.json()) as {
        token?: string;
        redirect_url?: string;
      };

      return NextResponse.json({
        orderId,
        packageName: spec.key,
        amountIdr: spec.priceIdr,
        snapToken: snapData.token ?? null,
        redirectUrl: snapData.redirect_url ?? null,
        qrisPayload: `MIDTRANS_SNAP:${orderId}`,
        expiresAt,
        sandboxMode: false,
      });
    }

    return NextResponse.json({
      orderId,
      packageName: spec.key,
      amountIdr: spec.priceIdr,
      snapToken: null,
      redirectUrl: null,
      qrisPayload: `ANIMASIKU-QRIS|${orderId}|${spec.priceIdr}|${spec.key}`,
      expiresAt,
      sandboxMode: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to create voucher order';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

