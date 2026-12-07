import { useState, useEffect } from 'react';
import { Produk, ProdukDetail } from '@/types/produk.types';
import apiClient from '@/lib/api';

export function useProduk(filters?: {
  halaman?: number;
  batas?: number;
  kategori?: string;
  subkategori?: string;
  cari?: string;
}) {
  const [produk, setProduk] = useState<Produk[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<any>(null);

  useEffect(() => {
    const fetchProduk = async () => {
      try {
        setLoading(true);
        setError(null);

        const params = new URLSearchParams();

        if (filters?.halaman) {
          params.append('halaman', filters.halaman.toString());
        }

        if (filters?.batas) {
          params.append('batas', filters.batas.toString());
        }

        if (filters?.kategori) {
          params.append('kategori', filters.kategori);
        }

        if (filters?.subkategori) {
          params.append('subkategori', filters.subkategori);
        }

        // PERBAIKAN PENTING:
        // 1. Disesuaikan dengan API Backend ('kueri', bukan 'search' / 'page' / 'limit')
        // 2. Gunakan .trim() untuk menghapus spasi atau karakter Tab (\t / %09) liar di awal/akhir
        if (filters?.cari && filters.cari.trim()) {
          params.append('kueri', filters.cari.trim());
        }

        const response = await apiClient.get(`/produk?${params.toString()}`);

        // PERBAIKAN MAPPING RESPONSE:
        // Struktur HTTP response aktual dari API:
        // HTTP Body = {
        //   status: "success",
        //   message: "...",
        //   data: {
        //     data: [ ...array produk... ],  // Array produk nested
        //     meta: { ... }                   // Metadata nested
        //   }
        // }
        // Axios response.data = HTTP response body
        // Jadi: response.data.data.data = array produk
        //       response.data.data.meta = metadata pagination
        
        const responseData = response.data?.data?.data;  // Triple nested untuk array produk
        
        // responseData adalah array produk
        if (Array.isArray(responseData)) {
          setProduk(responseData);
        } else {
          // Fallback jika struktur berbeda
          console.warn('Response data bukan array:', responseData);
          setProduk([]);
        }

        // Metadata pagination ada di response.data.data.meta
        const meta = response.data?.data?.meta;
        if (meta) {
          setPagination({
            halaman: meta.halaman_saat_ini || filters?.halaman || 1,
            batas: meta.batas_per_halaman || filters?.batas || 12,
            total: meta.total_item || 0,
            total_halaman: meta.total_halaman || 1,
          });
        } else {
          setPagination({
            halaman: filters?.halaman || 1,
            batas: filters?.batas || 12,
            total: 0,
            total_halaman: 1,
          });
        }
      } catch (err: any) {
        console.error('Error fetching products:', err);
        setError(err.response?.data?.message || err.message || 'Gagal memuat produk dari server');
        setProduk([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProduk();
  }, [
    filters?.halaman,
    filters?.batas,
    filters?.kategori,
    filters?.subkategori,
    filters?.cari,
  ]);

  return { produk, loading, error, pagination };
}

export function useProdukDetail(slug: string | string[] | undefined) {
  const [produk, setProduk] = useState<ProdukDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchProdukDetail = async () => {
      if (!slug) return;

      try {
        setLoading(true);
        setError(null);

        const response = await apiClient.get(`/produk/${slug}`);
        setProduk(response.data?.data || null);
      } catch (err: any) {
        console.error('Error fetching product detail:', err);
        setError(err.response?.data?.message || err.message || 'Produk tidak ditemukan');
        setProduk(null);
      } finally {
        setLoading(false);
      }
    };

    fetchProdukDetail();
  }, [slug]);

  return { produk, loading, error };
}