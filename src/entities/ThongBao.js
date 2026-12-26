const DO_DAI_TOI_DA = 500;

export class ThongBao {
  constructor({ maThongBao, maNguoiDung, noiDung, thoiGian, daDoc = 0 }) {
    this.maThongBao = maThongBao;
    this.maNguoiDung = maNguoiDung;
    // Cột noi_dung là VARCHAR(500), nội dung dài hơn thì cắt bớt để không làm hỏng cả giao dịch.
    this.noiDung = noiDung.length > DO_DAI_TOI_DA ? `${noiDung.slice(0, DO_DAI_TOI_DA - 1)}…` : noiDung;
    this.thoiGian = thoiGian;
    this.daDoc = daDoc;
  }
}
