// Service untuk manajemen pesanan dan integrasi Midtrans
const prisma = require('../config/database');
const crypto = require('crypto');

// Validasi dan inisialisasi Midtrans Snap Client
if (!process.env.MIDTRANS_SERVER_KEY) {
  throw new Error('MIDTRANS_SERVER_KEY tidak ditemukan di environment variables');
}

const midtransClient = require('midtrans-client');
const snapClient = new midtransClient.Snap({
  serverKey: process.env.MIDTRANS_SERVER_KEY || '',
  clientKey: process.env.MIDTRANS_CLIENT_KEY || '',
  isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
});

/**
 * Buat pesanan baru secara otomatis dari keranjang pengguna
 * @param {string} penggunaId
 * @param {Object} data - { alamat_id, kurir, layanan_kurir, ongkir, voucher_id, kode_voucher }
 */
const buatPesanan = async (penggunaId, data) => {
  const { alamat_id, kurir, layanan_kurir, ongkir, voucher_id, kode_voucher } = data;

  if (!alamat_id) throw new Error('Alamat pengiriman wajib dipilih');

  // Validasi alamat milik pengguna ini
  const alamat = await prisma.alamat.findFirst({
    where: { id: alamat_id, pengguna_id: penggunaId },
  });
  if (!alamat) throw new Error('Alamat tidak ditemukan');

  // Ambil data pengguna
  const pengguna = await prisma.pengguna.findUnique({ where: { id: penggunaId } });

  // Ambil keranjang aktif pengguna
  const keranjang = await prisma.keranjang.findFirst({
    where: { pengguna_id: penggunaId },
    include: {
      item: {
        include: { produk: true },
      },
    },
  });

  if (!keranjang || keranjang.item.length === 0) {
    throw new Error('Keranjang belanja kosong');
  }

  // Validasi stok dan hitung subtotal
  let subtotal = 0;
  const detailItemPesanan = [];
  const itemMidtrans = [];

  for (const itemKeranjang of keranjang.item) {
    const { produk, jumlah } = itemKeranjang;

    if (!produk.is_aktif) throw new Error(`Produk "${produk.nama}" sudah tidak aktif`);
    if (produk.stok < jumlah) throw new Error(`Stok produk "${produk.nama}" tidak mencukupi`);

    const hargaSatuan = Number(produk.harga);
    const itemSubtotal = hargaSatuan * jumlah;
    subtotal += itemSubtotal;

    detailItemPesanan.push({
      produk_id: produk.id,
      nama_produk: produk.nama,
      harga_satuan: hargaSatuan,
      jumlah,
      subtotal: itemSubtotal,
    });

    itemMidtrans.push({
      id: produk.id,
      price: hargaSatuan,
      quantity: jumlah,
      name: produk.nama.substring(0, 50),
    });
  }

  // Validasi dan hitung diskon voucher (opsional)
  let diskon = 0;
  let voucherId = voucher_id || null;

  if (kode_voucher || voucher_id) {
    let voucher = null;

    if (kode_voucher) {
      voucher = await prisma.voucher.findUnique({ where: { kode: kode_voucher } });
    } else if (voucher_id) {
      voucher = await prisma.voucher.findUnique({ where: { id: voucher_id } });
    }

    if (voucher) {
      const sekarang = new Date();
      const masihAktif = voucher.is_aktif &&
        sekarang >= voucher.tanggal_mulai &&
        sekarang <= voucher.tanggal_berakhir;

      if (masihAktif) {
        const nilaiDiskon = Number(voucher.nilai_diskon);
        const maksimalDiskon = voucher.maksimal_diskon ? Number(voucher.maksimal_diskon) : null;

        if (voucher.tipe_diskon === 'PERSENTASE') {
          diskon = (subtotal * nilaiDiskon) / 100;
          if (maksimalDiskon && diskon > maksimalDiskon) diskon = maksimalDiskon;
        } else {
          diskon = nilaiDiskon;
        }
        diskon = Math.min(Math.round(diskon), subtotal);
        voucherId = voucher.id;
      }
    }
  }

  const ongkirNominal = Number(ongkir) || 0;
  const totalPembayaran = subtotal - diskon + ongkirNominal;
  const nomorPesanan = `ORDER-${Date.now()}-${penggunaId.substring(0, 8).toUpperCase()}`;

  // Simpan pesanan dalam Prisma transaction (TANPA menghapus keranjang dulu)
  const pesananBaru = await prisma.$transaction(async (tx) => {
    const pesanan = await tx.pesanan.create({
      data: {
        nomor_pesanan: nomorPesanan,
        pengguna_id: penggunaId,
        alamat_id,
        voucher_id: voucherId,
        kurir: kurir || null,
        layanan_kurir: layanan_kurir || null,
        total_produk: subtotal,
        diskon,
        ongkir: ongkirNominal,
        total_pembayaran: totalPembayaran,
        status: 'MENUNGGU_PEMBAYARAN',
      },
    });

    await tx.itemPesanan.createMany({
      data: detailItemPesanan.map((item) => ({
        pesanan_id: pesanan.id,
        ...item,
      })),
    });

    // Kurangi stok produk
    for (const item of keranjang.item) {
      await tx.produk.update({
        where: { id: item.produk_id },
        data: { stok: { decrement: item.jumlah } },
      });
    }

    const pembayaran = await tx.pembayaran.create({
      data: {
        pesanan_id: pesanan.id,
        metode_pembayaran: `${kurir || 'midtrans'} ${layanan_kurir || ''}`.trim(),
        jumlah: totalPembayaran,
        status: 'PENDING',
        midtrans_order_id: nomorPesanan,
      },
    });

    return { pesanan, pembayaran };
  });

  // Tambah ongkir sebagai item Midtrans
  if (ongkirNominal > 0) {
    itemMidtrans.push({
      id: 'ONGKIR',
      price: ongkirNominal,
      quantity: 1,
      name: `Ongkir (${kurir || 'Ekspedisi'} ${layanan_kurir || ''})`.trim(),
    });
  }

  // Kurangi diskon dari Midtrans item jika ada
  if (diskon > 0) {
    itemMidtrans.push({
      id: 'DISKON',
      price: -diskon,
      quantity: 1,
      name: 'Diskon Voucher',
    });
  }

  // Inisialisasi Midtrans Snap
  const parameterMidtrans = {
    transaction_details: {
      order_id: nomorPesanan,
      gross_amount: totalPembayaran,
    },
    item_details: itemMidtrans,
    customer_details: {
      first_name: pengguna.nama,
      email: pengguna.email,
      phone: pengguna.nomor_telepon || '',
      shipping_address: {
        first_name: alamat.nama_penerima,
        phone: alamat.nomor_telepon,
        address: alamat.alamat_lengkap,
        city: alamat.kota,
        postal_code: alamat.kode_pos,
        country_code: 'IDN',
      },
    },
  };

  const transaksiMidtrans = await snapClient.createTransaction(parameterMidtrans);

  await prisma.pembayaran.update({
    where: { pesanan_id: pesananBaru.pesanan.id },
    data: {
      midtrans_token: transaksiMidtrans.token,
      url_pembayaran: transaksiMidtrans.redirect_url,
    },
  });

  // HANYA setelah Midtrans berhasil, baru kosongkan keranjang
  await prisma.itemKeranjang.deleteMany({
    where: { keranjang_id: keranjang.id },
  });

  return {
    pesanan: pesananBaru.pesanan,
    ringkasan: {
      subtotal,
      diskon,
      ongkir: ongkirNominal,
      total_pembayaran: totalPembayaran,
    },
    snap_token: transaksiMidtrans.token,
    redirect_url: transaksiMidtrans.redirect_url,
  };
};

/**
 * Proses notifikasi webhook dari Midtrans
 */
const prosesWebhookMidtrans = async (notifikasi) => {
  const {
    order_id,
    transaction_status,
    fraud_status,
    signature_key,
    gross_amount,
    status_code,
  } = notifikasi;

  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const hashString = `${order_id}${status_code}${gross_amount}${serverKey}`;
  const expectedSignature = crypto.createHash('sha512').update(hashString).digest('hex');

  if (signature_key !== expectedSignature) {
    throw new Error('Signature key tidak valid - notifikasi ditolak');
  }

  let statusPesanan;
  let statusPembayaran;
  let tanggalBayar = null;

  if (transaction_status === 'capture' || transaction_status === 'settlement') {
    if (fraud_status === 'accept' || transaction_status === 'settlement') {
      statusPesanan = 'DIBAYAR';
      statusPembayaran = 'BERHASIL';
      tanggalBayar = new Date();
    }
  } else if (transaction_status === 'cancel' || transaction_status === 'deny') {
    statusPesanan = 'DIBATALKAN';
    statusPembayaran = 'GAGAL';
  } else if (transaction_status === 'expire') {
    statusPesanan = 'DIBATALKAN';
    statusPembayaran = 'EXPIRED';
  } else if (transaction_status === 'pending') {
    statusPesanan = 'MENUNGGU_PEMBAYARAN';
    statusPembayaran = 'PENDING';
  }

  if (!statusPesanan) {
    return { pesan: `Status ${transaction_status} tidak memerlukan update` };
  }

  const pembayaran = await prisma.pembayaran.findFirst({
    where: { midtrans_order_id: order_id },
    include: { pesanan: true },
  });

  if (!pembayaran) throw new Error(`Pesanan dengan order_id ${order_id} tidak ditemukan`);

  await prisma.$transaction([
    prisma.pesanan.update({
      where: { id: pembayaran.pesanan_id },
      data: { status: statusPesanan },
    }),
    prisma.pembayaran.update({
      where: { id: pembayaran.id },
      data: {
        status: statusPembayaran,
        ...(tanggalBayar && { tanggal_bayar: tanggalBayar }),
      },
    }),
  ]);

  return { order_id, status_pesanan: statusPesanan, status_pembayaran: statusPembayaran };
};

const getRiwayatPesanan = async (penggunaId) => {
  return prisma.pesanan.findMany({
    where: { pengguna_id: penggunaId },
    include: {
      item: { include: { produk: { select: { id: true, nama: true, gambar_url: true } } } },
      pembayaran: true,
      alamat: true,
    },
    orderBy: { dibuat_pada: 'desc' },
  });
};

const getDetailPesanan = async (penggunaId, pesananId) => {
  const pesanan = await prisma.pesanan.findFirst({
    where: { id: pesananId, pengguna_id: penggunaId },
    include: {
      item: { include: { produk: { select: { id: true, nama: true, gambar_url: true, harga: true } } } },
      pembayaran: true,
      alamat: true,
    },
  });
  if (!pesanan) throw new Error('Pesanan tidak ditemukan');
  return pesanan;
};

module.exports = {
  buatPesanan,
  prosesWebhookMidtrans,
  getRiwayatPesanan,
  getDetailPesanan,
};
