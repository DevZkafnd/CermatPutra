// Service untuk kalkulasi ongkos kirim via Biteship API (Native Integration)
const axios = require('axios');

const BITESHIP_API_KEY = process.env.BITESHIP_API_KEY;
const BITESHIP_ORIGIN_AREA_ID = process.env.BITESHIP_ORIGIN_AREA_ID;

if (!BITESHIP_API_KEY) {
  throw new Error('BITESHIP_API_KEY tidak ditemukan di environment variables');
}

if (!BITESHIP_ORIGIN_AREA_ID) {
  throw new Error('BITESHIP_ORIGIN_AREA_ID tidak ditemukan di environment variables');
}

/**
 * Ambil daftar area Biteship berdasarkan pencarian (untuk autocomplete frontend)
 * @param {string} searchInput - Kata kunci pencarian wilayah
 * @returns {Promise<Object>} Response dari Biteship Maps API
 */
const getBiteshipAreas = async (searchInput) => {
  try {
    const response = await axios.get('https://api.biteship.com/v1/maps/areas', {
      params: {
        countries: 'ID',
        input: searchInput,
        type: 'single',
      },
      headers: {
        Authorization: BITESHIP_API_KEY,
      },
    });

    return response.data;
  } catch (error) {
    if (error.response) {
      throw new Error(`Biteship API Error: ${error.response.data.message || error.response.statusText}`);
    }
    throw new Error(`Gagal mengambil area Biteship: ${error.message}`);
  }
};

/**
 * Hitung tarif ongkos kirim menggunakan Biteship Rates API
 * @param {string} destinationAreaId - Biteship area ID tujuan
 * @param {Array} items - Array item produk dengan struktur { name, value, weight, quantity }
 * @param {string} couriers - Kode kurir dipisahkan koma (contoh: "jne,jnt,sicepat")
 * @returns {Promise<Object>} Response dari Biteship Rates API
 */
const calculateShippingRates = async (destinationAreaId, items, couriers = 'jne,jnt,sicepat') => {
  try {
    const response = await axios.post(
      'https://api.biteship.com/v1/rates/couriers',
      {
        origin_area_id: BITESHIP_ORIGIN_AREA_ID,
        destination_area_id: destinationAreaId,
        couriers,
        items,
      },
      {
        headers: {
          Authorization: BITESHIP_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  } catch (error) {
    if (error.response) {
      // Log the full error details for debugging
      console.error('Biteship API Error Details:', JSON.stringify(error.response.data, null, 2));
      
      // Throw error with actual Biteship response details
      const errorMessage = error.response.data.error || error.response.data.message || error.response.statusText;
      const errorDetails = error.response.data.errors || error.response.data.details || null;
      
      const fullErrorMessage = errorDetails 
        ? `Biteship API Error: ${errorMessage}. Details: ${JSON.stringify(errorDetails)}`
        : `Biteship API Error: ${errorMessage}`;
      
      throw new Error(fullErrorMessage);
    }
    throw new Error(`Gagal menghitung ongkir: ${error.message}`);
  }
};

/**
 * DEPRECATED: Hitung jarak antara dua koordinat menggunakan rumus Haversine
 * (Kept for backward compatibility with existing COD verification)
 * @param {number} lat1 - Latitude titik asal
 * @param {number} lon1 - Longitude titik asal
 * @param {number} lat2 - Latitude titik tujuan
 * @param {number} lon2 - Longitude titik tujuan
 * @returns {number} Jarak dalam kilometer
 */
const hitungJarakHaversine = (lat1, lon1, lat2, lon2) => {
  const radiusBumi = 6371; // km

  const derajatKeRadian = (derajat) => (derajat * Math.PI) / 180;

  const deltaLat = derajatKeRadian(lat2 - lat1);
  const deltaLon = derajatKeRadian(lon2 - lon1);

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(derajatKeRadian(lat1)) *
      Math.cos(derajatKeRadian(lat2)) *
      Math.sin(deltaLon / 2) *
      Math.sin(deltaLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const jarakKm = radiusBumi * c;

  return parseFloat(jarakKm.toFixed(2));
};

/**
 * DEPRECATED: Verifikasi apakah lokasi tujuan masuk dalam radius COD (maks 50 km dari gudang)
 * (Kept for backward compatibility - recommend using Biteship for actual shipping)
 * @param {number} destLat - Latitude tujuan pengiriman
 * @param {number} destLng - Longitude tujuan pengiriman
 * @returns {Object} { bisa_cod: boolean, jarak_km: number }
 */
const verifikasiCOD = (destLat, destLng) => {
  // Koordinat gudang dari environment variable, fallback ke Bandung
  const gudangLat = parseFloat(process.env.GUDANG_LAT) || -6.974001;
  const gudangLng = parseFloat(process.env.GUDANG_LNG) || 107.630348;

  const jarakKm = hitungJarakHaversine(gudangLat, gudangLng, destLat, destLng);
  const bisaCOD = jarakKm <= 50.0;

  return {
    bisa_cod: bisaCOD,
    jarak_km: jarakKm,
  };
};

/**
 * DEPRECATED: Legacy wrapper - use calculateShippingRates instead
 * @param {string} originAreaId - ID area asal pengiriman (Biteship area ID)
 * @param {string} destinationAreaId - ID area tujuan pengiriman (Biteship area ID)
 * @param {string} couriers - Daftar kurir dipisahkan koma, misal: 'jne,jnt,sicepat'
 * @param {Array} items - Array item dengan struktur { name, value, weight, quantity }
 * @returns {Array} Daftar tarif pengiriman dari berbagai kurir
 */
const hitungOngkirEkspedisi = async (originAreaId, destinationAreaId, couriers, items) => {
  const result = await calculateShippingRates(destinationAreaId, items, couriers);
  return result.pricing || result.data || [];
};

/**
 * DEPRECATED: Legacy wrapper - use getBiteshipAreas instead
 * @param {string} keyword - Kata kunci pencarian wilayah (nama kota/kecamatan)
 * @returns {Array} Daftar area yang cocok dengan keyword
 */
const cariAreaBiteship = async (keyword) => {
  const result = await getBiteshipAreas(keyword);
  return result.areas || [];
};

module.exports = {
  getBiteshipAreas,
  calculateShippingRates,
  hitungJarakHaversine,
  verifikasiCOD,
  hitungOngkirEkspedisi,
  cariAreaBiteship,
};
