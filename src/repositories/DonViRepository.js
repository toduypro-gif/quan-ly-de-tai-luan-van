import { nhomKetNoi } from '../co-so-du-lieu.js';
import { DonVi } from '../entities/DonVi.js';
import { VAI_TRO } from '../hang-so.js';
import { tuDong } from '../tien-ich/chuyen-doi.js';

export class DonViRepository {
  /** Các đơn vị có trưởng Khoa/giám đốc Trung tâm, vì giấy gửi đến đơn vị khác sẽ không có ai duyệt. */
  async danhSachCoNguoiDuyet(ketNoi = nhomKetNoi) {
    const [cacDong] = await ketNoi.query(
      `SELECT dv.ma_don_vi, dv.ten_don_vi FROM don_vi dv
       WHERE EXISTS (SELECT 1 FROM can_bo cb JOIN nguoi_dung nd ON nd.ma_nguoi_dung = cb.ma_nguoi_dung
                     WHERE cb.ma_don_vi = dv.ma_don_vi AND cb.vai_tro = ? AND nd.trang_thai = 1)
       ORDER BY dv.ten_don_vi`,
      [VAI_TRO.TRUONG_DON_VI],
    );
    return cacDong.map((dong) => new DonVi(tuDong(dong)));
  }
}
