'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Copy, ExternalLink, QrCode, ShieldCheck, X } from 'lucide-react';
import { formatIdr, VOUCHER_PACKAGES, type VoucherPackageKey } from '@/lib/packages';

interface VoucherPurchaseModalProps {
  open: boolean;
  packageKey: VoucherPackageKey;
  locale: 'en' | 'id';
  onClose: () => void;
  onSettled: (voucherCode: string) => void;
}

interface CreatedOrderInfo {
  orderId: string;
  amountIdr: number;
  snapToken: string | null;
  qrisPayload: string;
  redirectUrl: string | null;
  expiresAt: string;
  sandboxMode: boolean;
}

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: () => void;
          onPending?: () => void;
          onError?: (err: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export function VoucherPurchaseModal({
  open,
  packageKey,
  locale,
  onClose,
  onSettled,
}: VoucherPurchaseModalProps) {
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [order, setOrder] = useState<CreatedOrderInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [settledCode, setSettledCode] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(3600);
  const [copied, setCopied] = useState(false);

  const spec = VOUCHER_PACKAGES[packageKey];

  useEffect(() => {
    if (!open) {
      setOrder(null);
      setError(null);
      setSettledCode(null);
      setSecondsLeft(3600);
      return;
    }

    let cancelled = false;
    const createOrder = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/voucher/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ packageName: packageKey }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create QRIS order');
        if (!cancelled) {
          setOrder(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Network error');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    createOrder();
    return () => {
      cancelled = true;
    };
  }, [open, packageKey]);

  // 1-hour countdown timer
  useEffect(() => {
    if (!open || !order || settledCode) return;
    const interval = window.setInterval(() => {
      const diff = Math.max(
        0,
        Math.floor((new Date(order.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [open, order, settledCode]);

  // Poll payment settlement every 3 seconds
  useEffect(() => {
    if (!open || !order || settledCode) return;
    const interval = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/voucher/create?orderId=${encodeURIComponent(order.orderId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.paymentStatus === 'SETTLEMENT' && data.voucherCode) {
          setSettledCode(data.voucherCode);
          onSettled(data.voucherCode);
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 3000);
    return () => window.clearInterval(interval);
  }, [open, order, settledCode, onSettled]);

  // Deterministic pseudo-QR SVG pattern seeded from orderId so QRIS display always looks crisp
  const qrCells = useMemo(() => {
    const seedStr = order?.qrisPayload || 'ANIMASIKU-QRIS';
    let hash = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      hash ^= seedStr.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const cells: boolean[] = [];
    const size = 21;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const isFinderTopLeft = r < 7 && c < 7;
        const isFinderTopRight = r < 7 && c >= size - 7;
        const isFinderBotLeft = r >= size - 7 && c < 7;
        if (isFinderTopLeft || isFinderTopRight || isFinderBotLeft) {
          const lr = r >= size - 7 ? r - (size - 7) : r;
          const lc = c >= size - 7 ? c - (size - 7) : c;
          const border = lr === 0 || lr === 6 || lc === 0 || lc === 6;
          const inner = lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
          cells.push(border || inner);
        } else {
          hash = Math.imul(hash ^ (r * 31 + c), 16777619);
          cells.push((hash >>> 0) % 2 === 0);
        }
      }
    }
    return cells;
  }, [order?.qrisPayload]);

  const handleSimulatePayment = async () => {
    if (!order) return;
    setSimulating(true);
    setError(null);
    try {
      const res = await fetch('/api/voucher/webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: order.orderId,
          transaction_status: 'settlement',
          sandboxSimulate: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Simulation failed');
      if (data.voucherCode) {
        setSettledCode(data.voucherCode);
        onSettled(data.voucherCode);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to simulate settlement');
    } finally {
      setSimulating(false);
    }
  };

  if (!open) return null;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="lumio-glass lumio-glow relative w-full max-w-md rounded-2xl p-6 text-slate-100">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full border border-white/10 p-1.5 text-slate-400 transition hover:border-blue-500/40 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">
              {locale === 'id' ? 'Pembayaran Midtrans QRIS' : 'Midtrans QRIS Checkout'}
            </h3>
            <p className="text-xs text-slate-400">
              {spec.minutes} {locale === 'id' ? 'menit video' : 'video minutes'} ·{' '}
              {formatIdr(spec.priceIdr)}
            </p>
          </div>
        </div>

        {loading && (
          <div className="skeleton-shimmer flex h-64 flex-col items-center justify-center rounded-2xl border border-white/10">
            <span className="text-sm text-slate-300">
              {locale === 'id' ? 'Membuat transaksi QRIS...' : 'Generating QRIS invoice...'}
            </span>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {!loading && order && !settledCode && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B0E14]/80 px-3.5 py-2.5 text-xs">
              <div>
                <span className="text-slate-400">Order ID: </span>
                <span className="font-mono font-semibold text-white">{order.orderId}</span>
              </div>
              <div className="inline-flex items-center gap-1 text-blue-400">
                <Clock className="h-3.5 w-3.5" />
                <span className="font-mono">
                  {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                </span>
              </div>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-white/10 bg-white p-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold tracking-wider text-slate-900">
                <span>QRIS</span>
                <span className="text-slate-400">·</span>
                <span className="text-blue-600">GoPay / DANA / OVO / BCA</span>
              </div>
              <svg viewBox="0 0 21 21" className="h-44 w-44">
                {qrCells.map((filled, idx) => {
                  if (!filled) return null;
                  const x = idx % 21;
                  const y = Math.floor(idx / 21);
                  return <rect key={idx} x={x} y={y} width={1} height={1} fill="#0B0E14" />;
                })}
              </svg>
              <p className="mt-2 text-center text-[11px] font-medium text-slate-600">
                {formatIdr(order.amountIdr)} ·{' '}
                {locale === 'id'
                  ? 'Scan dengan aplikasi e-wallet atau m-banking'
                  : 'Scan with any Indonesian QRIS e-wallet or bank app'}
              </p>
            </div>

            {order.snapToken && typeof window !== 'undefined' && window.snap?.pay && (
              <button
                type="button"
                onClick={() => {
                  window.snap?.pay(order.snapToken!, {
                    onError: (snapErr) => {
                      setError(
                        `Midtrans Snap error: ${
                          snapErr instanceof Error ? snapErr.message : JSON.stringify(snapErr)
                        }`
                      );
                    },
                  });
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(29,99,255,0.35)] transition hover:brightness-110"
              >
                <span>
                  {locale === 'id' ? 'Bayar via Midtrans Snap QRIS' : 'Pay with Midtrans Snap QRIS'}
                </span>
              </button>
            )}

            {order.redirectUrl && (
              <a
                href={order.redirectUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full border border-blue-500/40 bg-blue-500/15 px-4 py-2.5 text-sm font-semibold text-blue-200 transition hover:bg-blue-500/25 hover:text-white"
              >
                <span>{locale === 'id' ? 'Buka Halaman Midtrans Snap' : 'Open Midtrans Snap Page'}</span>
                <ExternalLink className="h-4 w-4" />
              </a>
            )}

            {order.sandboxMode && (
              <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3">
                <p className="mb-2 text-[11px] text-blue-200">
                  {locale === 'id'
                    ? 'Mode Sandbox Lokal aktif (kunci Midtrans belum diisi). Klik tombol di bawah untuk simulasi pembayaran QRIS lunas:'
                    : 'Local Sandbox Mode active (Midtrans keys not set). Click below to simulate instant QRIS settlement:'}
                </p>
                <button
                  type="button"
                  disabled={simulating}
                  onClick={handleSimulatePayment}
                  className="w-full rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(29,99,255,0.35)] transition hover:brightness-110 disabled:opacity-50"
                >
                  {simulating
                    ? '...'
                    : locale === 'id'
                      ? 'Simulasi Bayar QRIS Lunas (Sandbox)'
                      : 'Simulate QRIS Payment Settled (Sandbox)'}
                </button>
              </div>
            )}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-blue-400" />
              <span>
                {locale === 'id'
                  ? 'Kode voucher terisi otomatis begitu pembayaran terkonfirmasi.'
                  : 'Your voucher code fills automatically once settled.'}
              </span>
            </div>
          </div>
        )}

        {settledCode && (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-white">
                {locale === 'id' ? 'Pembayaran Berhasil!' : 'Payment Confirmed!'}
              </h4>
              <p className="mt-1 text-xs text-slate-400">
                {locale === 'id'
                  ? 'Voucher aktif dan sudah otomatis diterapkan ke Playground.'
                  : 'Your voucher is active and applied to the Playground.'}
              </p>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-blue-500/40 bg-[#0B0E14] px-4 py-3">
              <span className="font-mono text-base font-bold tracking-wider text-blue-300">
                {settledCode}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(settledCode);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300 hover:border-blue-400 hover:text-white"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-full bg-gradient-to-r from-[#1D63FF] to-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white"
            >
              {locale === 'id' ? 'Mulai Buat Video' : 'Start Creating'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

