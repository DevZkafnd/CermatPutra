'use client';

import { useEffect, useMemo, useState } from 'react';
import AdminPage from '@/components/admin/common/AdminPage';
import StatCard from '@/components/admin/common/StatCard';
import { formatCurrencyID } from '@/lib/data/adminDummyData';
import apiClient from '@/lib/api';

type AdminProduct = {
  id: string | number;
  nama: string;
  harga: number | string;
  stok?: number | string | null;
  gambar_url?: string | null;
  is_aktif?: boolean;
  sku?: string | null;
  kategori?: string | { id?: string; nama?: string | null; slug?: string } | null;
};

type ProductPagination = {
  total?: number | string;
  halaman?: number | string;
  batas?: number | string;
  total_halaman?: number | string;
};

type ParsedProductResponse = {
  products: AdminProduct[];
  pagination?: ProductPagination;
};

type ProductDashboardData = {
  products: AdminProduct[];
  totalProducts: number;
};

const PRODUCT_PAGE_SIZE = 20;

/**
 * Bentuk respons resmi GET /produk:
 * { status, message, data: { produk: [], pagination: {} } }.
 * Array langsung tetap didukung untuk kompatibilitas jika wrapper API berubah.
 */
function parseProductResponse(payload: unknown): ParsedProductResponse {
  if (Array.isArray(payload)) {
    return { products: payload as AdminProduct[] };
  }

  const normalizedListKeys = new Set([
    'produk', 'products', 'product', 'items', 'results', 'result', 'records',
    'content', 'rows', 'list', 'daftarproduk', 'productlist',
  ]);
  const wrapperKeys = ['data', 'result', 'response', 'payload', 'body'];
  const visited = new Set<object>();

  const getPagination = (value: Record<string, any>): ProductPagination | undefined => {
    const candidate = value.pagination ?? value.meta ?? value.pageInfo ?? value.page_info;
    return candidate && typeof candidate === 'object' && !Array.isArray(candidate)
      ? candidate as ProductPagination
      : undefined;
  };

  const looksLikeProductList = (value: unknown): value is AdminProduct[] => {
    if (!Array.isArray(value) || value.length === 0) return false;
    return value.every((item) => {
      if (!item || typeof item !== 'object') return false;
      const product = item as Record<string, unknown>;
      const hasName = typeof product.nama === 'string' || typeof product.name === 'string';
      const hasProductField = 'harga' in product || 'price' in product || 'stok' in product || 'stock' in product || 'slug' in product;
      return hasName && hasProductField;
    });
  };

  const search = (
    value: unknown,
    inheritedPagination?: ProductPagination,
    depth = 0,
    allowDirectArray = false,
  ): ParsedProductResponse | null => {
    if (Array.isArray(value)) {
      return allowDirectArray ? { products: value as AdminProduct[], pagination: inheritedPagination } : null;
    }
    if (!value || typeof value !== 'object' || depth > 6 || visited.has(value as object)) return null;
    visited.add(value as object);

    const record = value as Record<string, any>;
    const pagination = getPagination(record) ?? inheritedPagination;

    // Prioritaskan nama field yang umum dipakai API, termasuk kontrak resmi data.produk.
    for (const [key, candidate] of Object.entries(record)) {
      const normalizedKey = key.toLowerCase().replace(/[_\s-]/g, '');
      if (normalizedListKeys.has(normalizedKey) && Array.isArray(candidate)) {
        return { products: candidate as AdminProduct[], pagination };
      }
    }

    // Cari wrapper umum seperti { data: { produk: [...] } } atau { data: { data: [...] } }.
    for (const key of wrapperKeys) {
      const nested = record[key];
      if (nested && typeof nested === 'object') {
        const result = search(nested, pagination, depth + 1, true);
        if (result) return { ...result, pagination: result.pagination ?? pagination };
      }
    }

    // Fallback aman untuk wrapper dengan nama field tidak standar, hanya jika isinya terlihat seperti produk.
    for (const candidate of Object.values(record)) {
      if (looksLikeProductList(candidate)) {
        return { products: candidate as AdminProduct[], pagination };
      }
    }
    for (const [key, nested] of Object.entries(record)) {
      if (['pagination', 'meta', 'pageinfo', 'page_info'].includes(key.toLowerCase())) continue;
      if (nested && typeof nested === 'object') {
        const result = search(nested, pagination, depth + 1);
        if (result) return { ...result, pagination: result.pagination ?? pagination };
      }
    }

    return null;
  };

  if (!payload || typeof payload !== 'object') {
    throw new Error(`Respons GET /produk bukan objek JSON yang dikenali (tipe: ${typeof payload}).`);
  }

  const root = payload as Record<string, any>;
  if (String(root.status ?? '').toLowerCase() === 'error') {
    throw new Error(typeof root.message === 'string' ? root.message : 'Backend mengembalikan status error saat mengambil produk.');
  }

  const parsed = search(payload, undefined, 0, true);
  if (parsed) return parsed;

  const topLevelKeys = Object.keys(root).join(', ') || '(kosong)';
  const dataKeys = root.data && typeof root.data === 'object' && !Array.isArray(root.data)
    ? Object.keys(root.data).join(', ') || '(kosong)'
    : Array.isArray(root.data) ? 'data berupa array' : '(tidak ada objek data)';
  throw new Error(`Struktur respons GET /produk tidak dikenali. Key respons: ${topLevelKeys}. Key data: ${dataKeys}. Cocokkan dengan tab Network > Response.`);
}

/** Ambil seluruh halaman katalog sesuai metadata pagination dari backend. */
async function fetchAllProducts(): Promise<ProductDashboardData> {
  const firstResponse = await apiClient.get('/produk', {
    params: { halaman: 1, batas: PRODUCT_PAGE_SIZE },
    headers: { 'Cache-Control': 'no-cache, no-store, max-age=0', Pragma: 'no-cache' },
  });
  const firstPage = parseProductResponse(firstResponse.data);
  const products = [...firstPage.products];
  const pagination = firstPage.pagination;

  const paginationMeta = pagination as (ProductPagination & { totalPages?: number | string; last_page?: number | string; pages?: number | string }) | undefined;
  const rawPageCount = Number(paginationMeta?.total_halaman ?? paginationMeta?.totalPages ?? paginationMeta?.last_page ?? paginationMeta?.pages ?? 1);
  const totalPages = Number.isFinite(rawPageCount) && rawPageCount > 1
    ? Math.floor(rawPageCount)
    : 1;

  const rawPageSize = Number(paginationMeta?.batas ?? (paginationMeta as any)?.per_page ?? (paginationMeta as any)?.pageSize ?? PRODUCT_PAGE_SIZE);
  const pageSize = Number.isFinite(rawPageSize) && rawPageSize > 0
    ? Math.floor(rawPageSize)
    : PRODUCT_PAGE_SIZE;

  for (let halaman = 2; halaman <= totalPages; halaman += 1) {
    const response = await apiClient.get('/produk', {
      params: { halaman, batas: pageSize },
      headers: { 'Cache-Control': 'no-cache, no-store, max-age=0', Pragma: 'no-cache' },
    });
    const page = parseProductResponse(response.data);
    products.push(...page.products);
  }

  const rawTotalProducts = paginationMeta?.total ?? (paginationMeta as any)?.totalItems ?? (paginationMeta as any)?.total_items;
  const parsedTotalProducts = Number(rawTotalProducts);
  const totalProducts = rawTotalProducts !== undefined &&
    rawTotalProducts !== null &&
    Number.isFinite(parsedTotalProducts) &&
    parsedTotalProducts >= 0
    ? parsedTotalProducts
    : products.length;

  return { products, totalProducts };
}

function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    const possibleError = error as {
      response?: { data?: { message?: string } };
      message?: string;
    };
    return possibleError.response?.data?.message || possibleError.message || 'Gagal memuat produk dari backend.';
  }
  return 'Gagal memuat produk dari backend.';
}

export default function AdminDashboardPage() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      setLoadingProducts(true);
      setProductsError('');

      try {
        const result = await fetchAllProducts();
        if (cancelled) return;
        setProducts(result.products);
        setTotalProducts(result.totalProducts);
      } catch (error) {
        if (cancelled) return;
        console.error('Gagal memuat produk dashboard:', error);
        setProducts([]);
        setTotalProducts(0);
        setProductsError(getErrorMessage(error));
      } finally {
        if (!cancelled) setLoadingProducts(false);
      }
    };

    loadProducts();
    return () => {
      cancelled = true;
    };
  }, []);

  const totalInventory = useMemo(() => {
    return products.reduce((total, product) => total + Math.max(0, Number(product.stok) || 0), 0);
  }, [products]);

  const produkKatalog = useMemo(() => products.slice(0, 6), [products]);

  if (loadingProducts) {
    return (
      <AdminPage title="Dashboard">
        <div className="flex h-64 items-center justify-center text-sm font-semibold text-gray-500">
          Memuat data produk dari backend...
        </div>
      </AdminPage>
    );
  }

  return (
    <AdminPage title="Dashboard">
      {productsError ? (
        <div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p className="font-bold">Produk gagal dimuat</p>
          <p className="mt-1">{productsError}</p>
          <p className="mt-1">Periksa apakah backend aktif dan konfigurasi base URL pada apiClient sudah benar.</p>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        <StatCard
          title="Total Produk"
          value={productsError ? '—' : String(totalProducts)}
          subtitle="Jumlah produk dari API katalog"
          icon={
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          }
        />
        <StatCard
          title="Total Inventory"
          value={productsError ? '—' : String(totalInventory)}
          subtitle="Total stok dari produk yang berhasil dimuat"
          tone="neutral"
          icon={
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 7h16v13H4V7Zm3-3h10v3H7V4Z" />
            </svg>
          }
        />
        <StatCard
          title="Total Pesanan"
          value="—"
          subtitle="Menunggu endpoint daftar pesanan admin"
          tone="warning"
          icon={
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 7h10M7 11h10M7 15h7" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M6 3h12a2 2 0 0 1 2 2v14l-4-2-4 2-4-2-4 2V5a2 2 0 0 1 2-2Z" />
            </svg>
          }
        />
        <StatCard
          title="Total Pelanggan"
          value="—"
          subtitle="Menunggu endpoint statistik pelanggan"
          tone="neutral"
          icon={
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
            </svg>
          }
        />
        <StatCard
          title="Total Pendapatan"
          value="—"
          subtitle="Menunggu endpoint statistik pendapatan"
          tone="success"
          icon={
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v8m-4-4h8" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          }
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-h-[260px] rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 lg:col-span-2">
          <p className="text-lg font-black text-neutral-900">Grafik Penjualan</p>
          <p className="mt-1 text-sm text-gray-500">Tren transaksi masuk</p>
          <div className="mt-6 flex min-h-[150px] items-center justify-center rounded-xl border border-dashed border-gray-200 px-4 text-center text-sm text-gray-500">
            Grafik belum tersedia karena endpoint statistik Admin Dashboard belum tercantum di dokumentasi backend.
          </div>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gray-500">Produk Katalog Utama</p>
          <div className="mt-5 space-y-4">
            {productsError ? (
              <p className="text-xs text-red-600">Data produk belum dapat ditampilkan.</p>
            ) : produkKatalog.length === 0 ? (
              <p className="text-xs text-gray-400">Belum ada produk pada katalog.</p>
            ) : (
              produkKatalog.map((product) => {
                const kategori = typeof product.kategori === 'string'
                  ? product.kategori
                  : product.kategori?.nama || 'Tanpa kategori';

                return (
                  <div key={product.id} className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-black text-neutral-900">{product.nama}</p>
                      <p className="mt-1 text-xs font-semibold text-gray-500">
                        {kategori} • Stok {Number(product.stok) || 0} unit
                      </p>
                    </div>
                    <span className="whitespace-nowrap text-sm font-black text-primary-600">
                      {formatCurrencyID(Number(product.harga) || 0)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-gray-500">Aktivitas Pesanan Terbaru</p>
          <p className="mt-2 text-sm font-semibold text-gray-600">Daftar transaksi pelanggan terkini.</p>
        </div>
        <div className="mt-5 rounded-xl border border-dashed border-gray-200 p-6 text-sm text-gray-500">
          Belum dapat ditampilkan. Endpoint GET /pesanan pada dokumentasi saat ini merupakan riwayat pesanan pengguna, bukan daftar seluruh pesanan untuk admin.
        </div>
      </div>
    </AdminPage>
  );
}
