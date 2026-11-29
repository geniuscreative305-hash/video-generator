import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getDb, schema } from '@/db';
import { getSandboxState } from '@/lib/sandbox-store';

const VOUCHER_REGEX = /^PG-[A-Z0-9]{5}-[A-Z0-9]{5}$/;

async function validateVoucherCode(rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  if (!VOUCHER_REGEX.test(code)) {
    return {
      status: 400 as const,
      payload: { error: 'Invalid voucher format. Expected PG-XXXXX-XXXXX.' },
    };
  }

  const db = getDb();
  const now = new Date();

  if (db) {
    let rows = await db
      .select()
      .from(schema.vouchers)
      .where(eq(schema.vouchers.code, code))
      .limit(1);

    if (rows.length === 0 && code === 'PG-DEMO1-2026A') {
      const demoExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      rows = await db
        .insert(schema.vouchers)
        .values({
          code: 'PG-DEMO1-2026A',
          package_name: '30_MIN',
          initial_seconds: 1800,
          remaining_seconds: 1800,
          expires_at: demoExpiry,
          status: 'ACTIVE',
        })
        .onConflictDoNothing()
        .returning();

      if (rows.length === 0) {
        rows = await db
          .select()
          .from(schema.vouchers)
          .where(eq(schema.vouchers.code, code))
          .limit(1);
      }
    }

    if (rows.length === 0) {
      return {
        status: 404 as const,
        payload: { error: 'Voucher code not found.' },
      };
    }

    const v = rows[0];
    let computedStatus = v.status as 'ACTIVE' | 'EXPIRED' | 'DEPLETED';

    if (v.expires_at <= now && computedStatus !== 'EXPIRED') {
      computedStatus = 'EXPIRED';
      await db
        .update(schema.vouchers)
        .set({ status: 'EXPIRED' })
        .where(eq(schema.vouchers.id, v.id));
    } else if (v.remaining_seconds <= 0 && computedStatus === 'ACTIVE') {
      computedStatus = 'DEPLETED';
      await db
        .update(schema.vouchers)
        .set({ status: 'DEPLETED' })
        .where(eq(schema.vouchers.id, v.id));
    }

    return {
      status: 200 as const,
      payload: {
        code: v.code,
        packageName: v.package_name,
        initialSeconds: v.initial_seconds,
        remainingSeconds: Math.max(0, v.remaining_seconds),
        expiresAt: v.expires_at.toISOString(),
        status: computedStatus,
        sandboxMode: false,
      },
    };
  }

  // Sandbox Mode
  const state = getSandboxState();
  const v = state.vouchers.get(code);
  if (!v) {
    return {
      status: 404 as const,
      payload: { error: 'Voucher code not found. Try PG-DEMO1-2026A in sandbox mode.' },
    };
  }

  if (v.expires_at <= now) {
    v.status = 'EXPIRED';
  } else if (v.remaining_seconds <= 0) {
    v.status = 'DEPLETED';
  }

  return {
    status: 200 as const,
    payload: {
      code: v.code,
      packageName: v.package_name,
      initialSeconds: v.initial_seconds,
      remainingSeconds: Math.max(0, v.remaining_seconds),
      expiresAt: v.expires_at.toISOString(),
      status: v.status,
      sandboxMode: true,
    },
  };
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code') ?? '';
  const result = await validateVoucherCode(code);
  return NextResponse.json(result.payload, { status: result.status });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { code?: string };
    const result = await validateVoucherCode(body.code ?? '');
    return NextResponse.json(result.payload, { status: result.status });
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
}

