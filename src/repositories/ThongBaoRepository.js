import { nhomKetNoi } from '../co-so-du-lieu.js';
import { ThongBao } from '../entities/ThongBao.js';
import { tuDong } from '../tien-ich/chuyen-doi.js';

export class ThongBaoRepository {
  async them(thongBao, ketNoi) {
    await ketNoi.query(
      'INSERT INTO thong_bao (ma_nguoi_dung, noi_dung, thoi_gian, da_doc) VALUES (?, ?, ?, 0)',
      [thongBao.maNguoiDung, thongBao.noiDung, thongBao.thoiGian],
    );
  }

  /** 50 thông báo gần nhất. */
  async danhSachTheoNguoiDung(maNguoiDung) {
    const [cacDong] = await nhomKetNoi.query(
      'SELECT * FROM thong_bao WHERE ma_nguoi_dung = ? ORDER BY ma_thong_bao DESC LIMIT 50',
      [maNguoiDung],
    );
    return cacDong.map((dong) => new ThongBao(tuDong(dong)));
  }

  async demChuaDoc(maNguoiDung) {
    const [[dong]] = await nhomKetNoi.query(
      'SELECT COUNT(*) AS so FROM thong_bao WHERE ma_nguoi_dung = ? AND da_doc = 0',
      [maNguoiDung],
    );
    return dong.so;
  }

  async timTheoMa(maThongBao) {
    const [[dong]] = await nhomKetNoi.query('SELECT * FROM thong_bao WHERE ma_thong_bao = ?', [maThongBao]);
    return dong ? new ThongBao(tuDong(dong)) : null;
  }

  async danhDauDaDoc(maThongBao) {
    await nhomKetNoi.query('UPDATE thong_bao SET da_doc = 1 WHERE ma_thong_bao = ?', [maThongBao]);
  }
}
