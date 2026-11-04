'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import AdminPage from '@/components/admin/common/AdminPage';
import DataTable, { type ColumnDef } from '@/components/admin/common/DataTable';
import Pagination from '@/components/admin/common/Pagination';
import StatusBadge from '@/components/admin/common/StatusBadge';
import ConfirmModal from '@/components/admin/common/ConfirmModal';
import TableSkeleton from '@/components/admin/common/TableSkeleton';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import ProductFormModal from '@/components/admin/produk/ProductFormModal';
import ProductDetailModal from '@/components/admin/produk/ProductDetailModal';
import { formatCurrencyID, formatDateID } from '@/lib/data/adminDummyData';
import { AdminProduk } from '@/types/admin.types';
import apiClient from '@/lib/api';

const BASE_URL = (apiClient.defaults.baseURL || 'http://localhost:3001/api/v1').replace(/\/+$/, '');

// Normalisasi respons GET /produk dan field produk sesuai kontrak API backend.
type BackendProductPagination = {
  total?: number | string;
  halaman?: number | string;
  batas?: number | string;
  total_halaman?: number | string;
  totalPages?: number | string;
  last_page?: number | string;
};

type ParsedBackendProducts = {
  products: any[];
  pagination?: BackendProductPagination;
};

function parseBackendProductResponse(payload: unknown): ParsedBackendProducts {
  if (Array.isArray(payload)) return { products: payload };

  const productArrayKeys = new Set([
    'produk', 'products', 'product', 'items', 'results', 'result', 'records',
    'content', 'rows', 'list', 'daftarproduk', 'productlist',
  ]);
  const wrapperKeys = ['data', 'result', 'response', 'payload', 'body'];
  const visited = new Set<object>();

  const looksLikeProductList = (value: unknown): value is any[] =>
    Array.isArray(value) && value.length > 0 && value.every((entry) => {
      if (!entry || typeof entry !== 'object') return false;
      const item = entry as Record<string, unknown>;
      return (typeof item.nama === 'string' || typeof item.name === 'string') &&
        ('harga' in item || 'price' in item || 'stok' in item || 'stock' in item || 'slug' in item);
    });

  const search = (value: unknown, inheritedPagination?: BackendProductPagination, depth = 0, allowDirectArray = false): ParsedBackendProducts | null => {
    if (Array.isArray(value)) return allowDirectArray ? { products: value, pagination: inheritedPagination } : null;
    if (!value || typeof value !== 'object' || depth > 6 || visited.has(value as object)) return null;
    visited.add(value as object);

    const record = value as Record<string, any>;
    const candidatePagination = record.pagination ?? record.meta ?? record.pageInfo ?? record.page_info;
    const pagination = candidatePagination && typeof candidatePagination === 'object' && !Array.isArray(candidatePagination)
      ? candidatePagination as BackendProductPagination
      : inheritedPagination;

    for (const [key, candidate] of Object.entries(record)) {
      const normalizedKey = key.toLowerCase().replace(/[_\s-]/g, '');
      if (productArrayKeys.has(normalizedKey) && Array.isArray(candidate)) {
        return { products: candidate, pagination };
      }
    }

    for (const key of wrapperKeys) {
      const nested = record[key];
      if (nested && typeof nested === 'object') {
        const parsed = search(nested, pagination, depth + 1, true);
        if (parsed) return { ...parsed, pagination: parsed.pagination ?? pagination };
      }
    }

    for (const candidate of Object.values(record)) {
      if (looksLikeProductList(candidate)) return { products: candidate, pagination };
    }
    for (const [key, nested] of Object.entries(record)) {
      if (['pagination', 'meta', 'pageinfo', 'page_info'].includes(key.toLowerCase())) continue;
      if (nested && typeof nested === 'object') {
        const parsed = search(nested, pagination, depth + 1);
        if (parsed) return { ...parsed, pagination: parsed.pagination ?? pagination };
      }
    }
    return null;
  };

  if (!payload || typeof payload !== 'object') {
    throw new Error(`Respons GET /produk tidak dikenali (tipe: ${typeof payload}).`);
  }

  const root = payload as Record<string, any>;
  if (String(root.status ?? '').toLowerCase() === 'error') {
    throw new Error(typeof root.message === 'string' ? root.message : 'Backend mengembalikan status error saat mengambil produk.');
  }

  const parsed = search(payload, undefined, 0, true);
  if (parsed) return parsed;

  const rootKeys = Object.keys(root).join(', ') || '(kosong)';
  const dataKeys = root.data && typeof root.data === 'object' && !Array.isArray(root.data)
    ? Object.keys(root.data).join(', ') || '(kosong)'
    : Array.isArray(root.data) ? 'data berupa array' : '(tidak ada objek data)';
  throw new Error(`Struktur respons GET /produk tidak dikenali. Key respons: ${rootKeys}. Key data: ${dataKeys}. Periksa tab Network > Response.`);
}

const mapBackendToAdminProduk = (item: any): AdminProduk => {
  const category = item.kategori;
  const isActive = typeof item.is_aktif === 'boolean'
    ? item.is_aktif
    : !['INACTIVE', 'NONAKTIF', 'NON-AKTIF', 'FALSE', '0'].includes(String(item.status ?? '').toUpperCase());

  return {
    id: String(item.id ?? ''),
    nama: String(item.nama ?? item.name ?? ''),
    // API yang terdokumentasi menggunakan slug, bukan field sku. Tampilkan slug sebagai identitas alternatif.
    sku: String(item.sku ?? item.slug ?? ''),
    kategori: typeof category === 'string' ? category : String(category?.nama ?? ''),
    harga: Number(item.harga ?? item.price) || 0,
    stock: Math.max(0, Number(item.stok ?? item.stock) || 0),
    status: isActive ? 'ACTIVE' : 'INACTIVE',
    deskripsi: String(item.deskripsi ?? item.description ?? ''),
    thumbnail_url: item.gambar_url ?? item.thumbnail_url ?? item.thumbnail ?? null,
    dibuat_pada: String(item.dibuat_pada ?? item.createdAt ?? item.created_at ?? ''),
  };
};

const PRODUCT_PAGE_SIZE = 20;

async function fetchAllBackendProducts(): Promise<any[]> {
  const requestPage = async (page: number, pageSize: number) => {
    const response = await apiClient.get('/produk', {
      params: { halaman: page, batas: pageSize },
      headers: { 'Cache-Control': 'no-cache, no-store, max-age=0', Pragma: 'no-cache' },
    });
    return parseBackendProductResponse(response.data);
  };

  const firstPage = await requestPage(1, PRODUCT_PAGE_SIZE);
  const allProducts = [...firstPage.products];
  const pageCountValue = Number(firstPage.pagination?.total_halaman ?? firstPage.pagination?.totalPages ?? firstPage.pagination?.last_page ?? 1);
  const pageCount = Number.isFinite(pageCountValue) && pageCountValue > 1 ? Math.floor(pageCountValue) : 1;
  const pageSizeValue = Number(firstPage.pagination?.batas ?? PRODUCT_PAGE_SIZE);
  const pageSize = Number.isFinite(pageSizeValue) && pageSizeValue > 0 ? Math.floor(pageSizeValue) : PRODUCT_PAGE_SIZE;

  for (let page = 2; page <= pageCount; page += 1) {
    const nextPage = await requestPage(page, pageSize);
    allProducts.push(...nextPage.products);
  }

  return allProducts;
};

export default function AdminProdukPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AdminProduk[]>([]);
  const [fetchError, setFetchError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [halaman, setHalaman] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<AdminProduk | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formInitial, setFormInitial] = useState<Omit<AdminProduk, 'dibuat_pada'> | null>(null);
  const [detailItem, setDetailItem] = useState<AdminProduk | null>(null);

  // GET produk mengikuti respons backend: { data: { produk: [], pagination: {} } }.
  const fetchProducts = async () => {
    setLoading(true);
    setFetchError('');
    try {
      const rawProducts = await fetchAllBackendProducts();
      setItems(rawProducts.map(mapBackendToAdminProduk));
    } catch (error) {
      console.error('Gagal mengambil data produk dari API:', error);
      setFetchError(error instanceof Error ? error.message : 'Gagal mengambil data produk dari backend.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return items.filter((item) => {
      const matchKeyword = !q || item.nama.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'ALL' ? true : item.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  }, [items, keyword, statusFilter]);

  const batas = 10;
  const totalHalaman = Math.max(1, Math.ceil(filtered.length / batas));
  const paged = useMemo(() => filtered.slice((halaman - 1) * batas, halaman * batas), [filtered, halaman]);

  useEffect(() => {
    setHalaman(1);
  }, [keyword, statusFilter]);

  const columns: Array<ColumnDef<AdminProduk>> = useMemo(
    () => [
      {
        header: 'Thumbnail',
        className: 'w-[96px] whitespace-nowrap',
        cell: (row) => (
          <div className="relative h-12 w-12 overflow-hidden rounded-xl bg-gray-100">
            {row.thumbnail_url ? <Image src={row.thumbnail_url} alt={row.nama} fill className="object-cover" /> : null}
          </div>
        ),
      },
      { header: 'Nama Produk', className: 'min-w-[240px]', cell: (row) => <p className="font-bold text-neutral-900">{row.nama}</p> },
      { header: 'SKU / Slug', className: 'min-w-[140px] whitespace-nowrap', cell: (row) => <span className="font-semibold text-gray-600">{row.sku || '—'}</span> },
      { header: 'Kategori', className: 'min-w-[140px] whitespace-nowrap', cell: (row) => <span className="font-semibold text-gray-600">{row.kategori}</span> },
      { header: 'Harga', className: 'min-w-[160px] whitespace-nowrap', cell: (row) => <span className="font-black text-primary-600">{formatCurrencyID(row.harga)}</span> },
      { header: 'Stock', className: 'min-w-[110px] whitespace-nowrap', cell: (row) => <span className="font-bold text-gray-700">{row.stock}</span> },
      { header: 'Status', className: 'min-w-[140px] whitespace-nowrap', cell: (row) => <StatusBadge value={row.status} /> },
      { header: 'Dibuat', className: 'min-w-[140px] whitespace-nowrap', cell: (row) => <span className="font-semibold text-gray-600">{row.dibuat_pada ? formatDateID(row.dibuat_pada) : '—'}</span> },
      {
        header: 'Aksi',
        className: 'min-w-[240px] whitespace-nowrap',
        cell: (row) => (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDetailItem(row)}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-gray-200 px-3 text-xs font-bold text-gray-700 transition hover:border-primary-200 hover:text-primary-700"
            >
              Detail
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(row)}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-red-200 px-3 text-xs font-bold text-red-600 transition hover:bg-red-50"
            >
              Hapus
            </button>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <AdminPage title="Kelola Produk">
      <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-gray-500">Produk</p>
            <p className="mt-2 text-sm font-semibold text-gray-600">Kelola katalog dan informasi produk e-commerce Cermat Putra.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Input
              label="Search"
              placeholder="Cari nama / SKU..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="sm:w-64"
            />
            <div className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">Filter Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-primary-500 sm:w-44"
              >
                <option value="ALL">Semua</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
            <Button
              onClick={() => {
                setFormInitial({
                  id: '',
                  thumbnail_url: null,
                  nama: '',
                  sku: '',
                  kategori: '',
                  harga: 0,
                  stock: 0,
                  status: 'ACTIVE',
                  deskripsi: '',
                });
                setFormOpen(true);
              }}
            >
              Tambah Produk
            </Button>
          </div>
        </div>
      </div>

      {fetchError ? (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p className="font-bold">Produk gagal dimuat</p>
          <p className="mt-1">{fetchError}</p>
          <p className="mt-1">Periksa endpoint dan struktur respons di DevTools → Network → GET /produk → Response.</p>
          <button type="button" onClick={fetchProducts} className="mt-3 rounded-lg border border-red-300 px-3 py-2 text-xs font-bold hover:bg-red-100">Coba lagi</button>
        </div>
      ) : null}

      <div className="mt-6 space-y-4">
        {loading ? (
          <TableSkeleton rows={8} columns={8} />
        ) : (
          <>
            <DataTable columns={columns} data={paged} emptyText={fetchError ? "Gagal memuat produk." : "Belum ada produk."} />
            <Pagination halaman={halaman} totalHalaman={totalHalaman} onChange={setHalaman} />
          </>
        )}
      </div>

      {/* Modal Hapus Produk via DELETE /produk/:id */}
      <ConfirmModal
        open={Boolean(confirmDelete)}
        title="Apakah Anda yakin ingin menghapus produk ini?"
        description="Data yang sudah dihapus tidak dapat dikembalikan."
        danger
        confirmLabel="Ya, Hapus"
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
          try {
            const res = await fetch(`${BASE_URL}/produk/${confirmDelete.id}`, {
              method: 'DELETE',
              headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
            });

            if (res.ok) {
              setItems((current) => current.filter((item) => item.id !== confirmDelete.id));
              setDetailItem((current) => (current?.id === confirmDelete.id ? null : current));
            } else {
              alert('Gagal menghapus produk.');
            }
          } catch (error) {
            console.error('Error deleting product:', error);
          } finally {
            setConfirmDelete(null);
          }
        }}
      />

      {/* Modal Tambah/Edit Produk via POST /produk atau PUT /produk/:id */}
      <ProductFormModal
        open={formOpen}
        initial={formInitial}
        onClose={() => {
          setFormOpen(false);
          setFormInitial(null);
        }}
        onSubmit={async (data) => {
          const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
          const isEdit = Boolean(data.id);
          const url = isEdit ? `${BASE_URL}/produk/${data.id}` : `${BASE_URL}/produk`;
          const method = isEdit ? 'PUT' : 'POST';

          const payload = {
            nama: data.nama,
            sku: data.sku,
            kategori: data.kategori,
            harga: Number(data.harga),
            stock: Number(data.stock),
            status: data.status,
            deskripsi: data.deskripsi,
            thumbnail: data.thumbnail_url,
          };

          try {
            const res = await fetch(url, {
              method,
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify(payload),
            });

            if (res.ok) {
              await fetchProducts();
            } else {
              alert('Gagal menyimpan data produk.');
            }
          } catch (error) {
            console.error('Error saving product:', error);
          } finally {
            setFormOpen(false);
            setFormInitial(null);
          }
        }}
      />

      {/* Modal Detail Produk dengan Update via PUT /produk/:id */}
      <ProductDetailModal
        open={Boolean(detailItem)}
        item={detailItem}
        onClose={() => setDetailItem(null)}
        onDelete={() => {
          if (!detailItem) return;
          setConfirmDelete(detailItem);
        }}
        onSave={async (next) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const payload = {
    nama: next.nama,
    sku: next.sku,
    kategori: next.kategori,
    harga: Number(next.harga),
    stock: Number(next.stock),
    status: next.status,
    deskripsi: next.deskripsi,
    thumbnail: next.thumbnail_url,
  };

  try {
    const res = await fetch(`${BASE_URL}/produk/${next.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      await fetchProducts();
      // Perbaikan: Gabungkan state lama agar 'dibuat_pada' tetap terisi
      setDetailItem((prev) => (prev ? { ...prev, ...next } : null));
    } else {
      alert('Gagal memperbarui data produk.');
    }
  } catch (error) {
    console.error('Error updating product:', error);
  }
}}
      />
    </AdminPage>
  );
}