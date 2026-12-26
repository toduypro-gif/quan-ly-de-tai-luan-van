import { DUNG_LUONG_TOI_DA, LOAI_TEP } from '../hang-so.js';

/** Đề cương, minh chứng và luận văn dùng chung lớp này, phân biệt bằng loaiTep (mục 6.2.3). */
export class TepDinhKem {
  constructor({ maTep, maDeTai, loaiTep, tenTep, duongDan, dungLuong, ngayTai }) {
    this.maTep = maTep;
    this.maDeTai = maDeTai;
    this.loaiTep = loaiTep;
    this.tenTep = tenTep;
    this.duongDan = duongDan;
    this.dungLuong = dungLuong;
    this.ngayTai = ngayTai;
  }

  /**
   * Chỉ nhận PDF không quá 50 MB. Ngoài đuôi tệp còn kiểm tra các byte đầu,
   * vì đổi tên anh.jpg thành anh.pdf vẫn không phải là PDF.
   * @param {Buffer} byteDau  vài byte đầu của tệp
   * @returns {string|null} câu báo lỗi, null nếu hợp lệ
   */
  kiemTraDinhDang(byteDau) {
    if (!this.tenTep.toLowerCase().endsWith('.pdf') || byteDau.toString('latin1', 0, 5) !== '%PDF-') {
      return `"${this.tenTep}" không phải tệp PDF. Hệ thống chỉ nhận tệp PDF.`;
    }
    if (this.dungLuong > DUNG_LUONG_TOI_DA) return `"${this.tenTep}" lớn hơn 50 MB.`;
    return null;
  }

  /** Bản gửi ra giao diện. duongDan là vị trí trên máy chủ nên không gửi. */
  thongTinCongKhai() {
    const { maTep, loaiTep, tenTep, dungLuong, ngayTai } = this;
    return { maTep, loaiTep, tenLoai: LOAI_TEP[loaiTep].ten, tenTep, dungLuong, ngayTai };
  }
}
