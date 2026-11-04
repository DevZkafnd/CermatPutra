'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { Keranjang, KeranjangResponse } from '@/types/pesanan.types';
import apiClient from '@/lib/api';
import { useAuth } from './AuthContext';

interface KeranjangContextType {
  keranjang: Keranjang | null;
  loading: boolean;
  addToCart: (data: { produk_id: string; jumlah: number }) => Promise<void>;
  removeFromCart: (itemId: string) => Promise<void>;
  updateJumlah: (itemId: string, jumlah: number) => Promise<void>;
  refreshKeranjang: () => Promise<void>;
  clearCart: () => void;
}

const KeranjangContext = createContext<KeranjangContextType | undefined>(undefined);

export function KeranjangProvider({ children }: { children: ReactNode }) {
  const [keranjang, setKeranjang] = useState<Keranjang | null>(null);
  const [loading, setLoading] = useState(false);
  const { token } = useAuth(); // Ambil token dari AuthContext buat ngecek status login

  const refreshKeranjang = useCallback(async () => {
  // Kalau belum login, jangan buang-buang energi nembak API
    if (!token) {
      setKeranjang({ id: 'guest', item: [], total: 0 });
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const res = await apiClient.get<KeranjangResponse>('/keranjang');

      // Asumsi backend mengembalikan bentuk data keranjang sesuai type
      setKeranjang(res.data.data);
    } catch (err) {
      console.error('Gagal memuat keranjang dari API:', err);

      // Fallback ke keranjang kosong jika error
      setKeranjang({ id: 'error', item: [], total: 0 });
    } finally {
      setLoading(false);
    }
  }, [token]);

  const clearCart = useCallback(() => {
    setKeranjang({ id: 'guest', item: [], total: 0 });
  }, []);

  const addToCart = async (data: { produk_id: string; jumlah: number }) => {
    if (!token) {
       alert("Silakan login terlebih dahulu untuk menambah produk ke keranjang.");
       return;
    }
    try {
      // UBAH BAGIAN INI: Sesuaikan key dengan kemauan backend temen lu
      await apiClient.post('/keranjang', {
        produkId: data.produk_id, // Ganti jadi 'id' atau 'produk_id' tergantung API.md
        jumlah: data.jumlah
      });

      await refreshKeranjang();
    } catch (err: any) {
      console.error('Gagal menambah ke keranjang:', err);
      alert(err.response?.data?.message || 'Gagal menambahkan produk');
      throw err;
    }
  };

  const removeFromCart = async (itemId: string) => {
    if (!token) return;
    try {
      await apiClient.delete(`/keranjang/${itemId}`);
      await refreshKeranjang();
    } catch (err: any) {
      console.error('Gagal menghapus dari keranjang:', err);
      alert(err.response?.data?.message || 'Gagal menghapus produk');
      throw err;
    }
  };

  const updateJumlah = async (itemId: string, jumlah: number) => {
    if (!token) return;
    try {
      await apiClient.put(`/keranjang/${itemId}`, { jumlah });
      await refreshKeranjang();
    } catch (err: any) {
      console.error('Gagal update jumlah keranjang:', err);
      alert(err.response?.data?.message || 'Gagal mengupdate jumlah');
      throw err;
    }
  };

  // Kapanpun token lu berubah (misal dari logout ke login), tarik ulang keranjangnya
  useEffect(() => {
    refreshKeranjang();
  }, [refreshKeranjang]);

  useEffect(() => {
    const handleCartCleared = () => {
      clearCart();
    };

    window.addEventListener('cart-cleared-after-login', handleCartCleared);

    return () => {
      window.removeEventListener('cart-cleared-after-login', handleCartCleared);
    };
  }, [clearCart]);

  return (
    <KeranjangContext.Provider value={{ keranjang, loading, addToCart, removeFromCart, updateJumlah, refreshKeranjang, clearCart }}>
      {children}
    </KeranjangContext.Provider>
  );
}

export function useKeranjang() {
  const context = useContext(KeranjangContext);
  if (context === undefined) {
    throw new Error('useKeranjang must be used within a KeranjangProvider');
  }
  return context;
}