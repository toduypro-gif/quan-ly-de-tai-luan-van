import { CAP_DUYET, GIAY } from '../hang-so.js';
import { loiDuLieu, loiTrangThai } from '../tien-ich/loi.js';

/** Trạng thái xét duyệt của giấy đề nghị. Mỗi hàm là một lần chuyển trạng thái trong Bảng 7.3. */
export class GiayDeNghi {
  constructor({ maGiay, trangThai = GIAY.NHAP, lanGui = 0, ngayGui = null, ngayTiepNhan = null } = {}) {
    this.maGiay = maGiay;
    this.trangThai = trangThai;
    this.lanGui = lanGui;
    this.ngayGui = ngayGui;
    this.ngayTiepNhan = ngayTiepNhan;
  }

  /** Học viên chỉ sửa được khi giấy là bản nháp hoặc bị trả lại (US-02). */
  suaDuoc() {
    return this.trangThai === GIAY.NHAP || this.trangThai === GIAY.TRA_LAI;
  }

  /** Vai trò đang được chờ duyệt, hoặc null nếu giấy không nằm ở cấp duyệt nào. */
  vaiTroDangCho() {
    return CAP_DUYET[this.trangThai]?.vaiTro ?? null;
  }

  /** Bản nháp hoặc giấy bị trả lại đều bắt đầu từ GVHD (GĐ-02). */
  gui(thoiGian) {
    if (!this.suaDuoc()) throw loiTrangThai('Giấy đang được xử lý hoặc đã tiếp nhận nên không gửi lại được.');
    this.trangThai = GIAY.CHO_GVHD;
    this.lanGui += 1;
    this.ngayGui = thoiGian;
  }

  chapThuan(canBo) {
    this.#kiemTraDungCap(canBo);
    this.trangThai = CAP_DUYET[this.trangThai].tiepTheo;
  }

  traLai(canBo, lyDo) {
    this.#kiemTraDungCap(canBo);
    if (!lyDo) throw loiDuLieu('Bạn cần nhập lý do khi trả lại giấy đề nghị.', { lyDo: 'Bắt buộc khi trả lại.' });
    this.trangThai = GIAY.TRA_LAI;
  }

  tiepNhan(thoiGian) {
    if (this.trangThai !== GIAY.CHO_TIEP_NHAN) {
      throw loiTrangThai('Chỉ tiếp nhận được giấy đã qua đủ ba cấp chấp thuận và đang chờ tiếp nhận.');
    }
    this.trangThai = GIAY.DA_TIEP_NHAN;
    this.ngayTiepNhan = thoiGian;
  }

  #kiemTraDungCap(canBo) {
    if (this.vaiTroDangCho() !== canBo.vaiTro) {
      throw loiTrangThai('Giấy này không còn chờ bạn xét duyệt. Hãy tải lại trang để xem trạng thái mới.');
    }
  }
}
