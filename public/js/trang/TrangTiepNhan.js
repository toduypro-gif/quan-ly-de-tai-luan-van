import { api } from '../api.js';
import { html } from '../html.js';
import { ngay } from '../nhan.js';
import { bangLichSu, bangTep, noiDungGiay, oLyDo, thucHien, tomTat } from '../thanh-phan.js';

/** Phòng QLĐT tiếp nhận giấy đề nghị (UC-03) hoặc luận văn (UC-08, Hình 6.19). */
export class TrangTiepNhan {
  constructor({ id, viec }) {
    this.id = id;
    this.laGiay = viec === 'tiep-nhan-giay';
  }

  async taiDuLieu() {
    Object.assign(this, await api.get(this.laGiay ? `/de-tai/${this.id}` : `/luan-van/${this.id}`));
  }

  ve() {
    return this.laGiay ? this.#veGiay() : this.#veLuanVan();
  }

  #veGiay() {
    return html`
      <h1>Tiếp nhận giấy đề nghị</h1>
      <section class="o-khung">${noiDungGiay(this.deTai)}</section>
      <section class="o-khung"><h2>Kết quả của ba cấp</h2>${bangLichSu(this.lichSu)}</section>
      ${this.hanhDong.includes('TIEP_NHAN_GIAY') ? html`
        <div class="o-khung">
          <p>Đối chiếu nội dung trên với bản gốc đủ chữ ký. Sau khi tiếp nhận, đề tài được cấp mã hồ sơ và nội dung giấy bị khóa.</p>
          <button class="btn btn-primary" id="tiep-nhan">Đã nhận bản gốc, tiếp nhận</button>
          <a class="btn btn-outline-secondary" href="#/de-tai/${this.id}">Quay lại</a>
        </div>` : html`<div class="alert alert-info">Giấy này không ở trạng thái chờ tiếp nhận.</div>`}`;
  }

  #veLuanVan() {
    const { hoSoDaoDuc } = this.deTai;
    return html`
      <h1>Tiếp nhận luận văn</h1>
      ${tomTat(this.deTai, hoSoDaoDuc.ngayQuyetDinh && `Hội đồng Đạo đức: đã chấp thuận ngày ${ngay(hoSoDaoDuc.ngayQuyetDinh)}`)}
      <section class="o-khung">${bangTep(this.tep)}</section>
      ${this.luanVan.trangThai === 'CHO_TIEP_NHAN' ? html`
        <form class="o-khung" novalidate>
          <div class="form-check mb-2">
            <input class="form-check-input" type="checkbox" id="daNhanTep" name="daNhanTep">
            <label class="form-check-label" for="daNhanTep">Tệp luận văn mở được và đúng đề tài</label>
          </div>
          <div class="form-check mb-3">
            <input class="form-check-input" type="checkbox" id="daNhanBanIn" name="daNhanBanIn">
            <label class="form-check-label" for="daNhanBanIn">Đã nhận 01 cuốn luận văn bản in</label>
          </div>
          ${oLyDo('Lý do trả lại (nếu có)')}
          <button type="button" class="btn btn-primary" id="tiep-nhan">Tiếp nhận và lập giấy biên nhận</button>
          <button type="button" class="btn btn-outline-secondary" id="tra-lai">Trả lại</button>
        </form>` : html`<div class="alert alert-info">Luận văn này không ở trạng thái chờ tiếp nhận.</div>`}`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('form');
    const bam = (nut, duongDan, duLieu) => nut?.addEventListener('click', async () => {
      if (await thucHien(goc, nut, () => api.post(duongDan, duLieu()))) window.location.hash = `#/de-tai/${this.id}`;
    });
    if (this.laGiay) {
      bam(goc.querySelector('#tiep-nhan'), `/de-tai/${this.id}/tiep-nhan`, () => ({}));
      return;
    }
    form?.addEventListener('submit', (e) => e.preventDefault());
    bam(goc.querySelector('#tiep-nhan'), `/luan-van/${this.id}/tiep-nhan`, () => ({
      daNhanTep: form.elements.daNhanTep.checked, daNhanBanIn: form.elements.daNhanBanIn.checked,
    }));
    bam(goc.querySelector('#tra-lai'), `/luan-van/${this.id}/tra-lai`, () => ({ lyDo: form.elements.lyDo.value }));
  }
}
