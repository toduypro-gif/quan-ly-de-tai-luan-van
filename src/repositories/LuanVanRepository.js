import { nhomKetNoi } from '../co-so-du-lieu.js';
import { SO_DONG_MOT_TRANG } from '../hang-so.js';
import { tuDong } from '../tien-ich/chuyen-doi.js';
import { DeTaiRepository } from './DeTaiRepository.js';
import { LichSuXuLyRepository } from './LichSuXuLyRepository.js';

/** Người dùng có thể gõ % hoặc _ trong ô tìm kiếm, phải coi đó là chữ bình thường. */
const thoatLike = (chuoi) => chuoi.replace(/[\\%_]/g, '\\$&');

export class LuanVanRepository {
  constructor(deTaiRepository = new DeTaiRepository(), lichSuXuLyRepository = new LichSuXuLyRepository()) {
    this.deTaiRepository = deTaiRepository;
    this.lichSuXuLyRepository = lichSuXuLyRepository;
  }

  async timTheoDeTai(maDeTai, ketNoi) {
    return (await this.deTaiRepository.timTheoMa(maDeTai, ketNoi))?.luanVan ?? null;
  }

  /** Lưu luận văn, giấy biên nhận (nếu có) và lịch sử. Service gọi hàm này trong một giao dịch. */
  async luu(maDeTai, luanVan, giayBienNhan, lichSu, ketNoi) {
    const dong = {
      trang_thai: luanVan.trangThai,
      ngay_nop: luanVan.ngayNop,
      da_nhan_ban_in: luanVan.daNhanBanIn,
      ngay_tiep_nhan: luanVan.ngayTiepNhan,
      han_luu: luanVan.hanLuu,
    };
    if (luanVan.maLuanVan) {
      await ketNoi.query('UPDATE luan_van SET ? WHERE ma_luan_van = ?', [dong, luanVan.maLuanVan]);
    } else {
      const [ketQua] = await ketNoi.query('INSERT INTO luan_van SET ?', { ma_de_tai: maDeTai, ...dong });
      luanVan.maLuanVan = ketQua.insertId;
    }
    if (giayBienNhan) {
      await ketNoi.query('INSERT INTO giay_bien_nhan SET ?', {
        ma_luan_van: luanVan.maLuanVan,
        nguoi_tiep_nhan: giayBienNhan.nguoiTiepNhan.maNguoiDung,
        so_bien_nhan: giayBienNhan.soBienNhan,
        ngay_lap: giayBienNhan.ngayLap,
      });
    }
    await this.lichSuXuLyRepository.them(lichSu, ketNoi);
  }

  /** Số lớn nhất đã dùng trong các số biên nhận, ví dụ 119/GBN-TTHL cho ra 119. */
  async soBienNhanLonNhat(ketNoi) {
    const [[dong]] = await ketNoi.query(
      "SELECT MAX(CAST(SUBSTRING_INDEX(so_bien_nhan, '/', 1) AS UNSIGNED)) AS lon_nhat FROM giay_bien_nhan",
    );
    return dong.lon_nhat ?? 0;
  }

  /**
   * Tìm trong các hồ sơ đã tiếp nhận luận văn (UC-10). Điều kiện nào trống thì bỏ qua.
   * @param {{tuKhoa?: string, maDonVi?: number, nam?: number, hetHan?: boolean, trang: number}} boLoc
   * @param {string} homNay  hồ sơ có hạn lưu trước ngày này là hồ sơ hết hạn
   */
  async timHoSoLuuTru({ tuKhoa, maDonVi, nam, hetHan, trang }, homNay) {
    const dieuKien = ["lv.trang_thai = 'DA_TIEP_NHAN'"];
    const thamSo = [];
    if (tuKhoa) {
      dieuKien.push('(nd.ho_ten LIKE ? OR dt.ten_de_tai LIKE ?)');
      thamSo.push(`%${thoatLike(tuKhoa)}%`, `%${thoatLike(tuKhoa)}%`);
    }
    if (maDonVi) {
      dieuKien.push('dt.ma_don_vi = ?');
      thamSo.push(maDonVi);
    }
    if (nam) {
      dieuKien.push('YEAR(lv.ngay_tiep_nhan) = ?');
      thamSo.push(nam);
    }
    if (hetHan) {
      dieuKien.push('lv.han_luu < ?');
      thamSo.push(homNay);
    }
    const tu = `FROM luan_van lv
       JOIN de_tai dt ON dt.ma_de_tai = lv.ma_de_tai
       JOIN nguoi_dung nd ON nd.ma_nguoi_dung = dt.ma_hoc_vien
       LEFT JOIN don_vi dv ON dv.ma_don_vi = dt.ma_don_vi
       LEFT JOIN giay_bien_nhan bn ON bn.ma_luan_van = lv.ma_luan_van
       WHERE ${dieuKien.join(' AND ')}`;
    const [[{ tong_so: tongSo }]] = await nhomKetNoi.query(`SELECT COUNT(*) AS tong_so ${tu}`, thamSo);
    const [cacDong] = await nhomKetNoi.query(
      `SELECT dt.ma_de_tai, dt.ma_ho_so, nd.ho_ten AS ten_hoc_vien, dt.ten_de_tai, dv.ten_don_vi,
              lv.ngay_tiep_nhan, lv.han_luu, lv.han_luu < ? AS da_het_han, bn.so_bien_nhan
       ${tu}
       ORDER BY lv.ngay_tiep_nhan DESC, dt.ma_de_tai DESC LIMIT ? OFFSET ?`,
      [homNay, ...thamSo, SO_DONG_MOT_TRANG, (trang - 1) * SO_DONG_MOT_TRANG],
    );
    return { tongSo, hoSo: cacDong.map((dong) => ({ ...tuDong(dong), daHetHan: dong.da_het_han === 1 })) };
  }
}
