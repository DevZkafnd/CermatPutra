// Controller untuk manajemen dan validasi voucher
const voucherService = require('../services/voucher.service');
const { responseSuccess, responseError } = require('../utils/response.util');

const getVoucherAktif = async (req, res, next) => {
  try {
    const daftarVoucher = await voucherService.getVoucherAktif();
    return responseSuccess(res, daftarVoucher, 'Berhasil mengambil daftar voucher aktif', 200);
  } catch (error) {
    next(error);
  }
};

const getAllVoucherAdmin = async (req, res, next) => {
  try {
    const { halaman, batas } = req.query;
    const hasil = await voucherService.getAllVoucherAdmin({ halaman, batas });
    return responseSuccess(res, hasil, 'Berhasil mengambil semua voucher', 200);
  } catch (error) {
    next(error);
  }
};

const buatVoucher = async (req, res, next) => {
  try {
    const voucher = await voucherService.buatVoucher(req.body);
    return responseSuccess(res, voucher, 'Berhasil membuat voucher', 201);
  } catch (error) {
    return responseError(res, error.message, 400);
  }
};

const updateVoucher = async (req, res, next) => {
  try {
    const { id } = req.params;
    const voucher = await voucherService.updateVoucher(id, req.body);
    return responseSuccess(res, voucher, 'Berhasil mengupdate voucher', 200);
  } catch (error) {
    if (error.message === 'Voucher tidak ditemukan') return responseError(res, error.message, 404);
    return responseError(res, error.message, 400);
  }
};

const hapusVoucher = async (req, res, next) => {
  try {
    const { id } = req.params;
    await voucherService.hapusVoucher(id);
    return responseSuccess(res, null, 'Berhasil menghapus voucher', 200);
  } catch (error) {
    if (error.message === 'Voucher tidak ditemukan') return responseError(res, error.message, 404);
    next(error);
  }
};

const validateVoucher = async (req, res, next) => {
  try {
    const { kode } = req.body;
    const penggunaId = req.pengguna.id;

    if (!kode) return responseError(res, 'Kode voucher wajib diisi', 400);

    const hasil = await voucherService.validasiVoucher(kode, penggunaId);
    return responseSuccess(res, hasil, 'Voucher berhasil diaplikasikan', 200);
  } catch (error) {
    return responseError(res, error.message, 400);
  }
};

module.exports = {
  getVoucherAktif,
  getAllVoucherAdmin,
  buatVoucher,
  updateVoucher,
  hapusVoucher,
  validateVoucher,
};
