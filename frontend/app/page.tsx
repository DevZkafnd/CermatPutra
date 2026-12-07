import Link from 'next/link';
import KartuProduk from '@/components/produk/KartuProduk';
import HomeKategoriProdukSection from '@/components/home/HomeKategoriProdukSection';
import HeroCarousel from '@/components/home/HeroCarousel';
import { ProdukResponse } from '@/types/produk.types';
import { Produk } from '@/types/produk.types';

const productGridClassName =
  'grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 xl:grid-cols-5 2xl:grid-cols-6 min-[1920px]:grid-cols-7';

// Fungsi Fetch Server-Side
async function getProdukTerbaru(): Promise<Produk[]> {
  try {
    // Kunci utamanya di sini: Pake http://backend:3001 buat Server Component di dalem Docker
    const apiUrl = process.env.INTERNAL_API_URL;
    if (!apiUrl) {
      throw new Error('INTERNAL_API_URL belum dikonfigurasi');
    }

    const res = await fetch(`${apiUrl}/produk?limit=8`, {
      cache: 'no-store'
    });

    if (!res.ok) {
      throw new Error(`Gagal narik data dari server: ${res.status}`);
    }

    const json: any = await res.json();
    return json.data?.data || [];
  } catch (error) {
    console.error('Error fetching produk:', error);
    return [];
  }
}

// Komponen Home sekarang jadi async function
export default async function Home() {
  const produkTerbaru = await getProdukTerbaru();

  return (
    <main className="min-h-screen bg-[#f5f5f5]">
      {/* Panggil Carousel yang udah dipisah */}
      <HeroCarousel />

      <HomeKategoriProdukSection />

      <section className="container mx-auto px-4 py-10 md:py-12">
        <div className="mb-6 flex items-center justify-between gap-4 md:mb-8">
          <h2 className="text-3xl font-bold text-slate-800 md:text-5xl">Produk Tersedia</h2>
          <Link
            href="/produk"
            className="rounded-xl border border-primary-500 px-6 py-3 text-lg font-semibold text-primary-600 transition hover:bg-primary-50"
          >
            Lihat Semua
          </Link>
        </div>

        {/* Nggak butuh Loading spinner lagi, karena HTML-nya udah mateng dari server! */}
        {produkTerbaru.length === 0 ? (
          <div className="flex justify-center py-12">
            <p className="text-gray-500">Belum ada produk atau koneksi server terputus.</p>
          </div>
        ) : (
          <div className={productGridClassName}>
            {produkTerbaru.map((item) => (
              <KartuProduk key={item.id} produk={item} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}