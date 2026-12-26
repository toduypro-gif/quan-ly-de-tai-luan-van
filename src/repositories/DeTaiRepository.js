import { nhomKetNoi } from '../co-so-du-lieu.js';
import { DeTai } from '../entities/DeTai.js';
import { DonVi } from '../entities/DonVi.js';
import { GiayBienNhan } from '../entities/GiayBienNhan.js';
import { GiayDeNghi } from '../entities/GiayDeNghi.js';
import { HoSoDaoDuc } from '../entities/HoSoDaoDuc.js';
import { LuanVan } from '../entities/LuanVan.js';
import { DAO_DUC, GIAY, LUAN_VAN, SO_DONG_MOT_TRANG, VAI_TRO } from '../hang-so.js';
import { tuDong } from '../tien-ich/chuyen-doi.js';
import { LichSuXuLyRepository } from './LichSuXuLyRepository.js';

// Ghép một đề tài với học viên, GVHD, đơn vị và ba loại hồ sơ.
// gn, hs, lv, bn là tiền tố để phân biệt các cột trùng tên như trang_thai, ngay_nop.
const CHON_DE_TAI = `
  SELECT dt.*,
         nhv.ho_ten AS ten_hoc_vien, hv.khoa_hoc, hv.co_so_dao_tao,
         ngv.ho_ten AS ten_gvhd, dv.ten_don_vi,
         gn.ma_giay, gn.trang_thai AS gn_trang_thai, gn.lan_gui, gn.ngay_gui, gn.ngay_tiep_nhan AS gn_ngay_tiep_nhan,
         hs.ma_ho_so_dd, hs.trang_thai AS hs_trang_thai, hs.ngay_nop AS hs_ngay_nop, hs.ket_qua, hs.ly_do, hs.ngay_quyet_dinh,
         lv.ma_luan_van, lv.trang_thai AS lv_trang_thai, lv.ngay_nop AS lv_ngay_nop, lv.da_nhan_ban_in,
         lv.ngay_tiep_nhan AS lv_ngay_tiep_nhan, lv.han_luu,
         bn.ma_bien_nhan, bn.so_bien_nhan, bn.ngay_lap, bn.nguoi_tiep_nhan,
         ntn.ho_ten AS ten_nguoi_tiep_nhan, cbtn.chuc_vu AS chuc_vu_nguoi_tiep_nhan
  FROM de_tai dt
  JOIN giay_de_nghi gn ON gn.ma_de_tai = dt.ma_de_tai
  JOIN hoc_vien hv ON hv.ma_nguoi_dung = dt.ma_hoc_vien
  JOIN nguoi_dung nhv ON nhv.ma_nguoi_dung = dt.ma_hoc_vien
  LEFT JOIN nguoi_dung ngv ON ngv.ma_nguoi_dung = dt.ma_gvhd
  LEFT JOIN don_vi dv ON dv.ma_don_vi = dt.ma_don_vi
  LEFT JOIN ho_so_dao_duc hs ON hs.ma_de_tai = dt.ma_de_tai
  LEFT JOIN luan_van lv ON lv.ma_de_tai = dt.ma_de_tai
  LEFT JOIN giay_bien_nhan bn ON bn.ma_luan_van = lv.ma_luan_van
  LEFT JOIN nguoi_dung ntn ON ntn.ma_nguoi_dung = bn.nguoi_tiep_nhan
  LEFT JOIN can_bo cbtn ON cbtn.ma_nguoi_dung = bn.nguoi_tiep_nhan`;

function thanhDeTai(dong) {
  if (!dong) return null;
  const d = tuDong(dong);
  return new DeTai({
    ...d,
    hocVien: { maNguoiDung: d.maHocVien, hoTen: d.tenHocVien, khoaHoc: d.khoaHoc, coSoDaoTao: d.coSoDaoTao },
    gvhd: d.maGvhd ? { maNguoiDung: d.maGvhd, hoTen: d.tenGvhd } : null,
    donVi: d.maDonVi ? new DonVi(d) : null,
    giayDeNghi: new GiayDeNghi({
      maGiay: d.maGiay, trangThai: d.gnTrangThai, lanGui: d.lanGui, ngayGui: d.ngayGui, ngayTiepNhan: d.gnNgayTiepNhan,
    }),
    hoSoDaoDuc: d.maHoSoDd ? new HoSoDaoDuc({ ...d, trangThai: d.hsTrangThai, ngayNop: d.hsNgayNop }) : null,
    luanVan: d.maLuanVan ? new LuanVan({
      ...d, trangThai: d.lvTrangThai, ngayNop: d.lvNgayNop, ngayTiepNhan: d.lvNgayTiepNhan,
    }) : null,
    giayBienNhan: d.maBienNhan ? new GiayBienNhan({
      ...d,
      nguoiTiepNhan: { maNguoiDung: d.nguoiTiepNhan, hoTen: d.tenNguoiTiepNhan, chucVu: d.chucVuNguoiTiepNhan },
    }) : null,
  });
}

/**
 * Phạm vi xem của từng vai trò (TT-04), viết thành một điều kiện SQL.
 * Danh sách đề tài và việc kiểm tra quyền mở chi tiết dùng chung hàm này
 * nên không thể có đề tài mở được mà không thấy trong danh sách, hoặc ngược lại.
 */
function phamViXem(nguoiDung) {
  const ma = nguoiDung.maNguoiDung;
  // Người từng xử lý thì vẫn xem lại được, kể cả khi hồ sơ đã bị trả về.
  const tungXuLy = `EXISTS (SELECT 1 FROM lich_su_xu_ly ls
                            WHERE ls.ma_de_tai = dt.ma_de_tai AND ls.ma_nguoi_dung = ?)`;
  switch (nguoiDung.vaiTro) {
    case VAI_TRO.HOC_VIEN:
      return ['dt.ma_hoc_vien = ?', [ma]];
    case VAI_TRO.GVHD: // chỉ đề tài mình hướng dẫn, không thấy bản nháp chưa gửi
      return ['dt.ma_gvhd = ? AND gn.lan_gui > 0', [ma]];
    case VAI_TRO.TRUONG_DON_VI: // chỉ đề tài làm tại đơn vị mình và đã qua GVHD
      return [`dt.ma_don_vi = ? AND (gn.trang_thai IN (?) OR ${tungXuLy})`,
        [nguoiDung.maDonVi, [GIAY.CHO_DON_VI, GIAY.CHO_BAN_GIAM_DOC, GIAY.CHO_TIEP_NHAN, GIAY.DA_TIEP_NHAN], ma]];
    case VAI_TRO.BAN_GIAM_DOC: // chỉ nhận giấy đã qua hai cấp trước (Bảng 1.2)
      return [`(gn.trang_thai IN (?) OR ${tungXuLy})`,
        [[GIAY.CHO_BAN_GIAM_DOC, GIAY.CHO_TIEP_NHAN, GIAY.DA_TIEP_NHAN], ma]];
    case VAI_TRO.PHONG_QLDT:
      return ['gn.trang_thai IN (?)', [[GIAY.CHO_TIEP_NHAN, GIAY.DA_TIEP_NHAN]]];
    case VAI_TRO.THU_KY_HOI_DONG: // chỉ đề tài đã nộp hồ sơ đạo đức
      return ['hs.ma_ho_so_dd IS NOT NULL', []];
    case VAI_TRO.HOI_DONG_DAO_DUC: // chỉ hồ sơ thư ký đã chuyển sang
      return [`(hs.trang_thai IN (?) OR (hs.ma_ho_so_dd IS NOT NULL AND ${tungXuLy}))`,
        [[DAO_DUC.CHO_QUYET_DINH, DAO_DUC.DA_CHAP_THUAN, DAO_DUC.TU_CHOI], ma]];
    default:
      return ['FALSE', []];
  }
}

/** Điều kiện "đang chờ tôi xử lý" của từng vai trò. */
function dangChoXuLy(nguoiDung) {
  switch (nguoiDung.vaiTro) {
    case VAI_TRO.HOC_VIEN: // những việc đang quay về học viên
      return ['(gn.trang_thai IN (?) OR hs.trang_thai = ? OR lv.trang_thai = ?)',
        [[GIAY.NHAP, GIAY.TRA_LAI], DAO_DUC.CAN_BO_SUNG, LUAN_VAN.TRA_LAI]];
    case VAI_TRO.GVHD:
      return ['gn.trang_thai = ?', [GIAY.CHO_GVHD]];
    case VAI_TRO.TRUONG_DON_VI:
      return ['gn.trang_thai = ?', [GIAY.CHO_DON_VI]];
    case VAI_TRO.BAN_GIAM_DOC:
      return ['gn.trang_thai = ?', [GIAY.CHO_BAN_GIAM_DOC]];
    case VAI_TRO.PHONG_QLDT:
      return ['(gn.trang_thai = ? OR lv.trang_thai = ?)', [GIAY.CHO_TIEP_NHAN, LUAN_VAN.CHO_TIEP_NHAN]];
    case VAI_TRO.THU_KY_HOI_DONG:
      return ['hs.trang_thai = ?', [DAO_DUC.CHO_THU_KY]];
    case VAI_TRO.HOI_DONG_DAO_DUC:
      return ['hs.trang_thai = ?', [DAO_DUC.CHO_QUYET_DINH]];
    default:
      return ['FALSE', []];
  }
}

/** Các cách lọc danh sách, mỗi mục trên menu trái dùng một cách. */
const BO_LOC = {
  choXuLy: dangChoXuLy,
  daXuLy: (nguoiDung) => {
    const [dieuKien, thamSo] = dangChoXuLy(nguoiDung);
    return [`NOT (${dieuKien})`, thamSo];
  },
  moBuoc3: () => ['gn.trang_thai = ?', [GIAY.DA_TIEP_NHAN]],
  moBuoc6: () => ['hs.trang_thai = ?', [DAO_DUC.DA_CHAP_THUAN]],
  giayChoTiepNhan: () => ['gn.trang_thai = ?', [GIAY.CHO_TIEP_NHAN]],
  luanVanChoNhan: () => ['lv.trang_thai = ?', [LUAN_VAN.CHO_TIEP_NHAN]],
};

export class DeTaiRepository {
  constructor(lichSuXuLyRepository = new LichSuXuLyRepository()) {
    this.lichSuXuLyRepository = lichSuXuLyRepository;
  }

  async timTheoMa(maDeTai, ketNoi = nhomKetNoi) {
    const [[dong]] = await ketNoi.query(`${CHON_DE_TAI} WHERE dt.ma_de_tai = ?`, [maDeTai]);
    return thanhDeTai(dong);
  }

  /**
   * Đọc đề tài và khóa lại cho đến hết giao dịch. Nếu hai người cùng xử lý một hồ sơ
   * thì người đến sau phải chờ, rồi đọc được trạng thái mới và bị từ chối (Bảng 9.4).
   */
  async timVaKhoa(maDeTai, ketNoi) {
    await ketNoi.query('SELECT ma_de_tai FROM de_tai WHERE ma_de_tai = ? FOR UPDATE', [maDeTai]);
    return this.timTheoMa(maDeTai, ketNoi);
  }

  /**
   * Một trang trong danh sách đề tài thuộc phạm vi của người dùng, mới nhất đứng trước.
   * Danh sách chờ xử lý thì hồ sơ đến trước đứng trước.
   * @param {{loc?: string, trang?: number}} tuyChon  loc là một khóa của BO_LOC
   */
  async danhSachTheoNguoiDung(nguoiDung, { loc, trang = 1 } = {}) {
    const [phamVi, thamSo] = phamViXem(nguoiDung);
    const [dieuKienLoc, thamSoLoc] = Object.hasOwn(BO_LOC, loc ?? '') ? BO_LOC[loc](nguoiDung) : ['TRUE', []];
    const dieuKien = `${phamVi} AND ${dieuKienLoc}`;
    const cacThamSo = [...thamSo, ...thamSoLoc];

    const [[{ tong_so: tongSo }]] = await nhomKetNoi.query(
      `SELECT COUNT(*) AS tong_so FROM de_tai dt
       JOIN giay_de_nghi gn ON gn.ma_de_tai = dt.ma_de_tai
       LEFT JOIN ho_so_dao_duc hs ON hs.ma_de_tai = dt.ma_de_tai
       LEFT JOIN luan_van lv ON lv.ma_de_tai = dt.ma_de_tai
       WHERE ${dieuKien}`,
      cacThamSo,
    );
    const [cacDong] = await nhomKetNoi.query(
      `${CHON_DE_TAI} WHERE ${dieuKien} ORDER BY dt.ma_de_tai ${loc === 'choXuLy' ? 'ASC' : 'DESC'} LIMIT ? OFFSET ?`,
      [...cacThamSo, SO_DONG_MOT_TRANG, (trang - 1) * SO_DONG_MOT_TRANG],
    );
    return { tongSo, deTai: cacDong.map(thanhDeTai) };
  }

  /** Các hồ sơ đang chờ người dùng xử lý. */
  async danhSachChoXuLy(nguoiDung, trang) {
    return this.danhSachTheoNguoiDung(nguoiDung, { loc: 'choXuLy', trang });
  }

  async trongPhamViXem(maDeTai, nguoiDung, ketNoi = nhomKetNoi) {
    const [dieuKien, thamSo] = phamViXem(nguoiDung);
    const [cacDong] = await ketNoi.query(
      `SELECT 1 FROM de_tai dt
       JOIN giay_de_nghi gn ON gn.ma_de_tai = dt.ma_de_tai
       LEFT JOIN ho_so_dao_duc hs ON hs.ma_de_tai = dt.ma_de_tai
       WHERE dt.ma_de_tai = ? AND ${dieuKien}`,
      [maDeTai, ...thamSo],
    );
    return cacDong.length > 0;
  }

  /** Học viên có giấy nào khác đang được duyệt hoặc đã tiếp nhận không. */
  async coGiayDaKhoa(maHocVien, ketNoi) {
    const [cacDong] = await ketNoi.query(
      `SELECT 1 FROM de_tai dt JOIN giay_de_nghi gn ON gn.ma_de_tai = dt.ma_de_tai
       WHERE dt.ma_hoc_vien = ? AND gn.trang_thai NOT IN (?) LIMIT 1`,
      [maHocVien, [GIAY.NHAP, GIAY.TRA_LAI]],
    );
    return cacDong.length > 0;
  }

  /** Lưu nội dung đề tài và trạng thái giấy đề nghị, kèm một dòng lịch sử nếu có. */
  async luu(deTai, lichSu, ketNoi) {
    const noiDung = {
      ma_gvhd: deTai.gvhd?.maNguoiDung ?? null,
      ma_don_vi: deTai.donVi?.maDonVi ?? null,
      ma_ho_so: deTai.maHoSo,
      ten_de_tai: deTai.tenDeTai,
      muc_tieu: deTai.mucTieu,
      phuong_phap: deTai.phuongPhap,
      doi_tuong: deTai.doiTuong,
      ngay_bat_dau: deTai.ngayBatDau,
      ngay_ket_thuc: deTai.ngayKetThuc,
      bv_chu_tri: deTai.bvChuTri,
      nhom_de_tai: deTai.nhomDeTai,
    };
    const giay = {
      trang_thai: deTai.giayDeNghi.trangThai,
      lan_gui: deTai.giayDeNghi.lanGui,
      ngay_gui: deTai.giayDeNghi.ngayGui,
      ngay_tiep_nhan: deTai.giayDeNghi.ngayTiepNhan,
    };

    if (deTai.maDeTai) {
      await ketNoi.query('UPDATE de_tai SET ? WHERE ma_de_tai = ?', [noiDung, deTai.maDeTai]);
      await ketNoi.query('UPDATE giay_de_nghi SET ? WHERE ma_de_tai = ?', [giay, deTai.maDeTai]);
    } else {
      const [ketQua] = await ketNoi.query('INSERT INTO de_tai SET ?', { ma_hoc_vien: deTai.hocVien.maNguoiDung, ...noiDung });
      deTai.maDeTai = ketQua.insertId;
      await ketNoi.query('INSERT INTO giay_de_nghi SET ?', { ma_de_tai: deTai.maDeTai, ...giay });
    }
    if (lichSu) await this.lichSuXuLyRepository.them({ ...lichSu, maDeTai: deTai.maDeTai }, ketNoi);
    return deTai;
  }

  /** Số thứ tự lớn nhất đã cấp trong năm, ví dụ HS-2026-014 cho ra 14. */
  async soHoSoLonNhat(nam, ketNoi) {
    const [[dong]] = await ketNoi.query(
      `SELECT MAX(CAST(SUBSTRING_INDEX(ma_ho_so, '-', -1) AS UNSIGNED)) AS lon_nhat
       FROM de_tai WHERE ma_ho_so LIKE ?`,
      [`HS-${nam}-%`],
    );
    return dong.lon_nhat ?? 0;
  }
}
