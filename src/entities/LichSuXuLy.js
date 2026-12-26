/** Một lần xử lý hồ sơ. Chỉ được thêm, không sửa và không xóa. */
export class LichSuXuLy {
  constructor({ maDeTai, maNguoiDung, hanhDong, trangThaiTruoc = null, trangThaiSau, yKien = null, thoiGian }) {
    this.maDeTai = maDeTai;
    this.maNguoiDung = maNguoiDung;
    this.hanhDong = hanhDong;
    this.trangThaiTruoc = trangThaiTruoc;
    this.trangThaiSau = trangThaiSau;
    this.yKien = yKien;
    this.thoiGian = thoiGian;
  }
}
