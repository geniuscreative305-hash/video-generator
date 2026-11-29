export type VoucherPackageKey = '30_MIN' | '60_MIN' | '90_MIN';

export interface VoucherPackageSpec {
  key: VoucherPackageKey;
  minutes: number;
  seconds: number;
  priceIdr: number;
  perMinuteIdr: number;
  validDays: number;
  badgeEn?: string;
  badgeId?: string;
  highlighted?: boolean;
}

export const VOUCHER_PACKAGES: Record<VoucherPackageKey, VoucherPackageSpec> = {
  '30_MIN': {
    key: '30_MIN',
    minutes: 30,
    seconds: 1800,
    priceIdr: 49000,
    perMinuteIdr: 1633,
    validDays: 3,
  },
  '60_MIN': {
    key: '60_MIN',
    minutes: 60,
    seconds: 3600,
    priceIdr: 79000,
    perMinuteIdr: 1317,
    validDays: 5,
  },
  '90_MIN': {
    key: '90_MIN',
    minutes: 90,
    seconds: 5400,
    priceIdr: 99000,
    perMinuteIdr: 1100,
    validDays: 7,
    badgeEn: 'BEST VALUE',
    badgeId: 'PALING HEMAT',
    highlighted: true,
  },
};

export const VOUCHER_PACKAGE_LIST: VoucherPackageSpec[] = [
  VOUCHER_PACKAGES['30_MIN'],
  VOUCHER_PACKAGES['60_MIN'],
  VOUCHER_PACKAGES['90_MIN'],
];

export function formatIdr(amount: number): string {
  return 'Rp' + amount.toLocaleString('id-ID');
}

export function formatDurationCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
}

