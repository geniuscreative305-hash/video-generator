import type { VoucherPackageKey } from './packages';
import { VOUCHER_PACKAGES } from './packages';

export interface SandboxVoucher {
  id: string;
  code: string;
  package_name: VoucherPackageKey;
  initial_seconds: number;
  remaining_seconds: number;
  expires_at: Date;
  status: 'ACTIVE' | 'EXPIRED' | 'DEPLETED';
  created_at: Date;
}

export interface SandboxTransaction {
  id: string;
  order_id: string;
  voucher_id: string | null;
  package_name: VoucherPackageKey;
  amount_idr: number;
  midtrans_transaction_id: string | null;
  payment_status: 'PENDING' | 'SETTLEMENT' | 'EXPIRE' | 'FAILED';
  paid_at: Date | null;
  created_at: Date;
}

export interface SandboxUsageLog {
  id: string;
  voucher_id: string;
  theme_slug: string;
  audio_duration_sec: number;
  action_type: 'DEDUCT' | 'REFUND_FAILED_AI';
  created_at: Date;
}

interface SandboxState {
  vouchers: Map<string, SandboxVoucher>;
  transactions: Map<string, SandboxTransaction>;
  usageLogs: SandboxUsageLog[];
  dailySequence: Map<string, number>;
}

const globalForSandbox = globalThis as unknown as {
  __animasikuSandbox?: SandboxState;
};

function createInitialState(): SandboxState {
  const vouchers = new Map<string, SandboxVoucher>();
  // Pre-seed one demo voucher for instant sandbox exploration
  const demoExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  vouchers.set('PG-DEMO1-2026A', {
    id: '00000000-0000-4000-8000-000000000001',
    code: 'PG-DEMO1-2026A',
    package_name: '30_MIN',
    initial_seconds: 1800,
    remaining_seconds: 1800,
    expires_at: demoExpiry,
    status: 'ACTIVE',
    created_at: new Date(),
  });
  return {
    vouchers,
    transactions: new Map<string, SandboxTransaction>(),
    usageLogs: [],
    dailySequence: new Map<string, number>(),
  };
}

export function getSandboxState(): SandboxState {
  if (!globalForSandbox.__animasikuSandbox) {
    globalForSandbox.__animasikuSandbox = createInitialState();
  }
  return globalForSandbox.__animasikuSandbox;
}

export function generateVoucherCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const seg = () =>
    Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `PG-${seg()}-${seg()}`;
}

export function formatJakartaDateStamp(date = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date).replace(/-/g, '');
}

export function generateSandboxOrderId(): string {
  const state = getSandboxState();
  const stamp = formatJakartaDateStamp();
  const next = (state.dailySequence.get(stamp) ?? 0) + 1;
  state.dailySequence.set(stamp, next);
  return `INV-${stamp}-${String(next).padStart(4, '0')}`;
}

export function createSandboxVoucherForPackage(packageName: VoucherPackageKey): SandboxVoucher {
  const state = getSandboxState();
  const spec = VOUCHER_PACKAGES[packageName];
  let code = generateVoucherCode();
  while (state.vouchers.has(code)) {
    code = generateVoucherCode();
  }
  const voucher: SandboxVoucher = {
    id: crypto.randomUUID(),
    code,
    package_name: packageName,
    initial_seconds: spec.seconds,
    remaining_seconds: spec.seconds,
    expires_at: new Date(Date.now() + spec.validDays * 24 * 60 * 60 * 1000),
    status: 'ACTIVE',
    created_at: new Date(),
  };
  state.vouchers.set(code, voucher);
  return voucher;
}

