import { nhomKetNoi } from '../co-so-du-lieu.js';
import { TepDinhKem } from '../entities/TepDinhKem.js';
import { tuDong } from '../tien-ich/chuyen-doi.js';

export class TepDinhKemRepository {
  async them(tep, ketNoi) {
    const [ketQua] = await ketNoi.query(
      `INSERT INTO tep_dinh_kem (ma_de_tai, loai_tep, ten_tep, duong_dan, dung_luong, ngay_tai)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [tep.maDeTai, tep.loaiTep, tep.tenTep, tep.duongDan, tep.dungLuong, tep.ngayTai],
    );
    tep.maTep = ketQua.insertId;
  }

  async timTheoMa(maTep) {
    const [[dong]] = await nhomKetNoi.query('SELECT * FROM tep_dinh_kem WHERE ma_tep = ?', [maTep]);
    return dong ? new TepDinhKem(tuDong(dong)) : null;
  }

  /** Tệp mới nhất đứng trước. Các bản nộp cũ vẫn được giữ lại để đối chiếu. */
  async danhSachTheoDeTai(maDeTai, cacLoai) {
    const [cacDong] = await nhomKetNoi.query(
      'SELECT * FROM tep_dinh_kem WHERE ma_de_tai = ? AND loai_tep IN (?) ORDER BY ma_tep DESC',
      [maDeTai, cacLoai],
    );
    return cacDong.map((dong) => new TepDinhKem(tuDong(dong)));
  }
}
