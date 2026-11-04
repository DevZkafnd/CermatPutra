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
        if (filters?.halaman) params.append('page', filters.halaman.toString());
        if (filters?.batas) params.append('limit', filters.batas.toString());
        if (filters?.kategori) params.append('kategori', filters.kategori);
        if (filters?.subkategori) params.append('subkategori', filters.subkategori);
        if (filters?.cari) params.append('search', filters.cari);

        const response = await apiClient.get(`/produk?${params.toString()}`);

        // Ambil array dari .data.data sesuai output API backend lu
        const responseData = response.data?.data;
        setProduk(responseData?.data || []);

        if (responseData?.meta) {
           setPagination(responseData.meta);
        } else {
           setPagination({
              halaman: filters?.halaman || 1,
              batas: filters?.batas || 20,
              total_halaman: 1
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
  }, [filters?.halaman, filters?.batas, filters?.kategori, filters?.subkategori, filters?.cari]);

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
        // Detail biasanya cuma butuh 1 lapis data, nggak pake meta pagination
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