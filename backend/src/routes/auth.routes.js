const express = require('express');
const router = express.Router();
const { register, login, getProfile, googleLogin } = require('../controllers/auth.controller');
const { verifikasiToken } = require('../middlewares/auth.middleware');

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Registrasi pengguna baru
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - nama
 *               - email
 *               - kata_sandi
 *             properties:
 *               nama:
 *                 type: string
 *                 example: Putra Cermat Tangguh
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@cermatputra.com
 *               kata_sandi:
 *                 type: string
 *                 format: password
 *                 example: passwordSuperAman123
 *               nomor_telepon:
 *                 type: string
 *                 example: "081234567890"
 *     responses:
 *       201:
 *         description: Registrasi berhasil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Registrasi berhasil
 *                 data:
 *                   $ref: '#/components/schemas/Pengguna'
 *       400:
 *         description: Validasi gagal atau email sudah terdaftar
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *             examples:
 *               emailTerdaftar:
 *                 summary: Email sudah terdaftar
 *                 value:
 *                   status: error
 *                   message: Email sudah terdaftar
 *               validasiGagal:
 *                 summary: Field wajib kosong
 *                 value:
 *                   status: error
 *                   message: Nama, email, dan kata sandi wajib diisi
 */
router.post('/register', register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login pengguna
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - kata_sandi
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: user@cermatputra.com
 *               kata_sandi:
 *                 type: string
 *                 format: password
 *                 example: passwordSuperAman123
 *     responses:
 *       200:
 *         description: Login berhasil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Login berhasil
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                       example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                     pengguna:
 *                       $ref: '#/components/schemas/Pengguna'
 *       400:
 *         description: Field wajib kosong
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *             example:
 *               status: error
 *               message: Email dan kata sandi wajib diisi
 *       401:
 *         description: Email atau kata sandi salah
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *             example:
 *               status: error
 *               message: Email atau kata sandi salah
 */
router.post('/login', login);

/**
 * @swagger
 * /auth/google:
 *   post:
 *     summary: Login dengan Google OAuth
 *     tags: [Auth]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - credential
 *             properties:
 *               credential:
 *                 type: string
 *                 description: Google ID Token dari Google Identity Services
 *                 example: eyJhbGciOiJSUzI1NiIsImtpZCI6IjdlMDljNDFjNTYzZjM4NDM3MjgxODA...
 *     responses:
 *       200:
 *         description: Login dengan Google berhasil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Berhasil login dengan Google
 *                 data:
 *                   type: object
 *                   properties:
 *                     token:
 *                       type: string
 *                       example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *                     pengguna:
 *                       $ref: '#/components/schemas/Pengguna'
 *       400:
 *         description: Google credential tidak ditemukan atau konfigurasi tidak valid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *             examples:
 *               credentialKosong:
 *                 summary: Credential tidak dikirim
 *                 value:
 *                   status: error
 *                   message: Google credential wajib diisi
 *               konfigurasiTidakAda:
 *                 summary: GOOGLE_CLIENT_ID tidak dikonfigurasi
 *                 value:
 *                   status: error
 *                   message: GOOGLE_CLIENT_ID tidak ditemukan di environment variables
 *       401:
 *         description: Google token tidak valid atau sudah kadaluarsa
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *             example:
 *               status: error
 *               message: Google token tidak valid atau sudah kadaluarsa
 */
router.post('/google', googleLogin);

/**
 * @swagger
 * /auth/profile:
 *   get:
 *     summary: Ambil profil pengguna yang sedang login
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Berhasil mendapatkan profil
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 message:
 *                   type: string
 *                   example: Berhasil mendapatkan profil
 *                 data:
 *                   $ref: '#/components/schemas/Pengguna'
 *       401:
 *         description: Token tidak ditemukan atau tidak valid
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *             example:
 *               status: error
 *               message: Token tidak valid
 *       400:
 *         description: Pengguna tidak ditemukan
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ResponseError'
 *             example:
 *               status: error
 *               message: Pengguna tidak ditemukan
 */
router.get('/profile', verifikasiToken, getProfile);

module.exports = router;
