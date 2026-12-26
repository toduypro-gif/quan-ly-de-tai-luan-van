import { DAO_DUC, KET_QUA_HOI_DONG } from '../hang-so.js';
import { loiDuLieu, loiTrangThai } from '../tien-ich/loi.js';

const TRANG_THAI_THEO_KET_QUA = {
  [KET_QUA_HOI_DONG.CHAP_THUAN]: DAO_DUC.DA_CHAP_THUAN,
  [KET_QUA_HOI_DONG.CAN_SUA]: DAO_DUC.CAN_BO_SUNG,
  [KET_QUA_HOI_DONG.TU_CHOI]: DAO_DUC.TU_CHOI,
};

/** Hồ sơ và quyết định của Hội đồng Đạo đức. trangThai bằng null nghĩa là chưa nộp. */
export class HoSoDaoDuc {
  constructor({ maHoSoDd, trangThai = null, ngayNop = null, ketQua = null, lyDo = null, ngayQuyetDinh = null } = {}) {
    this.maHoSoDd = maHoSoDd;
    this.trangThai = trangThai;
    this.ngayNop = ngayNop;
    this.ketQua = ketQua;
    this.lyDo = lyDo;
    this.ngayQuyetDinh = ngayQuyetDinh;
  }

  nopDuoc() {
    return this.trangThai === null || this.trangThai === DAO_DUC.CAN_BO_SUNG;
  }

  /** Nộp lần đầu hoặc nộp lại. Kết quả cũ được xóa vì hồ sơ phải kiểm tra lại từ đầu. */
  nop(thoiGian) {
    if (!this.nopDuoc()) throw loiTrangThai('Hồ sơ đạo đức đang được xử lý hoặc đã có quyết định nên không nộp lại được.');
    this.trangThai = DAO_DUC.CHO_THU_KY;
    this.ngayNop = thoiGian;
    this.ketQua = null;
    this.lyDo = null;
    this.ngayQuyetDinh = null;
  }

  xacNhanDayDu() {
    this.#phaiChoThuKy();
    this.trangThai = DAO_DUC.CHO_QUYET_DINH;
    this.lyDo = null;
  }

  yeuCauBoSung(lyDo) {
    this.#phaiChoThuKy();
    if (!lyDo) throw loiDuLieu('Bạn cần nhập nội dung cần bổ sung.', { lyDo: 'Bắt buộc khi yêu cầu bổ sung.' });
    this.trangThai = DAO_DUC.CAN_BO_SUNG;
    this.lyDo = lyDo;
  }

  ghiQuyetDinh(ketQua, lyDo, ngayQuyetDinh) {
    if (this.trangThai !== DAO_DUC.CHO_QUYET_DINH) {
      throw loiTrangThai('Hồ sơ không ở trạng thái chờ quyết định. Hãy tải lại trang để xem trạng thái mới.');
    }
    if (ketQua !== KET_QUA_HOI_DONG.CHAP_THUAN && !lyDo) {
      throw loiDuLieu('Bạn cần nhập lý do hoặc nội dung cần sửa khi không chấp thuận.', { lyDo: 'Bắt buộc khi không chấp thuận.' });
    }
    this.trangThai = TRANG_THAI_THEO_KET_QUA[ketQua];
    this.ketQua = ketQua;
    this.lyDo = lyDo;
    this.ngayQuyetDinh = ngayQuyetDinh;
  }

  #phaiChoThuKy() {
    if (this.trangThai !== DAO_DUC.CHO_THU_KY) {
      throw loiTrangThai('Hồ sơ không còn chờ thư ký kiểm tra. Hãy tải lại trang để xem trạng thái mới.');
    }
  }
}
