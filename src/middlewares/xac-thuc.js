import { TEN_COOKIE } from '../controllers/XacThucController.js';

/** Mọi API trừ đăng nhập đều đi qua đây. Chưa đăng nhập thì trả mã 401 (phụ lục B). */
export function batBuocDangNhap(xacThucService) {
  return async (req, res, next) => {
    req.nguoiDung = await xacThucService.docPhien(req.cookies[TEN_COOKIE]);
    next();
  };
}
