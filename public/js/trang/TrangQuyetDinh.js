import { api } from '../api.js';
import { html } from '../html.js';
import { bangTep, dongGiayDeNghi, nutChon, oLyDo, thucHien, tomTat } from '../thanh-phan.js';

/** Đại diện Hội đồng ghi quyết định sau khi đã họp (UC-06, Hình 6.14). */
export class TrangQuyetDinh {
  constructor({ id }) {
    this.id = id;
  }

  async taiDuLieu() {
    Object.assign(this, await api.get(`/ho-so-dao-duc/${this.id}`));
  }

  ve() {
    return html`
      <h1>Ghi quyết định của Hội đồng Đạo đức</h1>
      ${tomTat(this.deTai)}
      <section class="o-khung">${bangTep(this.tep, [dongGiayDeNghi(this.deTai)])}</section>
      ${this.hoSo.trangThai === 'CHO_QUYET_DINH' ? html`
        <form class="o-khung" novalidate>
          <div class="mb-3">
            <label class="form-label bat-buoc" for="ngayQuyetDinh">Ngày quyết định</label>
            <input class="form-control w-auto" type="date" id="ngayQuyetDinh" name="ngayQuyetDinh">
            <div class="invalid-feedback" data-loi="ngayQuyetDinh"></div>
          </div>
          <div class="form-label bat-buoc">Kết quả</div>
          ${nutChon('ketQua', [['CHAP_THUAN', 'Chấp thuận'], ['CAN_SUA', 'Cần sửa'], ['TU_CHOI', 'Từ chối']])}
          ${oLyDo('Lý do hoặc nội dung cần sửa (bắt buộc nếu không chấp thuận)')}
          <button class="btn btn-primary">Lưu quyết định</button>
          <a class="btn btn-outline-secondary" href="#/de-tai/${this.id}">Quay lại</a>
        </form>` : html`<div class="alert alert-info">Hồ sơ này không chờ quyết định của Hội đồng.</div>`}`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('form');
    const veChiTiet = () => { window.location.hash = `#/de-tai/${this.id}`; };
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const xong = await thucHien(form, form.querySelector('button'), () => api.post(`/ho-so-dao-duc/${this.id}/quyet-dinh`, {
        ketQua: form.elements.ketQua.value, lyDo: form.elements.lyDo.value, ngayQuyetDinh: form.elements.ngayQuyetDinh.value,
      }), veChiTiet);
      if (xong) veChiTiet();
    });
  }
}
