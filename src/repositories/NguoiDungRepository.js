import { nhomKetNoi } from '../co-so-du-lieu.js';
import { CanBo, HocVien } from '../entities/NguoiDung.js';
import { VAI_TRO } from '../hang-so.js';
import { tuDong } from '../tien-ich/chuyen-doi.js';

const CHON_NGUOI_DUNG = `
  SELECT nd.ma_nguoi_dung, nd.ho_ten, nd.email, nd.mat_khau_bam, nd.trang_thai,
         hv.ma_nguoi_dung AS la_hoc_vien, hv.khoa_hoc, hv.co_so_dao_tao,
         cb.vai_tro, cb.chuc_vu, cb.ma_don_vi
  FROM nguoi_dung nd
  LEFT JOIN hoc_vien hv ON hv.ma_nguoi_dung = nd.ma_nguoi_dung
  LEFT JOIN can_bo cb ON cb.ma_nguoi_dung = nd.ma_nguoi_dung`;

function thanhNguoiDung(dong) {
  if (!dong) return null;
  const duLieu = tuDong(dong);
  if (duLieu.laHocVien) return new HocVien(duLieu);
  return duLieu.vaiTro ? new CanBo(duLieu) : null;
}

export class NguoiDungRepository {
  async timTheoEmail(email) {
    const [[dong]] = await nhomKetNoi.query(`${CHON_NGUOI_DUNG} WHERE nd.email = ?`, [email]);
    return thanhNguoiDung(dong);
  }

  async timTheoMa(maNguoiDung) {
    const [[dong]] = await nhomKetNoi.query(`${CHON_NGUOI_DUNG} WHERE nd.ma_nguoi_dung = ?`, [maNguoiDung]);
    return thanhNguoiDung(dong);
  }

  /** Mã của các cán bộ đang dùng theo vai trò. Có maDonVi thì chỉ lấy cán bộ thuộc đơn vị đó. */
  async maCanBoTheoVaiTro(vaiTro, maDonVi, ketNoi = nhomKetNoi) {
    const [cacDong] = await ketNoi.query(
      `SELECT cb.ma_nguoi_dung FROM can_bo cb
       JOIN nguoi_dung nd ON nd.ma_nguoi_dung = cb.ma_nguoi_dung
       WHERE cb.vai_tro = ? AND nd.trang_thai = 1 AND (? IS NULL OR cb.ma_don_vi = ?)`,
      [vaiTro, maDonVi ?? null, maDonVi ?? null],
    );
    return cacDong.map((dong) => dong.ma_nguoi_dung);
  }

  async danhSachGvhd(ketNoi = nhomKetNoi) {
    const [cacDong] = await ketNoi.query(
      `SELECT nd.ma_nguoi_dung, nd.ho_ten, dv.ten_don_vi FROM can_bo cb
       JOIN nguoi_dung nd ON nd.ma_nguoi_dung = cb.ma_nguoi_dung
       LEFT JOIN don_vi dv ON dv.ma_don_vi = cb.ma_don_vi
       WHERE cb.vai_tro = ? AND nd.trang_thai = 1 ORDER BY nd.ho_ten`,
      [VAI_TRO.GVHD],
    );
    return cacDong.map(tuDong);
  }

  /** Các tài khoản có đuôi @demo.vn, chỉ dùng cho nút chọn nhanh ở trang đăng nhập khi chạy thử. */
  async danhSachTaiKhoanMau() {
    const [cacDong] = await nhomKetNoi.query(
      `SELECT nd.ho_ten, nd.email, COALESCE(cb.vai_tro, 'HOC_VIEN') AS vai_tro FROM nguoi_dung nd
       LEFT JOIN can_bo cb ON cb.ma_nguoi_dung = nd.ma_nguoi_dung
       WHERE nd.trang_thai = 1 AND nd.email LIKE '%@demo.vn' ORDER BY nd.ma_nguoi_dung`,
    );
    return cacDong.map(tuDong);
  }

  async luuThongTinHocVien({ maNguoiDung, khoaHoc, coSoDaoTao }, ketNoi) {
    await ketNoi.query(
      'UPDATE hoc_vien SET khoa_hoc = ?, co_so_dao_tao = ? WHERE ma_nguoi_dung = ?',
      [khoaHoc, coSoDaoTao, maNguoiDung],
    );
  }
}
