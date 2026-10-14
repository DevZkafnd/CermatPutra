// Service untuk manajemen dan validasi voucher diskon
const prisma = require('../config/database');

/**
 * Ambil semua voucher aktif yang tersedia untuk pengguna
 */
const getVoucherAktif = async () => {
  const sekarang = new Date();
  return prisma.voucher.findMany({
    where: {
      is_aktif: true,
      tanggal_mulai: { lte: sekarang },
      tanggal_berakhir: { gte: sekarang },
    },
    orderBy: { dibuat_pada: 'desc' },
  });
};

/**
 * Ambil semua voucher (Admin) dengan pagination
 */
const getAllVoucherAdmin = async ({ halaman = 1, batas = 20 } = {}) => {
  const skip = (parseInt(halaman) - 1) * parseInt(batas);
  const [daftarVoucher, total] = await Promise.all([
    prisma.voucher.findMany({
      skip,
      take: parseInt(batas),
      orderBy: { dibuat_pada: 'desc' },
    }),
    prisma.voucher.count(),
  ]);
  return {
    data: daftarVoucher,
    meta: {
      total_item: total,
      total_halaman: Math.ceil(total / parseInt(batas)),
      halaman_saat_ini: parseInt(halaman),
      batas_per_halaman: parseInt(batas),
    },
  };
};

/**
 * Buat voucher baru (Admin)
 */
const buatVoucher = async (data) => {
  return prisma.voucher.create({ data });
};

/**
 * Update voucher (Admin)
 */
const updateVoucher = async (id, data) => {
  const ada = await prisma.voucher.findUnique({ where: { id } });
  if (!ada) throw new Error('Voucher tidak ditemukan');
  return prisma.voucher.update({ where: { id }, data });
};

/**
 * Hapus voucher (Admin)
 */
const hapusVoucher = async (id) => {
  const ada = await prisma.voucher.findUnique({ where: { id } });
  if (!ada) throw new Error('Voucher tidak ditemukan');
  return prisma.voucher.delete({ where: { id } });
};

/**
 * Validasi voucher berdasarkan kode dan subtotal keranjang pengguna (otomatis)
 * @param {string} kode - Kode voucher
 * @param {string} penggunaId - ID pengguna yang sedang login
 */
const validasiVoucher = async (kode, penggunaId) => {
  // Hitung subtotal dari keranjang aktif pengguna
  const keranjang = await prisma.keranjang.findFirst({
    where: { pengguna_id: penggunaId },
    include: { item: { include: { produk: true } } },
  });

  if (!keranjang || keranjang.item.length === 0) {
    throw new Error('Keranjang belanja kosong');
  }

  const totalBelanja = keranjang.item.reduce((sum, item) => {
    return sum + (item.jumlah * Number(item.produk.harga));
  }, 0);

  // Cari voucher
  const voucher = await prisma.voucher.findUnique({ where: { kode } });
  if (!voucher) throw new Error('Voucher tidak ditemukan');
  if (!voucher.is_aktif) throw new Error('Voucher sudah tidak aktif');

  const sekarang = new Date();
  if (sekarang < voucher.tanggal_mulai || sekarang > voucher.tanggal_berakhir) {
    throw new Error('Voucher sudah kedaluwarsa atau belum aktif');
  }

  if (voucher.kuota !== null && voucher.kuota !== undefined) {
    const terpakai = await prisma.pesanan.count({ where: { voucher_id: voucher.id } });
    if (terpakai >= voucher.kuota) throw new Error('Kuota voucher sudah habis');
  }

  const pembelianMinimum = Number(voucher.pembelian_minimum) || 0;
  if (pembelianMinimum > 0 && totalBelanja < pembelianMinimum) {
    throw new Error(`Minimal belanja untuk voucher ini adalah Rp${pembelianMinimum.toLocaleString('id-ID')}`);
  }

  const nilaiDiskon = Number(voucher.nilai_diskon);
  const maksimalDiskon = voucher.maksimal_diskon ? Number(voucher.maksimal_diskon) : null;
  let diskonDihitung = 0;

  if (voucher.tipe_diskon === 'PERSENTASE') {
    diskonDihitung = (totalBelanja * nilaiDiskon) / 100;
    if (maksimalDiskon && diskonDihitung > maksimalDiskon) diskonDihitung = maksimalDiskon;
  } else {
    diskonDihitung = nilaiDiskon;
  }

  diskonDihitung = Math.min(diskonDihitung, totalBelanja);

  return {
    valid: true,
    voucher_id: voucher.id,
    kode: voucher.kode,
    tipe_diskon: voucher.tipe_diskon,
    nilai_diskon: nilaiDiskon,
    maksimal_diskon: maksimalDiskon,
    total_belanja: Math.round(totalBelanja),
    diskon_dihitung: Math.round(diskonDihitung),
    total_setelah_diskon: Math.round(totalBelanja - diskonDihitung),
  };
};

module.exports = {
  getVoucherAktif,
  getAllVoucherAdmin,
  buatVoucher,
  updateVoucher,
  hapusVoucher,
  validasiVoucher,
};
