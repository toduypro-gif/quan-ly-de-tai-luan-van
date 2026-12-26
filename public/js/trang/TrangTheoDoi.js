import { api } from '../api.js';
import { html } from '../html.js';
import { ngay } from '../nhan.js';
import { bangLichSu, bangTep, noiDungGiay, thanhBaBuoc } from '../thanh-phan.js';

const NUT_HANH_DONG = {
  SUA_GIAY: ['sua', 'Sửa và gửi giấy đề nghị'],
  NOP_DAO_DUC: ['nop-ho-so', 'Nộp hồ sơ đạo đức'],
  NOP_LUAN_VAN: ['nop-luan-van', 'Nộp luận văn'],
  XET_DUYET: ['xet-duyet', 'Xét duyệt'],
  TIEP_NHAN_GIAY: ['tiep-nhan-giay', 'Tiếp nhận giấy đề nghị'],
  KIEM_TRA_DAO_DUC: ['kiem-tra', 'Kiểm tra hồ sơ'],
  QUYET_DINH_DAO_DUC: ['quyet-dinh', 'Ghi quyết định'],
  TIEP_NHAN_LUAN_VAN: ['tiep-nhan-luan-van', 'Tiếp nhận luận văn'],
};

/** Chi tiết đề tài: trạng thái ba bước, nội dung và lịch sử xử lý (UC-09, Hình 6.8). */
export class TrangTheoDoi {
  constructor({ id, nguoiDung }) {
    this.id = id;
    this.nguoiDung = nguoiDung;
  }

  async taiDuLieu() {
    Object.assign(this, await api.get(`/de-tai/${this.id}`));
  }

  ve() {
    const dt = this.deTai;
    const taiDuocBienNhan = dt.giayBienNhan && ['HOC_VIEN', 'PHONG_QLDT'].includes(this.nguoiDung.vaiTro);
    return html`
      <h1>Chi tiết đề tài</h1>
      <div class="o-khung">
        <div class="ten-de-tai fs-5 fw-semibold">${dt.tenHienThi}</div>
        <div>${dt.maHoSo && html`Mã hồ sơ: <strong>${dt.maHoSo}</strong> | `}GVHD: ${dt.gvhd?.hoTen ?? 'chưa chọn'} | Nơi thực hiện: ${dt.donVi?.tenDonVi ?? 'chưa chọn'}</div>
      </div>
      ${thanhBaBuoc(dt)}
      ${this.#canhBao()}
      <div class="d-flex flex-wrap gap-2 mb-3">
        ${this.hanhDong.map((ma) => html`<a class="btn btn-primary" href="#/de-tai/${dt.maDeTai}/${NUT_HANH_DONG[ma][0]}">${NUT_HANH_DONG[ma][1]}</a>`)}
        <a class="btn btn-outline-secondary" href="/api/de-tai/${dt.maDeTai}/giay-de-nghi" target="_blank" rel="noopener">Tải giấy đề nghị (PDF)</a>
        ${taiDuocBienNhan && html`<a class="btn btn-outline-secondary" href="/api/luan-van/${dt.maDeTai}/bien-nhan" target="_blank" rel="noopener">Tải giấy biên nhận (PDF)</a>`}
      </div>
      <section class="o-khung"><h2>Nội dung giấy đề nghị</h2>${noiDungGiay(dt)}
        ${dt.giayDeNghi.lanGui > 0 && html`<p class="text-secondary small mt-2 mb-0">Đã gửi ${dt.giayDeNghi.lanGui} lần, lần gần nhất ngày ${ngay(dt.giayDeNghi.ngayGui)}.</p>`}</section>
      ${this.tep.length > 0 && html`<section class="o-khung"><h2>Tài liệu đã nộp</h2>${bangTep(this.tep)}</section>`}
      ${dt.giayBienNhan && html`<section class="o-khung"><h2>Lưu trữ</h2>
        <p class="mb-0">Giấy biên nhận số ${dt.giayBienNhan.soBienNhan}, lập ngày ${ngay(dt.giayBienNhan.ngayLap)}. Hạn lưu hồ sơ: ${ngay(dt.luanVan.hanLuu)}.</p></section>`}
      <section class="o-khung"><h2>Lịch sử xử lý</h2>${bangLichSu(this.lichSu)}</section>`;
  }

  /** Hồ sơ vừa bị trả lại, cần bổ sung hoặc bị từ chối thì lý do hiện ngay trên đầu trang. */
  #canhBao() {
    const moiNhat = this.lichSu.find((ls) => ls.trangThaiTruoc !== null);
    const canChuY = ['TRA_LAI', 'CAN_BO_SUNG', 'TU_CHOI'].includes(moiNhat?.trangThaiSau);
    return canChuY && html`<div class="alert alert-warning giu-dong"><strong>${moiNhat.hanhDong}.</strong> ${moiNhat.yKien}</div>`;
  }

  ganSuKien() {}
}
