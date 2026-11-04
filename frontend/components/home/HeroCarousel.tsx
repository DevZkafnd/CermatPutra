'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';

const heroSlides = [
  {
    id: 'hero-1',
    label: 'Promo Diskon',
    judul: 'Diskon Elektronik Pilihan Sampai 25%',
    deskripsi: 'Dapatkan penawaran spesial untuk AC, kulkas, TV, dan perangkat rumah tangga unggulan dengan stok terbatas.',
    tombolUtama: 'Lihat Promo',
    tombolSekunder: 'Belanja Sekarang',
    hrefUtama: '/produk',
    hrefSekunder: '/produk',
    gambar: '/assets/hero.png',
  },
  // ... (masukin sisa isi heroSlides lu yang lama di sini)
];

export default function HeroCarousel() {
  const [slideAktif, setSlideAktif] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setSlideAktif((current) => (current + 1) % heroSlides.length);
    }, 5000);
    return () => window.clearInterval(interval);
  }, []);

  const slide = heroSlides[slideAktif];

  return (
    <section className="relative w-full overflow-hidden bg-neutral-950">
      <div className="relative w-full aspect-[16/7] overflow-hidden md:aspect-[16/6]">
        <Image
          src={slide.gambar}
          alt={slide.judul}
          fill
          priority
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-black/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/25" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(220,38,38,0.3),_transparent_42%)]" />

        <div className="absolute inset-0 flex flex-col justify-center">
          <div className="mx-auto w-full max-w-[1600px] flex-col justify-center px-4 py-4 sm:px-6 md:px-10 md:py-6 xl:px-16 xl:py-8 flex h-full">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold uppercase tracking-[0.45em] text-primary-400 md:text-sm">
                {slide.label}
              </p>
              <h1 className="mt-2 max-w-2xl text-2xl font-black uppercase leading-[0.95] text-white sm:text-3xl md:text-4xl xl:text-5xl">
                {slide.judul}
              </h1>
              <p className="mt-2 max-w-xl text-xs leading-5 text-gray-200 md:mt-3 md:text-sm md:leading-6">
                {slide.deskripsi}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 md:mt-5">
                <Link
                  href={slide.hrefUtama}
                  className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-semibold text-white transition duration-300 hover:bg-primary-700 md:px-5 md:py-3 md:text-sm"
                >
                  {slide.tombolUtama}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Indicators */}
        <div className="absolute bottom-0 left-0 right-0 flex items-center justify-center px-4 py-4 md:py-5">
          <div className="flex items-center gap-2 rounded-full bg-black/40 px-3 py-1.5 backdrop-blur-sm">
            {heroSlides.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSlideAktif(index)}
                className={`transition-all duration-300 rounded-full ${
                  slideAktif === index ? 'w-8 h-2 bg-primary-500' : 'w-2 h-2 bg-white/40'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}