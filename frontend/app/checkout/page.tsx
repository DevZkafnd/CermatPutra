'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useKeranjang } from '@/context/KeranjangContext';
import { useAuth } from '@/context/AuthContext';
import { formatRupiah } from '@/lib/utils/formatRupiah';
import Input from '@/components/common/Input';
import Button from '@/components/common/Button';
import Loading from '@/components/common/Loading';
import Alert from '@/components/common/Alert';
import { MapComponent } from '@/components/map/MapComponent';
import { MapModal } from '@/components/map/MapModal';
import AddressSelector from '@/components/checkout/AddressSelector';
import { AlamatPengguna } from '@/types/pengguna.types';
import apiClient from '@/lib/api';

type CheckoutMode = 'login' | 'register' | 'guest' | null;
type AuthModalMode = 'login' | 'register' | null;

type CheckoutAddress = AlamatPengguna & {
  biteship_area_id?: string | null;
};

type BiteshipArea = {
  id: string;
  name: string;
  administrative_division_level_1_name?: string;
  administrative_division_level_2_name?: string;
  administrative_division_level_3_name?: string;
  postal_code?: string | number | null;
};

type BiteshipRate = {
  id: string;
  courier_name: string;
  courier_code: string;
  courier_service_name: string;
  duration: string;
  price: number;
};

const isExpressBiteshipRate = (rate: BiteshipRate) =>
  /\b(YES|ONS|SDS|EXPRESS|INSTANT|BEST|SUPER|KILAT)\b|SAME[\s-]?DAY|NEXT[\s-]?DAY/i.test(
    `${rate.courier_service_name} ${rate.duration}`
  );

export default function HalamanCheckout() {
  const router = useRouter();
  const { keranjang, loading: keranjangLoading, refreshKeranjang, removeFromCart } = useKeranjang();
  const { token, pengguna } = useAuth();
  const [mode, setMode] = useState<CheckoutMode>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>(null);

  const [directBuyItem, setDirectBuyItem] = useState<{
    produk_id: string;
    jumlah: number;
    produk?: any;
  } | null>(null);
  const [alamatList, setAlamatList] = useState<CheckoutAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const selectedAddress = useMemo(
    () => alamatList.find((address) => address.id === selectedAddressId) || alamatList[0],
    [alamatList, selectedAddressId]
  );

  // Ambil data buy direct & fetch detail produk dari API jika ada
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const directBuyData = window.localStorage.getItem('cermat-putra-direct-buy');
      if (directBuyData) {
        try {
          const parsed = JSON.parse(directBuyData);
          if (parsed.timestamp && Date.now() - parsed.timestamp < 5 * 60 * 1000) {
            apiClient
              .get(`/produk/${parsed.produk_id}`)
              .then((res) => {
                const prod = res.data?.data || res.data;
                setDirectBuyItem({
                  produk_id: parsed.produk_id,
                  jumlah: parsed.jumlah,
                  produk: prod,
                });
              })
              .catch((err) => console.error('Gagal mengambil detail produk buy direct:', err));
          }
          window.localStorage.removeItem('cermat-putra-direct-buy');
        } catch (error) {
          console.error('Failed to parse direct buy data:', error);
        }
      }
    }
  }, []);

  // Tarik alamat asli dari API jika user login
  useEffect(() => {
    const fetchAlamatUser = async () => {
      if (!token) return;
      try {
        const res = await apiClient.get('/alamat');
        const dataAlamat: CheckoutAddress[] = res.data?.data || [];
        setAlamatList(dataAlamat);

        const utama = dataAlamat.find((a) => a.is_utama) || dataAlamat[0];
        if (utama) {
          setSelectedAddressId(utama.id);
          setBilling({
            provinsi: utama.provinsi || '',
            kota: utama.kota || '',
            kecamatan: utama.kecamatan || '',
            kelurahan: utama.kelurahan || '',
            kode_pos: utama.kode_pos || '',
            alamat_lengkap: utama.alamat_lengkap || '',
            latitude: utama.latitude || '',
            longitude: utama.longitude || '',
          });
          setRecipient({
            nama: utama.nama_penerima || pengguna?.nama || '',
            email: utama.email || pengguna?.email || '',
            nomor_telepon: utama.nomor_telepon || pengguna?.nomor_telepon || '',
          });
        }
      } catch (err) {
        console.error('Gagal mengambil alamat checkout:', err);
      }
    };

    fetchAlamatUser();
  }, [token, pengguna]);

  const [selectedItemIds, setSelectedItemIds] = useState<string[] | null>(() => {
    if (typeof window === 'undefined') return null;
    const saved = window.localStorage.getItem('cermat-putra-cart-selected');
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed.filter((id: any) => typeof id === 'string') : null;
    } catch {
      return null;
    }
  });

  const [recipient, setRecipient] = useState({
    nama: pengguna?.nama || '',
    email: pengguna?.email || '',
    nomor_telepon: pengguna?.nomor_telepon || '',
  });

  const [billing, setBilling] = useState({
    provinsi: '',
    kota: '',
    kecamatan: '',
    kelurahan: '',
    kode_pos: '',
    alamat_lengkap: '',
    latitude: '',
    longitude: '',
  });

  const [mapModalOpen, setMapModalOpen] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [jarakKm, setJarakKm] = useState<number | null>(null);
  const [loadingCODVerification, setLoadingCODVerification] = useState(false);
  const [codVerificationError, setCodVerificationError] = useState<string | null>(null);

  const billingLocation = useMemo(() => {
    if (billing.latitude.trim() === '' || billing.longitude.trim() === '') {
      return undefined;
    }

    const lat = Number(billing.latitude);
    const lng = Number(billing.longitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return undefined;
    }

    return { lat, lng };
  }, [billing.latitude, billing.longitude]);

  const isAddressReady =
    billing.provinsi.trim() !== '' &&
    billing.kota.trim() !== '' &&
    billing.kecamatan.trim() !== '' &&
    billing.kode_pos.trim() !== '' &&
    billing.alamat_lengkap.trim().length >= 10;

  useEffect(() => {
    if (!isAddressReady || token) {
      setIsGeocoding(false);
      return;
    }
    let abortController: AbortController | null = null;
    const timeoutId = window.setTimeout(async () => {
      abortController = new AbortController();
      setIsGeocoding(true);
      try {
        const query = [
          billing.alamat_lengkap,
          billing.kelurahan,
          billing.kecamatan,
          billing.kota,
          billing.provinsi,
          billing.kode_pos,
          'Indonesia',
        ]
          .filter(Boolean)
          .join(', ');

        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=1&countrycodes=id&accept-language=id`,
          {
            signal: abortController.signal,
            headers: { 'User-Agent': 'CermatPutra/1.0' },
          }
        );

        if (!response.ok) throw new Error(`Forward geocoding gagal (${response.status})`);
        const results = await response.json();
        if (!Array.isArray(results) || results.length === 0) return;
        const result = results[0];
        const latitude = Number(result.lat);
        const longitude = Number(result.lon);

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) throw new Error('Koordinat tidak valid');
        setBilling((current) => ({ ...current, latitude: latitude.toString(), longitude: longitude.toString() }));
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        console.error('Forward geocoding error:', error);
      } finally {
        setIsGeocoding(false);
      }
    }, 1200);

    return () => {
      window.clearTimeout(timeoutId);
      if (abortController) abortController.abort();
    };
  }, [isAddressReady, billing.alamat_lengkap, billing.kelurahan, billing.kecamatan, billing.kota, billing.provinsi, billing.kode_pos, token]);

  useEffect(() => {
    if (!token && mode !== 'guest') return;
    setRecipient((current) => ({
      ...current,
      nama: current.nama || pengguna?.nama || '',
      email: current.email || pengguna?.email || '',
      nomor_telepon: current.nomor_telepon || pengguna?.nomor_telepon || '',
    }));
  }, [mode, pengguna, token]);

  const handleAddressSelect = (address: AlamatPengguna) => {
    setSelectedAddressId(address.id);
    setBilling({
      provinsi: address.provinsi || '',
      kota: address.kota || '',
      kecamatan: address.kecamatan || '',
      kelurahan: address.kelurahan || '',
      kode_pos: address.kode_pos || '',
      alamat_lengkap: address.alamat_lengkap || '',
      latitude: address.latitude || '',
      longitude: address.longitude || '',
    });
    setRecipient({
      nama: address.nama_penerima || recipient.nama,
      email: address.email || recipient.email,
      nomor_telepon: address.nomor_telepon || recipient.nomor_telepon,
    });
  };

  const errors = useMemo(() => {
    if (!token && mode !== 'guest') return {};

    const next: Record<string, string> = {};
    const nama = recipient.nama.trim();
    const email = recipient.email.trim();
    const tel = recipient.nomor_telepon.trim();

    if (!nama) next.nama = 'Nama penerima wajib diisi';
    if (!email) next.email = 'Email wajib diisi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Format email tidak valid';
    if (!tel) next.nomor_telepon = 'Nomor handphone wajib diisi';
    else if (!/^\d+$/.test(tel)) next.nomor_telepon = 'Nomor handphone hanya angka';

    if (token) {
      // Jika login, cukup pastikan alamat sudah dipilih via komponen AddressSelector
      if (!selectedAddressId) {
        next.alamat = 'Silakan pilih alamat pengiriman';
      }
    } else {
      // Jika guest, validasi seluruh form billing manual
      const prov = billing.provinsi.trim();
      const kota = billing.kota.trim();
      const kec = billing.kecamatan.trim();
      const alamat = billing.alamat_lengkap.trim();
      const kodePos = billing.kode_pos.trim();

      if (!prov) next.provinsi = 'Provinsi wajib diisi';
      if (!kota) next.kota = 'Kota / Kabupaten wajib diisi';
      if (!kec) next.kecamatan = 'Kecamatan wajib diisi';
      if (!alamat) next.alamat_lengkap = 'Alamat wajib diisi';
      else if (alamat.length < 10) next.alamat_lengkap = 'Alamat terlalu pendek';
      if (!kodePos) next.kode_pos = 'Kode pos wajib diisi';
      else if (!/^\d+$/.test(kodePos)) next.kode_pos = 'Kode pos hanya angka';

      // Restriksi khusus Guest: Maksimal 50 KM
      if (jarakKm !== null && jarakKm > 50) {
        next.jarak = 'Mode Guest hanya melayani pengiriman dengan jarak maksimal 50 KM.';
      }
    }

    return next;
  }, [billing, mode, recipient, token, selectedAddressId, jarakKm]);

  const cartItems = useMemo(() => keranjang?.item ?? [], [keranjang]);
  const isInteractive = Boolean(token) || mode === 'guest';
  const isReadOnly = !isInteractive;

  const checkoutItems = useMemo(() => {
    if (directBuyItem && directBuyItem.produk) {
      return [
        {
          id: `direct-${directBuyItem.produk.id}`,
          jumlah: directBuyItem.jumlah,
          produk: {
            id: directBuyItem.produk.id,
            nama: directBuyItem.produk.nama,
            harga: directBuyItem.produk.harga,
            berat_gram: directBuyItem.produk.berat_gram || 0,
            gambar_url: directBuyItem.produk.gambar_url,
          },
        },
      ];
    }
    if (!selectedItemIds) return cartItems;
    if (selectedItemIds.length === 0) return [];
    const set = new Set(selectedItemIds);
    return cartItems.filter((item) => set.has(item.id));
  }, [cartItems, selectedItemIds, directBuyItem]);

  const [shippingType, setShippingType] = useState<'regular' | 'express'>('regular');
  const [selectedBiteshipRateId, setSelectedBiteshipRateId] = useState('');

  const [voucherCode, setVoucherCode] = useState('');
  const [voucherApplied, setVoucherApplied] = useState<null | { code: string; potongan: number }>(null);
  const [voucherError, setVoucherError] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Tarif dan autocomplete area Biteship. API ini protected, sehingga hanya user login yang dapat menggunakannya.
  const [biteshipRates, setBiteshipRates] = useState<BiteshipRate[]>([]);
  const [loadingBiteship, setLoadingBiteship] = useState(false);
  const [biteshipError, setBiteshipError] = useState<string | null>(null);
  const [biteshipAreaQuery, setBiteshipAreaQuery] = useState('');
  const [biteshipAreas, setBiteshipAreas] = useState<BiteshipArea[]>([]);
  const [loadingBiteshipAreas, setLoadingBiteshipAreas] = useState(false);
  const [savingBiteshipArea, setSavingBiteshipArea] = useState(false);
  const [biteshipAreaError, setBiteshipAreaError] = useState<string | null>(null);
  const [codVerificationVerified, setCodVerificationVerified] = useState(false);
  const biteshipOriginAreaId = process.env.NEXT_PUBLIC_BITESHIP_ORIGIN_AREA_ID?.trim() || '';
  const selectedBiteshipAreaId = selectedAddress?.biteship_area_id?.trim() || '';

  // Alamat lama mungkin belum memiliki biteship_area_id. Isi pencarian otomatis
  // dari kecamatan/kota yang sudah tersimpan agar pengguna tidak perlu mengetik ulang.
  useEffect(() => {
    const savedAreaId = selectedAddress?.biteship_area_id?.trim();
    const existingAddressQuery = selectedAddress?.kecamatan?.trim() || selectedAddress?.kota?.trim() || '';
    setBiteshipAreaQuery(savedAreaId ? '' : existingAddressQuery);
    setBiteshipAreas([]);
    setBiteshipAreaError(null);
  }, [selectedAddressId, selectedAddress?.biteship_area_id, selectedAddress?.kecamatan, selectedAddress?.kota]);

  const totalPotongan = voucherApplied?.potongan ?? 0;
  const subtotal = useMemo(() => {
    return checkoutItems.reduce((total, item) => total + item.produk.harga * item.jumlah, 0);
  }, [checkoutItems]);

  // Cari area Biteship agar alamat lama dapat dipasangkan dengan area ID yang dibutuhkan API ongkir.
  useEffect(() => {
    const query = biteshipAreaQuery.trim();
    if (!token || query.length < 3) {
      setBiteshipAreas([]);
      setLoadingBiteshipAreas(false);
      setBiteshipAreaError(null);
      return;
    }

    let cancelled = false;
    const timeoutId = window.setTimeout(async () => {
      setLoadingBiteshipAreas(true);
      setBiteshipAreaError(null);
      try {
        const response = await apiClient.get('/alamat/biteship-areas', {
          params: { search: query },
        });
        const payload = response.data?.data;
        const areas = Array.isArray(payload?.areas)
          ? payload.areas
          : Array.isArray(payload?.data?.areas)
            ? payload.data.areas
            : Array.isArray(payload)
              ? payload
              : [];

        if (!cancelled) {
          setBiteshipAreas(
            areas.filter((area: any) => typeof area?.id === 'string' && typeof area?.name === 'string')
          );
          if (areas.length === 0) {
            setBiteshipAreaError('Area tidak ditemukan. Coba nama kecamatan atau kota yang lebih spesifik.');
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          setBiteshipAreas([]);
          setBiteshipAreaError(
            err.response?.data?.message || 'Gagal mencari area Biteship. Coba lagi beberapa saat.'
          );
        }
      } finally {
        if (!cancelled) setLoadingBiteshipAreas(false);
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [token, biteshipAreaQuery]);

  // Simpan Biteship area ID ke alamat terpilih. Backend terbaru mendukung field biteship_area_id pada PUT /alamat/:id.
  const handleSelectBiteshipArea = async (area: BiteshipArea) => {

    const postalCodeFromArea =
      area.postal_code != null
        ? String(area.postal_code).trim()
        : '';

    const postalCodeFromAddress =
      String(selectedAddress.kode_pos ?? '').trim();

    const normalizedPostalCode =
      postalCodeFromArea || postalCodeFromAddress;

    if (!normalizedPostalCode) {
     setBiteshipAreaError(
    'Kode pos tidak tersedia. Periksa alamat pengiriman terlebih dahulu.'
     );
     return;
    }

    setSavingBiteshipArea(true);
    setBiteshipAreaError(null);
    try {
      const updatedAddress: CheckoutAddress = {
      ...selectedAddress,
      biteship_area_id: area.id,
      kecamatan:
        area.administrative_division_level_3_name ||
        area.name ||
        selectedAddress.kecamatan,
      kota:
        area.administrative_division_level_2_name ||
        selectedAddress.kota,
      provinsi:
        area.administrative_division_level_1_name ||
        selectedAddress.provinsi,
        kode_pos: normalizedPostalCode,
};

      await apiClient.put(`/alamat/${selectedAddress.id}`, {
        biteship_area_id: updatedAddress.biteship_area_id,
        kecamatan: updatedAddress.kecamatan,
        kota: updatedAddress.kota,
        provinsi: updatedAddress.provinsi,
        kode_pos: normalizedPostalCode,
      });

      setAlamatList((current) =>
        current.map((address) => (address.id === updatedAddress.id ? updatedAddress : address))
      );
      setBilling((current) => ({
        ...current,
        kecamatan: updatedAddress.kecamatan || current.kecamatan,
        kota: updatedAddress.kota || '',
        provinsi: updatedAddress.provinsi || '',
        kode_pos: updatedAddress.kode_pos || '',
      }));
      setBiteshipAreaQuery('');
      setBiteshipAreas([]);
      setSuccess(`Area pengiriman ${area.name} berhasil disimpan.`);
    } catch (err: any) {
      setBiteshipAreaError(
        err.response?.data?.message || 'Gagal menyimpan area Biteship ke alamat. Coba lagi.'
      );
    } finally {
      setSavingBiteshipArea(false);
    }
  };

  // Tarif Biteship asli. Tidak ada fallback ke harga kurir statis jika API gagal.
  useEffect(() => {
    let cancelled = false;

    if (!token) {
      setBiteshipRates([]);
      setLoadingBiteship(false);
      setBiteshipError('Tarif Biteship tersedia setelah login dan memilih alamat yang tersimpan.');
      return;
    }
    if (checkoutItems.length === 0) {
      setBiteshipRates([]);
      setBiteshipError(null);
      setLoadingBiteship(false);
      return;
    }
    if (!selectedBiteshipAreaId) {
      setBiteshipRates([]);
      setLoadingBiteship(false);
      setBiteshipError('Pilih area Biteship untuk alamat ini terlebih dahulu agar tarif pengiriman bisa dihitung.');
      return;
    }
    if (!biteshipOriginAreaId) {
      setBiteshipRates([]);
      setLoadingBiteship(false);
      setBiteshipError('BITESHIP_ORIGIN_AREA_ID belum diteruskan ke frontend melalui NEXT_PUBLIC_BITESHIP_ORIGIN_AREA_ID.');
      return;
    }

    const items = checkoutItems.map((item) => ({
      name: item.produk.nama,
      value: Math.max(0, Number(item.produk.harga) || 0),
      weight: Math.max(1, Number(item.produk.berat_gram) || 1000),
      quantity: Math.max(1, Number(item.jumlah) || 1),
    }));

    const loadRates = async () => {
      setLoadingBiteship(true);
      setBiteshipError(null);
      try {
        const response = await apiClient.post('/alamat/ongkir/biteship', {
          originAreaId: biteshipOriginAreaId,
          destinationAreaId: selectedBiteshipAreaId,
          couriers: 'jne,jnt,sicepat',
          items,
        });

        const payload = response.data?.data;
        const rawRates: any[] = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.pricing)
            ? payload.pricing
            : Array.isArray(payload?.data)
              ? payload.data
              : [];

        const normalizedRates: BiteshipRate[] = rawRates
          .map((rate, index) => {
            const courierCode = String(rate.courier_code || rate.company || 'kurir').toLowerCase();
            const companyName = typeof rate.company === 'string' ? rate.company : rate.company?.name;
            const serviceName = String(
              rate.courier_service_name || rate.courier_service_code || rate.service_name || rate.service_type || 'Layanan'
            );
            const duration = String(
              rate.duration ||
                [rate.shipment_duration_range, rate.shipment_duration_unit].filter(Boolean).join(' ') ||
                'Estimasi mengikuti kurir'
            );
            const price = Number(rate.price);
            return {
              id: `${courierCode}-${serviceName}-${price}-${index}`,
              courier_name: String(rate.courier_name || companyName || courierCode.toUpperCase()),
              courier_code: courierCode,
              courier_service_name: serviceName,
              duration,
              price,
            };
          })
          .filter((rate) => Number.isFinite(rate.price) && rate.price >= 0);

        if (cancelled) return;
        setBiteshipRates(normalizedRates);
        setSelectedBiteshipRateId((current) =>
          normalizedRates.some((rate) => rate.id === current) ? current : normalizedRates[0]?.id || ''
        );
        if (normalizedRates.length === 0) {
          setBiteshipError('Biteship tidak mengembalikan tarif untuk area dan produk ini. Pastikan area dan berat produk benar.');
        }
      } catch (err: any) {
        if (!cancelled) {
          setBiteshipRates([]);
          setSelectedBiteshipRateId('');
          setBiteshipError(err.response?.data?.message || 'Gagal mengambil tarif Biteship. Periksa area tujuan dan konfigurasi API.');
        }
      } finally {
        if (!cancelled) setLoadingBiteship(false);
      }
    };

    loadRates();
    return () => {
      cancelled = true;
    };
  }, [token, checkoutItems, selectedBiteshipAreaId, biteshipOriginAreaId]);

  // Verifikasi COD menggunakan kontrak backend terbaru: { destLat, destLng } -> { bisa_cod, jarak_km }.
  const fetchCODVerification = async () => {
    if (!token) {
      setCodVerificationVerified(false);
      return;
    }

    const destinationLat = Number(billing.latitude);
    const destinationLng = Number(billing.longitude);
    if (!billing.latitude || !billing.longitude || !Number.isFinite(destinationLat) || !Number.isFinite(destinationLng)) {
      setCodVerificationVerified(false);
      setCodVerificationError('Koordinat lokasi alamat belum tersedia. Perbarui titik lokasi alamat terlebih dahulu.');
      return;
    }

    try {
      setLoadingCODVerification(true);
      setCodVerificationError(null);
      setCodVerificationVerified(false);

      const response = await apiClient.post('/alamat/cod/verifikasi', {
        destLat: destinationLat,
        destLng: destinationLng,
      });
      const data = response.data?.data || response.data;
      const distance = Number(data?.jarak_km);
      const canCOD = data?.bisa_cod === true && Number.isFinite(distance) && distance <= 50;

      if (Number.isFinite(distance)) setJarakKm(distance);
      setCodVerificationVerified(canCOD);
      if (!canCOD) {
        setCodVerificationError(
          Number.isFinite(distance)
            ? `Lokasi ${distance.toFixed(1)} km dari gudang. Pengiriman Sopir Toko hanya tersedia sampai 50 km.`
            : 'Lokasi belum dapat diverifikasi untuk pengiriman Sopir Toko.'
        );
      }
    } catch (err: any) {
      setCodVerificationVerified(false);
      setCodVerificationError(err.response?.data?.message || 'Gagal memverifikasi jarak COD.');
    } finally {
      setLoadingCODVerification(false);
    }
  };

  useEffect(() => {
    if (token && billing.latitude && billing.longitude) {
      fetchCODVerification();
    } else {
      setCodVerificationVerified(false);
      setCodVerificationError(null);
      if (token) setJarakKm(null);
    }
    // Koordinat alamat berubah hanya saat alamat atau titik peta berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, billing.latitude, billing.longitude]);

  const visibleBiteshipRates = useMemo(
    () => biteshipRates.filter((rate) => (shippingType === 'express' ? isExpressBiteshipRate(rate) : !isExpressBiteshipRate(rate))),
    [biteshipRates, shippingType]
  );
  const selectedBiteshipRate = visibleBiteshipRates.find((rate) => rate.id === selectedBiteshipRateId) || visibleBiteshipRates[0];

  useEffect(() => {
    if (shippingType === 'express' && codVerificationVerified && jarakKm !== null && jarakKm <= 50) return;
    if (!visibleBiteshipRates.some((rate) => rate.id === selectedBiteshipRateId)) {
      setSelectedBiteshipRateId(visibleBiteshipRates[0]?.id || '');
    }
  }, [shippingType, codVerificationVerified, jarakKm, visibleBiteshipRates, selectedBiteshipRateId]);

  const driverDeliveryAvailable =
    shippingType === 'express' && codVerificationVerified && !codVerificationError && jarakKm !== null && jarakKm <= 50;

  const shippingInfo = useMemo(() => {
    if (driverDeliveryAvailable) {
      return {
        tipe: 'express' as const,
        kurir: 'Sopir Toko',
        layanan: null as string | null,
        estimasi: 'Estimasi 0-1 Hari',
        ongkir: 0,
        rateId: null as string | null,
      };
    }
    if (selectedBiteshipRate) {
      return {
        tipe: shippingType,
        kurir: selectedBiteshipRate.courier_code,
        layanan: selectedBiteshipRate.courier_service_name,
        estimasi: selectedBiteshipRate.duration,
        ongkir: selectedBiteshipRate.price,
        rateId: selectedBiteshipRate.id,
      };
    }
    return {
      tipe: shippingType,
      kurir: '',
      layanan: null as string | null,
      estimasi: '',
      ongkir: 0,
      rateId: null as string | null,
    };
  }, [driverDeliveryAvailable, selectedBiteshipRate, shippingType]);

  const ongkir = shippingInfo.ongkir;
  const totalBayar = Math.max(0, subtotal + ongkir - totalPotongan);

  // Tarif harus benar-benar berasal dari Biteship, atau pengiriman Sopir Toko yang sudah diverifikasi.
  const shippingSelectionValid = Boolean(token) && (driverDeliveryAvailable || Boolean(selectedBiteshipRate));
  const isContinueEnabled =
    isInteractive && checkoutItems.length > 0 && Object.keys(errors).length === 0 && shippingSelectionValid;

  if (keranjangLoading) {
    return (
      <div className="container mx-auto px-4 py-12">
        <div className="flex justify-center items-center min-h-[400px]">
          <Loading size="lg" />
        </div>
      </div>
    );
  }

  if (!directBuyItem && (!keranjang || cartItems.length === 0)) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Alert type="info" message="Keranjang belanja kosong" className="mb-4" />
        <div className="text-center">
          <Link href="/produk"><Button>Mulai Belanja</Button></Link>
        </div>
      </div>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-12">
        <Alert type="info" message="Tidak ada produk yang dipilih untuk Checkout." className="mb-4" />
        <div className="text-center">
          <Link href="/keranjang"><Button>Kembali ke Keranjang</Button></Link>
        </div>
      </div>
    );
  }

  const applyVoucher = () => {
    const code = voucherCode.trim().toUpperCase();
    setSuccess('');
    setError('');
    setVoucherError('');
    if (!code) {
      setVoucherApplied(null);
      return;
    }
    if (code === 'MAYANSNEW' || code === 'CPHEMAT') {
      setVoucherApplied({ code, potongan: 25000 });
      setSuccess(`Voucher ${code} berhasil digunakan`);
      return;
    }
    setVoucherApplied(null);
    setVoucherError('Voucher tidak valid');
  };

const handleContinuePayment = async () => {
    // Guard clause: pastikan tidak ada error validasi form
    if (Object.keys(errors).length > 0) {
      setError('Harap lengkapi semua data penerima dan alamat pengiriman.');
      return;
    }
    if (!shippingSelectionValid) {
      setError('Pilih area alamat Biteship dan tarif pengiriman yang tersedia sebelum melanjutkan.');
      return;
    }

    setError('');
    setSuccess('');
    setIsSubmitting(true);

    try {
      const payload = {
        alamat_id: token ? selectedAddressId : undefined,
        items: checkoutItems.map((item) => ({
          produk_id: item.produk.id,
          jumlah: item.jumlah,
        })),
        nama_penerima: recipient.nama.trim(),
        nomor_telepon: recipient.nomor_telepon.trim(),
        email: recipient.email.trim(),
        provinsi: billing.provinsi.trim(),
        kota: billing.kota.trim(),
        kecamatan: billing.kecamatan.trim(),
        kelurahan: billing.kelurahan.trim(),
        kode_pos: billing.kode_pos.trim(),
        alamat_lengkap: billing.alamat_lengkap.trim(),
        latitude: billing.latitude.trim(),
        longitude: billing.longitude.trim(),
        metode_pengiriman: shippingType,
        jarak_km: jarakKm,
        kurir: shippingInfo.kurir,
        layanan_kurir: shippingInfo.layanan,
        ongkir: shippingInfo.ongkir,
        estimasi: shippingInfo.estimasi,
        metode_pembayaran: 'VIRTUAL_ACCOUNT', // Pembayaran online melalui Midtrans saja
        bank_va: null, // Bank selection handled by Midtrans UI
        kode_voucher: voucherApplied?.code || null,
        voucher_code: voucherApplied?.code || null,
        total_bayar: totalBayar,
      };

      const res = await apiClient.post('/pesanan/checkout', payload);

      // LOG: Lihat struktur response dari backend
      console.log('Response Checkout Backend:', res.data);

      const checkoutData = res.data?.data;

      // Ekstrak pesanan ID dari response
      const pesananId = checkoutData?.pesanan?.id || checkoutData?.id;

      // Ekstrak snap_token dari response (untuk VA)
      const snapToken = checkoutData?.snap_token;

      // Validasi pesananId harus ada
      if (!pesananId) {
        throw new Error('Gagal mendapatkan ID pesanan dari server.');
      }

      // Hapus item yang di-checkout dari keranjang
      const cartItemsToRemove = checkoutItems.filter((item) => !item.id.startsWith('direct-'));
      if (cartItemsToRemove.length > 0) {
        await Promise.allSettled(
          cartItemsToRemove.map((item) => removeFromCart(item.id))
        );
      }

      // Update state item terpilih di Local Storage
      const checkoutIds = new Set(checkoutItems.map((item) => item.id));
      const nextSelected = (selectedItemIds ?? cartItems.map((item) => item.id)).filter(
        (id) => !checkoutIds.has(id)
      );

      if (typeof window !== 'undefined') {
        window.localStorage.setItem('cermat-putra-cart-selected', JSON.stringify(nextSelected));
        setSelectedItemIds(nextSelected);
      }

      await refreshKeranjang();

      // Simpan snap_token Midtrans ke sessionStorage jika tersedia
      if (snapToken) {
        if (typeof window !== 'undefined') {
          const midtransData = {
            orderId: pesananId,
            snapToken: snapToken,
            createdAt: Date.now(),
          };
          window.sessionStorage.setItem(
            `cermat-putra-midtrans-${pesananId}`,
            JSON.stringify(midtransData)
          );
          console.log('Snap token saved to sessionStorage:', midtransData);
        }
      }

      // Redirect ke halaman pembayaran
      router.push(`/pembayaran?id=${encodeURIComponent(pesananId)}`);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Gagal melakukan checkout');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">Checkout</h1>

      {error && <Alert type="error" message={error} className="mb-6" />}
      {success && <Alert type="success" message={success} className="mb-6" />}

      {!token ? (
        <div className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-semibold text-gray-700">Pilih cara checkout</p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('login');
                setAuthModalOpen(true);
              }}
              className={`rounded-2xl border p-4 text-left transition ${
                mode === 'login' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 bg-white hover:border-primary-200'
              }`}
            >
              <p className="text-sm font-bold text-neutral-900">Login</p>
              <p className="mt-1 text-xs text-gray-500">Masuk untuk checkout lebih cepat</p>
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthModalMode('register');
                setAuthModalOpen(true);
              }}
              className={`rounded-2xl border p-4 text-left transition ${
                mode === 'register' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 bg-white hover:border-primary-200'
              }`}
            >
              <p className="text-sm font-bold text-neutral-900">Register</p>
              <p className="mt-1 text-xs text-gray-500">Buat akun baru dalam 1 menit</p>
            </button>
            <button
              type="button"
              onClick={() => setMode('guest')}
              className={`rounded-2xl border p-4 text-left transition ${
                mode === 'guest' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 bg-white hover:border-primary-200'
              }`}
            >
              <p className="text-sm font-bold text-neutral-900">Guest</p>
              <p className="mt-1 text-xs text-gray-500">Checkout tanpa login</p>
            </button>
          </div>

          {authModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl mx-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-gray-800">
                    {authModalMode === 'login' ? 'Login' : 'Register'}
                  </h2>
                  <button onClick={() => { setAuthModalOpen(false); setAuthModalMode(null); }} className="text-gray-500 hover:text-gray-700">
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
                <p className="text-gray-600 mb-6">
                  {authModalMode === 'login' ? 'Silakan login dengan akun Anda untuk melanjutkan checkout.' : 'Buat akun baru untuk checkout lebih cepat di masa depan.'}
                </p>
                <div className="space-y-3">
                  <Link href={`/${authModalMode}?redirect=/checkout`}>
                    <button type="button" onClick={() => setAuthModalOpen(false)} className="w-full rounded-lg bg-primary-600 px-4 py-3 text-white font-semibold transition hover:bg-primary-700">
                      Buka Halaman {authModalMode === 'login' ? 'Login' : 'Register'}
                    </button>
                  </Link>
                  <button type="button" onClick={() => { setAuthModalOpen(false); setAuthModalMode(null); }} className="w-full rounded-lg border border-gray-300 px-4 py-3 text-gray-700 font-semibold transition hover:bg-gray-50">
                    Tutup
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2">
          <div className={`space-y-6 ${isReadOnly ? 'opacity-60' : ''}`}>

            {/* INFORMASI PENERIMA */}
            <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm ${isReadOnly ? 'pointer-events-none' : ''}`}>
              <h2 className="text-lg font-black text-neutral-900">Informasi Penerima</h2>
              <p className="mt-1 text-sm text-gray-500">Data penerima untuk kebutuhan pengiriman dan notifikasi.</p>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input
                  label="Nama Penerima"
                  value={recipient.nama}
                  onChange={(e) => setRecipient((c) => ({ ...c, nama: e.target.value }))}
                  placeholder={token ? 'Nama akan terisi otomatis' : 'Masukkan nama penerima'}
                  error={errors.nama}
                  disabled={token ? true : false}
                  required
                />
                <Input
                  label="Nomor Handphone"
                  value={recipient.nomor_telepon}
                  onChange={(e) => setRecipient((c) => ({ ...c, nomor_telepon: e.target.value }))}
                  placeholder="08xxxxxxxxxx"
                  error={errors.nomor_telepon}
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  value={recipient.email}
                  onChange={(e) => setRecipient((c) => ({ ...c, email: e.target.value }))}
                  placeholder={token ? 'Email akan terisi otomatis' : 'email@example.com'}
                  error={errors.email}
                  disabled={token ? true : false}
                  required
                />
              </div>
            </div>

            {/* ALAMAT PENGIRIMAN: LOGIN USER */}
            {token && (
              <div className="space-y-3">
                <AddressSelector
                  alamatList={alamatList}
                  selectedAddressId={selectedAddressId}
                  onSelectAddress={handleAddressSelect}
                />

                {selectedAddress ? (
                  <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold text-neutral-900">Area Pengiriman Biteship</h3>
                    <p className="mt-1 text-xs text-gray-500">
                      Pilih area tujuan yang paling sesuai. Area ID ini dipakai untuk menghitung tarif kurir asli dari Biteship.
                    </p>
                    {selectedAddress.biteship_area_id ? (
                      <p className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
                        Area tujuan sudah tersimpan untuk alamat ini. Gua tidak meminta lu memilih area lagi.
                      </p>
                    ) : (
                      <>
                        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          Alamat ini dibuat sebelum integrasi Biteship, jadi Area ID belum tersimpan. Pencarian sudah diisi otomatis dari kecamatan/kota pada alamat lu. Pilih hasil yang cocok satu kali untuk menyimpan Area ID ke alamat ini.
                        </p>
                        <label htmlFor="biteship-area-search" className="mt-3 block text-xs font-semibold text-gray-700">
                          Area tujuan yang cocok dengan alamat tersimpan
                        </label>
                        <input
                          id="biteship-area-search"
                          type="text"
                          value={biteshipAreaQuery}
                          onChange={(event) => setBiteshipAreaQuery(event.target.value)}
                          placeholder="Nama kecamatan/kota terisi otomatis"
                          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-100"
                          autoComplete="off"
                        />
                        {loadingBiteshipAreas ? <p className="mt-2 text-xs text-gray-500">Mencari area berdasarkan alamat yang sudah tersimpan...</p> : null}
                        {biteshipAreaError ? <p className="mt-2 text-xs text-red-600">{biteshipAreaError}</p> : null}
                        {biteshipAreas.length > 0 ? (
                          <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-gray-200">
                            {biteshipAreas.map((area) => (
                              <button
                                key={area.id}
                                type="button"
                                disabled={savingBiteshipArea}
                                onClick={() => handleSelectBiteshipArea(area)}
                                className="block w-full border-b border-gray-100 px-3 py-3 text-left last:border-b-0 hover:bg-gray-50 disabled:opacity-60"
                              >
                                <span className="block text-sm font-semibold text-gray-800">{area.name}</span>
                                <span className="mt-1 block text-xs text-gray-500">
                                  {[area.administrative_division_level_3_name, area.administrative_division_level_2_name, area.administrative_division_level_1_name, area.postal_code]
                                    .filter(Boolean)
                                    .join(', ')}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : null}
                        {savingBiteshipArea ? <p className="mt-2 text-xs text-gray-500">Menyimpan area ke alamat...</p> : null}
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {/* ALAMAT PENGIRIMAN (BILLING ADDRESS FORM): GUEST USER */}
            {!token && (
              <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm ${isReadOnly ? 'pointer-events-none' : ''}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-black text-neutral-900">Alamat Pengiriman</h2>
                    <p className="mt-1 text-sm text-gray-500">Alamat lengkap untuk pengiriman barang.</p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input label="Provinsi" value={billing.provinsi} onChange={(e) => setBilling((current) => ({ ...current, provinsi: e.target.value, latitude: '', longitude: '' }))} placeholder="Masukkan provinsi" error={errors.provinsi} required />
                  <Input label="Kota / Kabupaten" value={billing.kota} onChange={(e) => setBilling((current) => ({ ...current, kota: e.target.value, latitude: '', longitude: '' }))} placeholder="Masukkan kota / kabupaten" error={errors.kota} required />
                  <Input label="Kecamatan" value={billing.kecamatan} onChange={(e) => setBilling((current) => ({ ...current, kecamatan: e.target.value, latitude: '', longitude: '' }))} placeholder="Masukkan kecamatan" error={errors.kecamatan} required />
                  <Input label="Kelurahan (Opsional)" value={billing.kelurahan} onChange={(e) => setBilling((current) => ({ ...current, kelurahan: e.target.value, latitude: '', longitude: '' }))} placeholder="Masukkan kelurahan" />
                  <Input label="Kode Pos" value={billing.kode_pos} onChange={(e) => setBilling((current) => ({ ...current, kode_pos: e.target.value, latitude: '', longitude: '' }))} placeholder="Masukkan kode pos" error={errors.kode_pos} required />
                </div>

                <div className="mt-4 space-y-1">
                  <label htmlFor="alamat_lengkap" className="block text-sm font-medium text-gray-700">Alamat Lengkap</label>
                  <textarea
                    id="alamat_lengkap"
                    value={billing.alamat_lengkap}
                    onChange={(e) => setBilling((c) => ({ ...c, alamat_lengkap: e.target.value, latitude: '', longitude: '' }))}
                    rows={3}
                    placeholder="Masukkan alamat lengkap"
                    className={`w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500 ${errors.alamat_lengkap ? 'border-red-500' : 'border-gray-300'}`}
                  />
                  {errors.alamat_lengkap ? <p className="text-sm text-red-500">{errors.alamat_lengkap}</p> : null}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Input label="Latitude (Opsional)" value={billing.latitude} onChange={(e) => setBilling((c) => ({ ...c, latitude: e.target.value }))} placeholder="Contoh: -6.2088" />
                  <Input label="Longitude (Opsional)" value={billing.longitude} onChange={(e) => setBilling((c) => ({ ...c, longitude: e.target.value }))} placeholder="Contoh: 106.8456" />
                </div>

                {billingLocation ? (
                  <div className="mt-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Lokasi Pengiriman</label>
                    <div onClick={() => setMapModalOpen(true)} className="cursor-pointer">
                      <MapComponent location={billingLocation} onMapClick={() => setMapModalOpen(true)} />
                    </div>
                    <p className="mt-2 text-xs text-gray-500">Klik peta untuk mengubah titik lokasi pengiriman.</p>
                  </div>
                ) : isAddressReady ? (
                  <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-4">
                    <p className="text-sm font-medium text-blue-800">{isGeocoding ? 'Sedang menentukan lokasi dari alamat...' : 'Lokasi peta belum ditemukan.'}</p>
                  </div>
                ) : null}

                <MapModal
                  isOpen={mapModalOpen}
                  onClose={() => setMapModalOpen(false)}
                  initialLocation={billingLocation}
                  onSave={(location) => {
                    setBilling((current) => ({ ...current, latitude: location.lat.toString(), longitude: location.lng.toString() }));
                    setMapModalOpen(false);
                  }}
                />
              </div>
            )}

            {/* METODE PENGIRIMAN */}
            <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm ${isReadOnly ? 'pointer-events-none' : ''}`}>
              <h2 className="text-lg font-black text-neutral-900">Shipping Method</h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                <button type="button" onClick={() => setShippingType('regular')} className={`rounded-2xl border p-4 text-left transition ${shippingType === 'regular' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-primary-200'}`}>
                  <p className="text-sm font-bold text-neutral-900">Reguler</p>
                  <p className="mt-1 text-xs text-gray-500">Pilih ekspedisi reguler</p>
                </button>
                <button type="button" onClick={() => setShippingType('express')} className={`rounded-2xl border p-4 text-left transition ${shippingType === 'express' ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-primary-200'}`}>
                  <p className="text-sm font-bold text-neutral-900">Express</p>
                  <p className="mt-1 text-xs text-gray-500">≤50 KM: Sopir Toko • &gt;50 KM: ekspedisi express</p>
                </button>
              </div>

              {/* Jarak KM: Manual input hanya untuk Guest, Auto dari API untuk authenticated users */}
              {!token ? (
                <div className="mt-5">
                  <Input
                    label="Perkiraan Jarak (KM)"
                    type="number"
                    value={jarakKm === null ? '' : String(jarakKm)}
                    onChange={(e) => setJarakKm(e.target.value === '' ? null : Number(e.target.value))}
                    placeholder="Contoh: 10"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Untuk guest: masukkan perkiraan jarak dari toko. Login untuk perhitungan otomatis.
                  </p>
                </div>
              ) : (
                <div className="mt-5">
                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-gray-700">Jarak Pengiriman</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {loadingCODVerification
                            ? 'Menghitung jarak dari lokasi Anda...'
                            : jarakKm === null
                              ? 'Jarak belum dihitung'
                              : `${jarakKm.toFixed(1)} KM dari toko`}
                        </p>
                      </div>
                      {loadingCODVerification ? (
                        <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary-600 border-t-transparent" />
                      ) : codVerificationVerified ? (
                        <div className="flex items-center gap-1 text-green-600">
                          <svg className="h-5 w-5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                          <span className="text-xs font-semibold">Terverifikasi</span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-amber-700">Belum diverifikasi</span>
                      )}
                    </div>
                    {codVerificationError && (
                      <div className="mt-3 rounded-lg border border-orange-200 bg-orange-50 p-3">
                        <p className="text-xs text-orange-700">{codVerificationError}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {loadingBiteship ? (
                <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
                  Menghitung tarif pengiriman dari Biteship...
                </div>
              ) : null}

              {biteshipError ? (
                <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  {biteshipError}
                </div>
              ) : null}

              {shippingType === 'express' && jarakKm !== null && jarakKm <= 50 ? (
                driverDeliveryAvailable ? (
                  <div className="mt-5 rounded-2xl border border-green-200 bg-green-50 p-4">
                    <p className="text-sm font-black text-neutral-900">Sopir Toko</p>
                    <p className="mt-1 text-xs text-gray-600">Lokasi berhasil diverifikasi dan masuk radius pengiriman toko (≤ 50 KM).</p>
                    <p className="mt-2 text-sm font-black text-neutral-900">{formatRupiah(0)}</p>
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <p className="text-sm font-bold text-amber-900">Verifikasi lokasi diperlukan</p>
                    <p className="mt-1 text-xs text-amber-800">
                      Opsi Sopir Toko gratis hanya tersedia jika backend berhasil memverifikasi koordinat alamat dan jaraknya tidak lebih dari 50 KM.
                    </p>
                    {loadingCODVerification ? <p className="mt-2 text-xs text-amber-800">Memverifikasi lokasi...</p> : null}
                    {codVerificationError ? <p className="mt-2 text-xs text-red-700">{codVerificationError}</p> : null}
                  </div>
                )
              ) : visibleBiteshipRates.length > 0 ? (
                <div className="mt-5 space-y-3">
                  {visibleBiteshipRates.map((rate) => (
                    <label
                      key={rate.id}
                      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${selectedBiteshipRate?.id === rate.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 hover:border-primary-200'}`}
                    >
                      <input
                        type="radio"
                        name="biteship-rate"
                        checked={selectedBiteshipRate?.id === rate.id}
                        onChange={() => setSelectedBiteshipRateId(rate.id)}
                        className="mt-1 h-5 w-5 accent-primary-600"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black text-neutral-900">{rate.courier_name} {rate.courier_service_name}</p>
                        <p className="mt-1 text-xs text-gray-500">Estimasi {rate.duration}</p>
                      </div>
                      <p className="whitespace-nowrap text-sm font-black text-neutral-900">{formatRupiah(rate.price)}</p>
                    </label>
                  ))}
                </div>
              ) : !loadingBiteship && !biteshipError ? (
                <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
                  {token
                    ? shippingType === 'express'
                      ? 'Biteship tidak mengembalikan layanan yang teridentifikasi sebagai express untuk area ini. Pilih Reguler atau coba area tujuan lain.'
                      : 'Belum ada tarif reguler yang tersedia untuk alamat dan produk ini.'
                    : 'Login dan pilih alamat tersimpan dengan Area ID Biteship untuk mengambil tarif pengiriman asli.'}
                </div>
              ) : null}
            </div>

            {/* PAYMENT METHOD */}
            <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm ${isReadOnly ? 'pointer-events-none' : ''}`}>
              <h2 className="text-lg font-black text-neutral-900">Payment Method</h2>
              <p className="mt-1 text-sm text-gray-500">Pilih metode pembayaran untuk pesanan Anda.</p>

              <div className="mt-4">
                <div className="w-full rounded-2xl border border-primary-500 bg-primary-50 p-4 text-left">
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="payment-method"
                      checked
                      readOnly
                      aria-label="Pembayaran Online (Midtrans)"
                      className="mt-1 h-5 w-5 accent-primary-600"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-neutral-900">Pembayaran Online (Midtrans)</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Virtual Account, E-Wallet, Kartu Kredit/Debit, dan lainnya.
                      </p>
                      <p className="mt-2 text-xs text-gray-600 font-medium">
                        Pilihan bank dan metode pembayaran akan ditampilkan di halaman pembayaran.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Info untuk Guest tentang keterbatasan perhitungan jarak */}
              {!token && (
                <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-4">
                  <div className="flex gap-2">
                    <svg className="h-5 w-5 flex-shrink-0 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                    </svg>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-blue-800">Mode Guest</p>
                      <p className="mt-1 text-xs text-blue-700">
                        Perhitungan jarak dilakukan secara manual. Login untuk mendapatkan perhitungan jarak pengiriman otomatis.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* VOUCHER */}
            <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm ${isReadOnly ? 'pointer-events-none' : ''}`}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-neutral-900">Voucher</h2>
                  <p className="mt-1 text-sm text-gray-500">Masukkan kode voucher untuk mendapatkan potongan harga.</p>
                </div>
                {!token ? (
                  <div className="rounded-lg bg-orange-50 px-3 py-2 text-right">
                    <svg className="h-5 w-5 text-orange-600 mx-auto mb-1" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" /></svg>
                    <p className="text-xs text-orange-700 font-medium">Login/Register untuk voucher</p>
                  </div>
                ) : null}
              </div>
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <Input label="Kode Voucher" value={voucherCode} onChange={(e) => setVoucherCode(e.target.value)} placeholder="Contoh: CPHEMAT" />
                <Button type="button" onClick={applyVoucher} className="sm:mt-[26px] sm:w-auto">Gunakan</Button>
              </div>

              {voucherError ? (
                <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3"><p className="text-sm font-semibold text-red-700">✗ {voucherError}</p></div>
              ) : null}

              {voucherApplied ? (
                <div className="mt-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3"><p className="text-sm font-semibold text-green-700">✓ Voucher {voucherApplied.code} aktif • Potongan {formatRupiah(voucherApplied.potongan)}</p></div>
              ) : null}
            </div>

            {/* PRODUCT LIST */}
            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-black text-neutral-900">Produk</h2>
              <div className="mt-5 space-y-4">
                {checkoutItems.map((item) => (
                  <div key={item.id} className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-4">
                    <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-gray-100">
                      {item.produk.gambar_url ? (
                        <Image src={item.produk.gambar_url} alt={item.produk.nama} fill className="object-cover" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-black text-neutral-900">{item.produk.nama}</p>
                      <p className="mt-1 text-sm font-black text-primary-600">{formatRupiah(item.produk.harga)}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-gray-600">
                        <span>Jumlah: {item.jumlah}</span>
                        <span>Variasi: -</span>
                        <span>Berat: {Math.max(0, Math.round(item.produk.berat_gram / 10) / 100)} kg</span>
                      </div>
                    </div>
                    <p className="text-sm font-black text-neutral-900">{formatRupiah(item.produk.harga * item.jumlah)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {isReadOnly ? (
            <div className="mt-6 rounded-2xl border border-primary-200 bg-primary-50 p-5 text-sm text-primary-800">
              Pilih Login, Register, atau Guest untuk mengaktifkan seluruh form checkout.
            </div>
          ) : null}
        </div>

        {/* SUMMARY PESANAN (Kanan) */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-md p-6 sticky top-24 lg:top-32 max-h-[calc(100vh-6rem)] lg:max-h-[calc(100vh-8rem)] overflow-y-auto border border-gray-200 z-20">
            <h3 className="font-bold text-gray-800 text-lg mb-4">Ringkasan Pesanan</h3>

            <div className="border-t pt-4 space-y-2 mb-4">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Ongkir</span>
                <span>{formatRupiah(ongkir)}</span>
              </div>
              {voucherApplied ? (
                <div className="flex justify-between text-gray-600">
                  <span>Voucher</span>
                  <span>-{formatRupiah(totalPotongan)}</span>
                </div>
              ) : null}
            </div>

            <div className="border-t pt-4 mb-6">
              <div className="flex justify-between font-bold text-gray-800 text-lg">
                <span>Total</span>
                <span className="text-primary-600">{formatRupiah(totalBayar)}</span>
              </div>
            </div>

            <Button
              className="w-full"
              isLoading={isSubmitting}
              disabled={isSubmitting || !isContinueEnabled}
              onClick={handleContinuePayment}
            >
              Lanjut Pembayaran
            </Button>

            {/* Dinamis Render Error Checkout berdasarkan errors array */}
            {isInteractive && Object.keys(errors).length > 0 ? (
              <p className="mt-3 text-xs text-red-600">
                {errors.jarak
                  ? errors.jarak
                  : 'Lengkapi data penerima dan alamat pengiriman sebelum lanjut.'}
              </p>
            ) : null}
            {!token && mode !== 'guest' ? <p className="mt-3 text-xs text-gray-500">Pilih Guest untuk mengaktifkan form checkout.</p> : null}
            {!token && mode === 'guest' ? (
              <p className="mt-3 text-xs text-amber-700">Dokumentasi backend saat ini menandai endpoint ongkir dan checkout sebagai protected. Login diperlukan untuk mengambil tarif Biteship dan menyelesaikan checkout melalui API yang tersedia.</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}