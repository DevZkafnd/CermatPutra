/**
 * API Helper untuk Playwright Integration Testing
 * CermatPutra Frontend - Helper functions untuk testing API
 */

import { expect, APIRequestContext } from '@playwright/test';

/**
 * Base URL untuk API backend
 */
const API_BASE_URL = process.env.BACKEND_URL || 'http://localhost:3001/api/v1';

/**
 * Helper untuk melakukan API request ke backend
 * Berguna untuk validasi response atau setup data test
 */
export class ApiHelper {
  constructor(private request: APIRequestContext) {}

  /**
   * Mengambil daftar produk dari API backend
   * @param params Query parameters (halaman, batas, kategori, kueri, dll)
   * @returns Response dari API
   */
  async getProduk(params?: Record<string, string | number>) {
    const queryParams = new URLSearchParams();
    
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        queryParams.append(key, String(value));
      });
    }

    const url = `${API_BASE_URL}/produk${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
    
    const response = await this.request.get(url);
    return response;
  }

  /**
   * Mengambil detail produk dari API backend
   * @param id ID atau slug produk
   * @returns Response dari API
   */
  async getProdukDetail(id: string) {
    const response = await this.request.get(`${API_BASE_URL}/produk/${id}`);
    return response;
  }

  /**
   * Validasi struktur response produk list
   * Memastikan response sesuai dengan kontrak API aktual
   * 
   * Struktur response aktual:
   * {
   *   "status": "success",
   *   "message": "...",
   *   "data": [ ...array produk... ],
   *   "meta": {
   *     "batas_per_halaman": 12,
   *     "halaman_saat_ini": 1,
   *     "total_halaman": 77,
   *     "total_item": 920
   *   }
   * }
   */
  async validateProdukListResponse(response: any) {
    expect(response.status()).toBe(200);
    
    const body = await response.json();
    
    // Validasi struktur response sesuai API aktual
    expect(body).toHaveProperty('status');
    expect(body).toHaveProperty('message');
    expect(body).toHaveProperty('data');
    
    // Struktur API: data nested ganda
    // { status, message, data: { data: [...], meta: {...} } }
    expect(body.data).toHaveProperty('data');
    expect(body.data).toHaveProperty('meta');
    
    // Array produk ada di body.data.data
    const produkArray = body.data.data;
    expect(Array.isArray(produkArray)).toBe(true);
    
    // Validasi metadata pagination ada di body.data.meta
    const meta = body.data.meta;
    expect(meta).toHaveProperty('halaman_saat_ini');
    expect(meta).toHaveProperty('batas_per_halaman');
    expect(meta).toHaveProperty('total_item');
    expect(meta).toHaveProperty('total_halaman');
    
    return body;
  }

  /**
   * Validasi struktur item produk
   * Memastikan setiap produk memiliki field yang diperlukan
   */
  validateProdukItem(produk: any) {
    expect(produk).toHaveProperty('id');
    expect(produk).toHaveProperty('nama');
    expect(produk).toHaveProperty('harga');
    
    // Harga bisa berupa string atau number dari API
    const hargaValue = typeof produk.harga === 'string' ? parseFloat(produk.harga) : produk.harga;
    expect(hargaValue).toBeGreaterThan(0);
  }
}

/**
 * Helper untuk membuat delay/pause saat testing
 * @param ms Milliseconds to wait
 */
export const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Helper untuk format currency ke Rupiah (untuk assertion)
 * @param amount Jumlah dalam number
 * @returns String format Rupiah (contoh: "Rp250.000")
 */
export function formatRupiah(amount: number): string {
  return `Rp${amount.toLocaleString('id-ID')}`;
}
