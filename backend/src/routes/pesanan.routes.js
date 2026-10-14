// Routes untuk manajemen pesanan dan checkout otomatis
const express = require('express');
const router = express.Router();
const pesananController = require('../controllers/pesanan.controller');
const { verifikasiToken } = require('../middlewares/auth.middleware');

/**
 * @swagger
 * /pesanan/checkout:
 *   post:
 *     summary: Checkout otomatis dari keranjang aktif pengguna dengan Midtrans Snap
 *     tags: [Pesanan]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - alamat_id
 *               - kurir
 *               - layanan_kurir
 *               - ongkir
 *             properties:
 *               alamat_id:
 *                 type: string
 *                 format: uuid
 *                 description: ID alamat pengiriman milik pengguna (harus memiliki biteship_area_id)
 *                 example: b2c3d4e5-f6a7-8901-bcde-f12345678901
 *               kurir:
 *                 type: string
 *                 description: Kode kurir pengiriman dari Biteship (wajib)
 *                 example: jne
 *               layanan_kurir:
 *                 type: string
 *                 description: Layanan kurir dari Biteship (REG, YES, EXPRESS, dll) - wajib
 *                 example: REG
 *               ongkir:
 *                 type: number
 *                 description: Biaya ongkos kirim dari Biteship Rates API (wajib)
 *                 example: 18000
 *               kode_voucher:
 *                 type: string
 *                 description: Kode voucher diskon (opsional)
 *                 example: DISKON10
 *               voucher_id:
 *                 type: string
 *                 format: uuid
 *                 description: ID voucher (opsional, alternatif kode_voucher)
 *     responses:
 *       201:
 *         description: Pesanan berhasil dibuat, returns snap_token dan redirect_url
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseSukses'
 *       400:
 *         description: Keranjang kosong atau data tidak valid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *       404:
 *         description: Alamat atau produk tidak ditemukan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 */
router.post('/checkout', verifikasiToken, pesananController.checkout);

/**
 * @swagger
 * /pesanan/webhook:
 *   post:
 *     summary: Webhook untuk menerima notifikasi status pembayaran dari Midtrans
 *     tags: [Pesanan]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - order_id
 *               - transaction_status
 *               - signature_key
 *               - status_code
 *               - gross_amount
 *             properties:
 *               order_id:
 *                 type: string
 *                 description: Nomor pesanan unik yang dibuat sistem
 *                 example: ORDER-1234567890-ABCD1234
 *               transaction_status:
 *                 type: string
 *                 description: Status transaksi dari Midtrans
 *                 enum: [capture, settlement, pending, deny, cancel, expire, refund]
 *                 example: settlement
 *               fraud_status:
 *                 type: string
 *                 description: Status fraud detection (opsional, untuk kartu kredit)
 *                 enum: [accept, deny, challenge]
 *                 example: accept
 *               signature_key:
 *                 type: string
 *                 description: Hash SHA-512 untuk validasi integritas notifikasi
 *                 example: 3b5d1c2a7f8e9d0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a
 *               status_code:
 *                 type: string
 *                 description: Kode status HTTP dari Midtrans
 *                 example: "200"
 *               gross_amount:
 *                 type: string
 *                 description: Total pembayaran dalam string
 *                 example: "150000.00"
 *               payment_type:
 *                 type: string
 *                 description: Metode pembayaran yang digunakan
 *                 example: bank_transfer
 *               transaction_time:
 *                 type: string
 *                 format: date-time
 *                 description: Waktu transaksi dari Midtrans
 *                 example: "2024-01-15 10:30:00"
 *     responses:
 *       200:
 *         description: Notifikasi berhasil diproses
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sukses:
 *                   type: boolean
 *                   example: true
 *                 pesan:
 *                   type: string
 *                   example: Notifikasi berhasil diproses
 *                 data:
 *                   type: object
 *                   properties:
 *                     order_id:
 *                       type: string
 *                       example: ORDER-1234567890-ABCD1234
 *                     status_pesanan:
 *                       type: string
 *                       example: DIBAYAR
 *                     status_pembayaran:
 *                       type: string
 *                       example: BERHASIL
 *       403:
 *         description: Signature key tidak valid
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 sukses:
 *                   type: boolean
 *                   example: false
 *                 pesan:
 *                   type: string
 *                   example: Signature key tidak valid - notifikasi ditolak
 */
router.post('/webhook', pesananController.webhookMidtrans);

/**
 * @swagger
 * /pesanan:
 *   get:
 *     summary: Mengambil riwayat pesanan milik pengguna yang sedang login
 *     tags: [Pesanan]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Berhasil mengambil riwayat pesanan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseSukses'
 *       401:
 *         description: Unauthorized
 */
router.get('/', verifikasiToken, pesananController.getRiwayatPesanan);

/**
 * @swagger
 * /pesanan/{id}:
 *   get:
 *     summary: Mengambil detail pesanan berdasarkan ID
 *     tags: [Pesanan]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: ID unik pesanan
 *     responses:
 *       200:
 *         description: Berhasil mengambil detail pesanan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseSukses'
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Pesanan tidak ditemukan
 */
router.get('/:id', verifikasiToken, pesananController.getDetailPesanan);

module.exports = router;
