import { LUAN_VAN } from '../hang-so.js';
import { loiDuLieu, loiTrangThai } from '../tien-ich/loi.js';

/** Tình trạng nộp và hạn lưu luận văn. trangThai bằng null nghĩa là chưa nộp. */
export class LuanVan {
  constructor({ maLuanVan, trangThai = null, ngayNop = null, daNhanBanIn = 0, ngayTiepNhan = null, hanLuu = null } = {}) {
    this.maLuanVan = maLuanVan;
    this.trangThai = trangThai;
    this.ngayNop = ngayNop;
    this.daNhanBanIn = daNhanBanIn;
    this.ngayTiepNhan = ngayTiepNhan;
    this.hanLuu = hanLuu;
  }

  nopDuoc() {
    return this.trangThai === null || this.trangThai === LUAN_VAN.TRA_LAI;
  }

  nop(thoiGian) {
    if (!this.nopDuoc()) throw loiTrangThai('Luận văn đang chờ tiếp nhận hoặc đã được tiếp nhận nên không nộp lại được.');
    this.trangThai = LUAN_VAN.CHO_TIEP_NHAN;
    this.ngayNop = thoiGian;
  }

  /** Phải nhận đủ cả tệp và 01 cuốn bản in thì mới tiếp nhận được (US-11). */
  tiepNhan({ daNhanTep, daNhanBanIn }, ngayTiepNhan, hanLuu) {
    this.#phaiChoTiepNhan();
    if (!daNhanTep || !daNhanBanIn) {
      throw loiTrangThai('Chưa đủ hồ sơ. Bạn cần đánh dấu đã nhận cả tệp luận văn và 01 cuốn bản in.');
    }
    this.trangThai = LUAN_VAN.DA_TIEP_NHAN;
    this.daNhanBanIn = 1;
    this.ngayTiepNhan = ngayTiepNhan;
    this.hanLuu = hanLuu;
  }

  traLai(lyDo) {
    this.#phaiChoTiepNhan();
    if (!lyDo) throw loiDuLieu('Bạn cần nhập lý do khi trả lại luận văn.', { lyDo: 'Bắt buộc khi trả lại.' });
    this.trangThai = LUAN_VAN.TRA_LAI;
  }

  #phaiChoTiepNhan() {
    if (this.trangThai !== LUAN_VAN.CHO_TIEP_NHAN) {
      throw loiTrangThai('Luận văn không ở trạng thái chờ tiếp nhận. Hãy tải lại trang để xem trạng thái mới.');
    }
  }
}
