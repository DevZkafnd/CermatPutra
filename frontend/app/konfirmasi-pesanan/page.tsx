'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Alert from '@/components/common/Alert';
import Button from '@/components/common/Button';
import Loading from '@/components/common/Loading';
import { formatRupiah } from '@/lib/utils/formatRupiah';
import { formatTanggal } from '@/lib/utils/formatTanggal';
import { useAuth } from '@/context/AuthContext';

export default function HalamanKonfirmasiPesanan() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-12">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-600">Memuat konfirmasi pesanan...</p>
          </div>
        </div>
      }
    >
      <KonfirmasiPesananContent />
    </Suspense>
  );
}

function KonfirmasiPesananContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const { token } = useAuth();

  const [pesanan, setPesanan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Validasi ID agar tidak memanggil API jika id string "undefined" atau null
    if (!id || id === 'undefined') {
      setLoading(false);
      setError('ID pesanan tidak valid atau tidak ditemukan.');
      return;
    }

    async function fetchPesanan() {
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
    }

    fetchPesanan();
  }, [id, token]);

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
        <Link href="/pesanan">
          <Button>Lihat Pesanan</Button>
        </Link>
      </div>
    );
  }

  const pembayaranLabel =
    pesanan.metode_pembayaran === 'COD'
      ? 'COD (Bayar di Tempat)'
      : pesanan.bank_va
        ? `Virtual Account • ${pesanan.bank_va}`
        : 'Virtual Account';

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-3xl font-black text-neutral-900">Konfirmasi Pesanan</h1>
        <p className="text-sm text-gray-600">Terima kasih! Pesanan Anda telah berhasil dibuat.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-neutral-900">Informasi Pembayaran</h2>
            <p className="mt-2 text-sm text-gray-600">
              Selesaikan pembayaran sesuai dengan metode yang telah Anda pilih.
            </p>

            <div className="mt-5 rounded-xl bg-gray-50 p-4">
              <p className="text-sm font-bold text-neutral-900">{pembayaranLabel}</p>
              {pesanan.metode_pembayaran === 'COD' ? (
                <p className="mt-1 text-sm text-gray-600">Pembayaran dilakukan saat barang diterima.</p>
              ) : (
                <p className="mt-1 text-sm text-gray-600">
                  Pembayaran melalui Midtrans telah diproses.
                </p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-neutral-900">Item Pesanan</h2>
            <div className="mt-4 space-y-3">
              {(pesanan.item ?? pesanan.items ?? []).map((item: any) => (
                <div key={item.id || item.nama_produk || item.produk?.nama} className="flex items-start justify-between gap-4 rounded-xl bg-gray-50 p-4">
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-semibold text-neutral-900">
                      {item.nama_produk || item.produk?.nama}
                    </p>
                    <p className="mt-1 text-xs text-gray-600">
                      {item.jumlah} x {formatRupiah(item.harga_satuan || item.harga)}
                    </p>
                  </div>
                  <p className="text-sm font-black text-neutral-900">
                    {formatRupiah(item.subtotal || (item.jumlah * (item.harga_satuan || item.harga)))}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-24 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-black text-neutral-900">Ringkasan</h2>
            <div className="mt-4 space-y-2 text-sm text-gray-700">
              <div className="flex justify-between">
                <span>No. Pesanan</span>
                <span className="font-semibold text-neutral-900">{pesanan.nomor_pesanan || pesanan.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Tanggal</span>
                <span className="font-semibold text-neutral-900">
                  {formatTanggal(pesanan.dibuat_pada || pesanan.createdAt || new Date())}
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-gray-200 pt-4">
              <div className="space-y-2 text-sm text-gray-700">
                <div className="flex justify-between">
                  <span>Harga Produk</span>
                  <span className="font-semibold text-neutral-900">{formatRupiah(pesanan.total_produk ?? pesanan.subtotal ?? 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Ongkir</span>
                  <span className="font-semibold text-neutral-900">{formatRupiah(pesanan.ongkir ?? 0)}</span>
                </div>
                {pesanan.diskon ? (
                  <div className="flex justify-between">
                    <span>Diskon</span>
                    <span className="font-semibold text-neutral-900">-{formatRupiah(pesanan.diskon)}</span>
                  </div>
                ) : null}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-4">
                <span className="text-sm font-semibold text-gray-700">Total Akhir</span>
                <span className="text-xl font-black text-primary-600">
                  {formatRupiah(pesanan.total_pembayaran || pesanan.total_harga || 0)}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-3">
              <Button className="w-full" onClick={() => router.push(`/pesanan/${pesanan.id}`)}>
                Lihat Detail Pesanan
              </Button>
              <Link href="/produk">
                <Button variant="outline" className="w-full">
                  Lanjut Belanja
                </Button>
              </Link>
            </div>

            <p className="mt-4 text-xs text-gray-500">
              Status pesanan: <span className="font-semibold text-amber-600">{pesanan.status || 'Menunggu Pembayaran'}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}