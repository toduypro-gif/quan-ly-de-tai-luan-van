import { LoiNghiepVu } from '../tien-ich/loi.js';

/** Đổi lỗi thành JSON. Lỗi ngoài dự kiến chỉ ghi ở máy chủ, không gửi chi tiết ra ngoài. */
export function xuLyLoi(loi, req, res, next) {
  if (res.headersSent) {
    res.destroy();
    return;
  }
  if (loi instanceof LoiNghiepVu) {
    res.status(loi.maHttp).json({ loi: loi.message, truongLoi: loi.truongLoi });
    return;
  }
  // Lỗi do yêu cầu sai dạng, ví dụ JSON hỏng hoặc quá dài.
  if (loi.expose && loi.status >= 400 && loi.status < 500) {
    res.status(loi.status).json({ loi: 'Yêu cầu gửi lên không hợp lệ.' });
    return;
  }
  console.error(`[${req.method} ${req.path}]`, loi);
  res.status(500).json({ loi: 'Hệ thống gặp lỗi. Bạn thử lại sau ít phút.' });
}
