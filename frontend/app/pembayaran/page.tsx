'use client';

import { Suspense, useCallback, useEffect, useState, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Script from 'next/script';
import Link from 'next/link';
import Alert from '@/components/common/Alert';
import Button from '@/components/common/Button';
import Loading from '@/components/common/Loading';
import { formatRupiah } from '@/lib/utils/formatRupiah';
import { useAuth } from '@/context/AuthContext';

export default function HalamanPembayaran() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-12">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-600">Memuat halaman pembayaran...</p>
          </div>
        </div>
      }
    >
      <PembayaranContent />
    </Suspense>
  );
}

function PembayaranContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const { token } = useAuth();

  const [pesanan, setPesanan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [snapReady, setSnapReady] = useState(false);
  const [snapToken, setSnapToken] = useState<string | null>(null);
  const [snapEmbedded, setSnapEmbedded] = useState(false);
  const [showFallback, setShowFallback] = useState(false);
  const embedAttempted = useRef(false);

  // Midtrans configuration
  const midtransClientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '';
  const midtransIsProduction = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true';
  const snapScriptUrl = midtransIsProduction
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';

  // Retrieve snap_token from sessionStorage
  useEffect(() => {
    if (!id || typeof window === 'undefined') return;

    const storageKey = `cermat-putra-midtrans-${id}`;
    const stored = window.sessionStorage.getItem(storageKey);

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.snapToken && parsed.orderId === id) {
          setSnapToken(parsed.snapToken);
          console.log('Snap token loaded from sessionStorage:', parsed);
        }
      } catch (err) {
        console.error('Failed to parse snap token from sessionStorage:', err);
      }
    }
  }, [id]);

  // Fetch order details
  // Fetch order details
const fetchPesanan = useCallback(async () => {
  if (!id || id === 'undefined') {
    setLoading(false);
    setError('ID pesanan tidak valid atau tidak ditemukan.');
    return;
  }

  try {
    setLoading(true);
    const authToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') : '');

    const res = await fetch(`http://localhost:3001/api/v1/pesanan/${id}`, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
    });

    if (!res.ok) {
      throw new Error('Pesanan tidak ditemukan atau gagal dimuat.');
    }

    const result = await res.json();
    setPesanan(result.data || result);
  } catch (err: any) {
    setError(err.message || 'Gagal mengambil data pesanan.');
  } finally {
    setLoading(false);
  }
}, [id, token]);

useEffect(() => {
  fetchPesanan();
}, [fetchPesanan]);

  // Initialize Snap Embedded when both snap is ready and token is available
  useEffect(() => {
    if (!snapReady || !snapToken || !window.snap || embedAttempted.current) {
      return;
    }

    // For COD orders, skip Snap embed
    if (pesanan?.metode_pembayaran === 'COD') {
      return;
    }

    embedAttempted.current = true;

    try {
      console.log('Initializing Snap Embedded...');

      window.snap.embed(snapToken, {
        embedId: 'snap-container',
        onSuccess: async (result: any) => {
          console.log('Payment success:', result);

          // Clear snap token from sessionStorage
          if (typeof window !== 'undefined' && id) {
            window.sessionStorage.removeItem(`cermat-putra-midtrans-${id}`);
          }

          // Refetch order data
          await fetchPesanan();

          // Redirect to confirmation page
          if (id) {
            router.push(`/konfirmasi-pesanan?id=${encodeURIComponent(id)}`);
          }
        },
        onPending: async (result: any) => {
          console.log('Payment pending:', result);

          // Refetch order data
          await fetchPesanan();

          alert('Pembayaran sedang diproses. Mohon selesaikan pembayaran Anda.');
        },
        onError: (result: any) => {
          console.error('Payment error:', result);
          setShowFallback(true);
        },
        onClose: () => {
          console.log('Snap embedded closed');
        },
      });

      setSnapEmbedded(true);
    } catch (err) {
      console.error('Failed to initialize Snap Embedded:', err);
      setShowFallback(true);
    }
  }, [snapReady, snapToken, pesanan, id, router, fetchPesanan]);

  // Fallback: Open Snap Popup
  const handlePayNow = () => {
    if (!snapToken || !window.snap) {
      alert('Snap Midtrans belum siap. Silakan refresh halaman.');
      return;
    }

    try {
      window.snap.pay(snapToken, {
        onSuccess: async (result: any) => {
          console.log('Payment success:', result);

          if (typeof window !== 'undefined' && id) {
            window.sessionStorage.removeItem(`cermat-putra-midtrans-${id}`);
          }

          await fetchPesanan();

          if (id) {
            router.push(`/konfirmasi-pesanan?id=${encodeURIComponent(id)}`);
          }
        },
        onPending: async (result: any) => {
          console.log('Payment pending:', result);
          await fetchPesanan();
          alert('Pembayaran sedang diproses.');
        },
        onError: (result: any) => {
          console.error('Payment error:', result);
          alert('Terjadi kesalahan saat memproses pembayaran.');
        },
        onClose: () => {
          console.log('Payment popup closed');
        },
      });
    } catch (err) {
      console.error('Failed to open Snap popup:', err);
      alert('Gagal membuka popup pembayaran.');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-12 flex justify-center items-center min-h-[400px]">
        <Loading size="lg" />
      </div>
    );
  }

  if (error || !pesanan) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Alert type="error" message={error || 'Pesanan tidak ditemukan.'} className="mb-6" />
        <Link href="/checkout">
          <Button>Kembali ke Checkout</Button>
        </Link>
      </div>
    );
  }

  const isCOD = pesanan.metode_pembayaran === 'COD';
  const isVirtualAccount = !isCOD;

  // If COD, redirect to confirmation immediately
  if (isCOD) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <Alert type="success" message="Pesanan berhasil dibuat!" className="mb-6" />
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-neutral-900">Pembayaran COD</h2>
            <p className="mt-2 text-sm text-gray-600">
              Pembayaran akan dilakukan saat barang diterima. Pesanan Anda sedang diproses.
            </p>
            <div className="mt-6 flex gap-3">
              <Button className="flex-1" onClick={() => router.push(`/konfirmasi-pesanan?id=${id}`)}>
                Lihat Konfirmasi Pesanan
              </Button>
              <Link href="/produk" className="flex-1">
                <Button variant="outline" className="w-full">
                  Lanjut Belanja
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If no snap token, show error
  if (isVirtualAccount && !snapToken) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-2xl mx-auto">
          <Alert type="error" message="Token pembayaran tidak ditemukan." className="mb-6" />
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-neutral-900">Token Tidak Tersedia</h2>
            <p className="mt-2 text-sm text-gray-600">
              Token pembayaran tidak ditemukan. Silakan kembali ke halaman checkout dan ulangi proses.
            </p>
            <div className="mt-6">
              <Link href="/checkout">
                <Button className="w-full">Kembali ke Checkout</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Load Midtrans Snap.js */}
      {midtransClientKey && (
        <Script
          src={snapScriptUrl}
          data-client-key={midtransClientKey}
          strategy="afterInteractive"
          onLoad={() => {
            console.log('Midtrans Snap.js loaded');
            setSnapReady(true);
          }}
          onError={(e) => {
            console.error('Failed to load Midtrans Snap.js:', e);
            setShowFallback(true);
          }}
        />
      )}

      <div className="container mx-auto px-4 py-12">
        <div className="mb-8 flex flex-col gap-2">
          <h1 className="text-3xl font-black text-neutral-900">Pembayaran</h1>
          <p className="text-sm text-gray-600">Selesaikan pembayaran untuk memproses pesanan Anda.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main Payment Area */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-black text-neutral-900">Midtrans Payment</h2>
              <p className="mt-2 text-sm text-gray-600 mb-6">
                Gunakan form pembayaran di bawah ini untuk menyelesaikan transaksi Anda.
              </p>

              {/* Snap Embedded Container */}
              {isVirtualAccount && snapToken && !showFallback && (
                <div
                  id="snap-container"
                  className="min-h-[500px] w-full"
                  style={{ maxWidth: '100%' }}
                />
              )}

              {/* Fallback: Show "Bayar Sekarang" button if embed fails */}
              {isVirtualAccount && snapToken && showFallback && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
                  <h3 className="text-sm font-bold text-amber-900 mb-2">Pembayaran melalui Midtrans</h3>
                  <p className="text-sm text-amber-800 mb-4">
                    Klik tombol di bawah ini untuk membuka popup pembayaran.
                  </p>
                  <Button
                    className="w-full"
                    onClick={handlePayNow}
                    disabled={!snapReady}
                  >
                    {snapReady ? 'Bayar Sekarang' : 'Memuat...'}
                  </Button>
                </div>
              )}

              {/* Loading State */}
              {isVirtualAccount && snapToken && !snapEmbedded && !showFallback && (
                <div className="flex flex-col items-center justify-center py-12">
                  <Loading size="lg" />
                  <p className="mt-4 text-sm text-gray-600">Memuat form pembayaran...</p>
                </div>
              )}
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-black text-neutral-900">Ringkasan Pesanan</h2>

              <div className="mt-4 space-y-2 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span>No. Pesanan</span>
                  <span className="font-semibold text-neutral-900">{pesanan.nomor_pesanan || pesanan.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Metode Pembayaran</span>
                  <span className="font-semibold text-neutral-900">
                    {pesanan.bank_va || 'Virtual Account'}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t border-gray-200 pt-4">
                <div className="space-y-2 text-sm text-gray-700">
                  <div className="flex justify-between">
                    <span>Harga Produk</span>
                    <span className="font-semibold text-neutral-900">
                      {formatRupiah(pesanan.total_produk ?? pesanan.subtotal ?? 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ongkir</span>
                    <span className="font-semibold text-neutral-900">
                      {formatRupiah(pesanan.ongkir ?? 0)}
                    </span>
                  </div>
                  {pesanan.diskon ? (
                    <div className="flex justify-between">
                      <span>Diskon</span>
                      <span className="font-semibold text-neutral-900">
                        -{formatRupiah(pesanan.diskon)}
                      </span>
                    </div>
                  ) : null}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                  <span className="text-sm font-semibold text-gray-700">Total Bayar</span>
                  <span className="text-xl font-black text-primary-600">
                    {formatRupiah(pesanan.total_pembayaran || pesanan.total_harga || 0)}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <Link href="/pesanan">
                  <Button variant="outline" className="w-full">
                    Lihat Pesanan Saya
                  </Button>
                </Link>
              </div>

              <p className="mt-4 text-xs text-gray-500">
                Status: <span className="font-semibold text-amber-600">{pesanan.status || 'Menunggu Pembayaran'}</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
