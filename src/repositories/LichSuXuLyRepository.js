import { nhomKetNoi } from '../co-so-du-lieu.js';
import { tuDong } from '../tien-ich/chuyen-doi.js';

/** Lịch sử chỉ được thêm nên lớp này cố ý không có hàm sửa hay xóa. */
export class LichSuXuLyRepository {
  async them(lichSu, ketNoi) {
    await ketNoi.query(
      `INSERT INTO lich_su_xu_ly
         (ma_de_tai, ma_nguoi_dung, hanh_dong, trang_thai_truoc, trang_thai_sau, y_kien, thoi_gian)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [lichSu.maDeTai, lichSu.maNguoiDung, lichSu.hanhDong, lichSu.trangThaiTruoc,
        lichSu.trangThaiSau, lichSu.yKien, lichSu.thoiGian],
    );
  }

  /** Lần xử lý mới nhất đứng trên cùng. */
  async danhSachTheoDeTai(maDeTai) {
    const [cacDong] = await nhomKetNoi.query(
      `SELECT ls.ma_lich_su, ls.hanh_dong, ls.trang_thai_truoc, ls.trang_thai_sau, ls.y_kien, ls.thoi_gian,
              nd.ho_ten, COALESCE(cb.vai_tro, 'HOC_VIEN') AS vai_tro
       FROM lich_su_xu_ly ls
       JOIN nguoi_dung nd ON nd.ma_nguoi_dung = ls.ma_nguoi_dung
       LEFT JOIN can_bo cb ON cb.ma_nguoi_dung = ls.ma_nguoi_dung
       WHERE ls.ma_de_tai = ? ORDER BY ls.ma_lich_su DESC`,
      [maDeTai],
    );
    return cacDong.map(tuDong);
  }
}
