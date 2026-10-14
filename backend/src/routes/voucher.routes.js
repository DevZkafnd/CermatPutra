// Routes untuk manajemen voucher
const express = require('express');
const router = express.Router();
const voucherController = require('../controllers/voucher.controller');
const { verifikasiToken, periksaRole } = require('../middlewares/auth.middleware');

/**
 * @swagger
 * /voucher:
 *   get:
 *     summary: Mendapatkan semua voucher aktif yang tersedia
 *     tags: [Voucher]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Berhasil mengambil daftar voucher aktif
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseSukses'
 */
router.get('/', verifikasiToken, voucherController.getVoucherAktif);

/**
 * @swagger
 * /voucher/admin:
 *   get:
 *     summary: Mendapatkan semua voucher (Admin only)
 *     tags: [Voucher]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: halaman
 *         in: query
 *         schema:
 *           type: integer
 *           default: 1
 *       - name: batas
 *         in: query
 *         schema:
 *           type: integer
 *           default: 20
 *     responses:
 *       200:
 *         description: Berhasil mengambil semua voucher
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseSukses'
 *       403:
 *         description: Forbidden
 */
router.get('/admin', verifikasiToken, periksaRole('ADMIN', 'SUPER_ADMIN'), voucherController.getAllVoucherAdmin);

/**
 * @swagger
 * /voucher/validate:
 *   post:
 *     summary: Validasi voucher berdasarkan kode dan kalkulasi otomatis dari keranjang pengguna
 *     tags: [Voucher]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - kode
 *             properties:
 *               kode:
 *                 type: string
 *                 example: DISKON10
 *     responses:
 *       200:
 *         description: Voucher valid, diskon berhasil dihitung dari subtotal keranjang
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseSukses'
 *       400:
 *         description: Voucher tidak valid atau keranjang kosong
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 */
router.post('/validate', verifikasiToken, voucherController.validateVoucher);

/**
 * @swagger
 * /voucher:
 *   post:
 *     summary: Buat voucher baru (Admin only)
 *     tags: [Voucher]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - kode
 *               - tipe_diskon
 *               - nilai_diskon
 *               - tanggal_mulai
 *               - tanggal_berakhir
 *             properties:
 *               kode:
 *                 type: string
 *                 example: LEBARAN2025
 *               tipe_diskon:
 *                 type: string
 *                 enum: [PERSENTASE, NOMINAL]
 *                 example: PERSENTASE
 *               nilai_diskon:
 *                 type: number
 *                 example: 10
 *               pembelian_minimum:
 *                 type: number
 *                 example: 200000
 *               maksimal_diskon:
 *                 type: number
 *                 example: 50000
 *               kuota:
 *                 type: integer
 *                 example: 100
 *               tanggal_mulai:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-01-01T00:00:00Z"
 *               tanggal_berakhir:
 *                 type: string
 *                 format: date-time
 *                 example: "2025-12-31T23:59:59Z"
 *               is_aktif:
 *                 type: boolean
 *                 example: true
 *     responses:
 *       201:
 *         description: Voucher berhasil dibuat
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseSukses'
 *       403:
 *         description: Forbidden
 */
router.post('/', verifikasiToken, periksaRole('ADMIN', 'SUPER_ADMIN'), voucherController.buatVoucher);

/**
 * @swagger
 * /voucher/{id}:
 *   put:
 *     summary: Update voucher (Admin only)
 *     tags: [Voucher]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Voucher berhasil diupdate
 *       404:
 *         description: Voucher tidak ditemukan
 */
router.put('/:id', verifikasiToken, periksaRole('ADMIN', 'SUPER_ADMIN'), voucherController.updateVoucher);

/**
 * @swagger
 * /voucher/{id}:
 *   delete:
 *     summary: Hapus voucher (Admin only)
 *     tags: [Voucher]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Voucher berhasil dihapus
 *       404:
 *         description: Voucher tidak ditemukan
 */
router.delete('/:id', verifikasiToken, periksaRole('ADMIN', 'SUPER_ADMIN'), voucherController.hapusVoucher);

module.exports = router;
