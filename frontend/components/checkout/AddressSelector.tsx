'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlamatPengguna } from '@/types/pengguna.types';

interface AddressSelectorProps {
  alamatList: AlamatPengguna[];
  selectedAddressId: string | null;
  onSelectAddress: (address: AlamatPengguna) => void;
}

export default function AddressSelector({
  alamatList,
  selectedAddressId,
  onSelectAddress,
}: AddressSelectorProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Ambil alamat terpilih berdasarkan selectedAddressId atau gunakan alamat pertama
  const selectedAddress =
    alamatList.find((a) => a.id === selectedAddressId) || alamatList[0];

  if (!selectedAddress) {
    return null;
  }

  const formatAlamatLengkap = (a: AlamatPengguna) => {
    return [a.alamat_lengkap, a.kelurahan, a.kecamatan, a.kota, a.provinsi, a.kode_pos]
      .filter(Boolean)
      .join(', ');
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-black text-neutral-900">Alamat Pengiriman</h2>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="text-sm font-bold text-red-600 hover:text-red-700 transition"
        >
          Ubah
        </button>
      </div>

      {/* Kartu Alamat Terpilih */}
      <div className="rounded-2xl border border-red-200 bg-red-50/30 p-5">
        <div className="flex items-start gap-3">
          <div className="mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-neutral-900">{selectedAddress.nama_penerima}</span>
              <span className="text-gray-400">|</span>
              <span className="text-sm text-gray-700">{selectedAddress.nomor_telepon}</span>
              {selectedAddress.is_utama && (
                <span className="rounded-full border border-red-500 px-2 py-0.5 text-[10px] font-bold text-red-600 uppercase">
                  UTAMA
                </span>
              )}
            </div>

            {selectedAddress.label && (
              <div className="mt-1">
                <span className="inline-block rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {selectedAddress.label}
                </span>
              </div>
            )}

            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              {formatAlamatLengkap(selectedAddress)}
            </p>
          </div>
        </div>
      </div>

      {/* Modal Pilih Alamat Pengiriman */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-neutral-900">Pilih Alamat Pengiriman</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="mt-4 overflow-y-auto flex-1 space-y-3 pr-1">
              {alamatList.map((alamat) => {
                const isSelected = alamat.id === selectedAddress.id;
                return (
                  <div
                    key={alamat.id}
                    onClick={() => {
                      onSelectAddress(alamat);
                      setIsModalOpen(false);
                    }}
                    className={`cursor-pointer rounded-2xl border p-4 transition relative ${
                      isSelected
                        ? 'border-red-500 bg-red-50/30'
                        : 'border-gray-200 hover:border-red-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="selected_address"
                        checked={isSelected}
                        onChange={() => {
                          onSelectAddress(alamat);
                          setIsModalOpen(false);
                        }}
                        className="mt-1 h-4 w-4 accent-red-600"
                      />
                      <div className="flex-1 min-w-0 pr-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-neutral-900">{alamat.nama_penerima}</span>
                          <span className="text-gray-400">|</span>
                          <span className="text-sm text-gray-700">{alamat.nomor_telepon}</span>
                          {alamat.is_utama && (
                            <span className="rounded-full border border-red-500 px-2 py-0.5 text-[10px] font-bold text-red-600 uppercase">
                              UTAMA
                            </span>
                          )}
                        </div>

                        {alamat.label && (
                          <div className="mt-1">
                            <span className="inline-block rounded-md bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                              {alamat.label}
                            </span>
                          </div>
                        )}

                        <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                          {formatAlamatLengkap(alamat)}
                        </p>
                      </div>

                      {isSelected && (
                        <div className="absolute top-4 right-4 text-red-600">
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-100">
              <Link href="/profil/alamat">
                <button
                  type="button"
                  className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white transition hover:bg-red-700"
                >
                  Tambah Alamat
                </button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}