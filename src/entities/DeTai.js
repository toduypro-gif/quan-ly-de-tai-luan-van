import { DAO_DUC, GIAY, NHOM_DE_TAI } from '../hang-so.js';

/** Lớp trung tâm của mô hình: nội dung BM1 cùng ba loại hồ sơ hợp thành đề tài. */
export class DeTai {
  constructor(duLieu) {
    this.maDeTai = duLieu.maDeTai;
    this.maHoSo = duLieu.maHoSo ?? null;
    this.tenDeTai = duLieu.tenDeTai ?? null;
    this.mucTieu = duLieu.mucTieu ?? null;
    this.phuongPhap = duLieu.phuongPhap ?? null;
    this.doiTuong = duLieu.doiTuong ?? null;
    this.ngayBatDau = duLieu.ngayBatDau ?? null;
    this.ngayKetThuc = duLieu.ngayKetThuc ?? null;
    this.bvChuTri = duLieu.bvChuTri ? 1 : 0;
    this.nhomDeTai = duLieu.nhomDeTai ?? null;

    this.hocVien = duLieu.hocVien; // { maNguoiDung, hoTen, khoaHoc, coSoDaoTao }
    this.gvhd = duLieu.gvhd ?? null; // { maNguoiDung, hoTen }
    this.donVi = duLieu.donVi ?? null; // DonVi

    this.giayDeNghi = duLieu.giayDeNghi;
    this.hoSoDaoDuc = duLieu.hoSoDaoDuc ?? null; // null khi chưa nộp
    this.luanVan = duLieu.luanVan ?? null; // null khi chưa nộp
    this.giayBienNhan = duLieu.giayBienNhan ?? null;
  }

  /**
   * Kiểm tra trước khi gửi giấy: đủ mục bắt buộc và ngày kết thúc sau ngày bắt đầu.
   * @returns {Object<string,string>} lỗi theo từng ô, rỗng nếu hợp lệ
   */
  kiemTraHopLe() {
    const batBuoc = {
      khoaHoc: [this.hocVien.khoaHoc, 'Học viên khóa'],
      coSoDaoTao: [this.hocVien.coSoDaoTao, 'Trường/Viện nghiên cứu'],
      tenDeTai: [this.tenDeTai, 'Tên đề tài dự kiến'],
      mucTieu: [this.mucTieu, 'Mục tiêu dự kiến'],
      phuongPhap: [this.phuongPhap, 'Phương pháp nghiên cứu'],
      ngayBatDau: [this.ngayBatDau, 'Từ ngày'],
      ngayKetThuc: [this.ngayKetThuc, 'Đến ngày'],
      doiTuong: [this.doiTuong, 'Đối tượng nghiên cứu'],
      maDonVi: [this.donVi, 'Khoa/Phòng thực hiện'],
      maGvhd: [this.gvhd, 'Giáo viên hướng dẫn'],
    };
    const loi = {};
    for (const [truong, [giaTri, tenMuc]] of Object.entries(batBuoc)) {
      if (!giaTri) loi[truong] = `Chưa điền mục "${tenMuc}".`;
    }
    // Hai ngày ở dạng YYYY-MM-DD nên so sánh chuỗi cũng chính là so sánh ngày.
    if (this.ngayBatDau && this.ngayKetThuc && this.ngayKetThuc <= this.ngayBatDau) {
      loi.ngayKetThuc = 'Ngày kết thúc phải sau ngày bắt đầu.';
    }
    return loi;
  }

  /** Bước 3 chỉ mở khi giấy đề nghị đã được tiếp nhận (US-07). */
  duocNopHoSoDaoDuc() {
    return this.giayDeNghi.trangThai === GIAY.DA_TIEP_NHAN;
  }

  /** Bước 6 chỉ mở khi Hội đồng Đạo đức đã chấp thuận (US-10, MT-03). */
  duocNopLuanVan() {
    return this.hoSoDaoDuc?.trangThai === DAO_DUC.DA_CHAP_THUAN;
  }

  tenNhomDeTai() {
    return this.nhomDeTai ? NHOM_DE_TAI[this.nhomDeTai] : null;
  }

  /** Tên để hiển thị. Bản nháp chưa đặt tên vẫn có chữ thay thế nên dòng tiêu đề không bị trống. */
  tenHienThi() {
    return this.tenDeTai || '(Chưa đặt tên đề tài)';
  }
}
