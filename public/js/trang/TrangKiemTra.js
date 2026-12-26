import { api } from '../api.js';
import { html } from '../html.js';
import { bangTep, dongGiayDeNghi, nutChon, oLyDo, thucHien, tomTat } from '../thanh-phan.js';

/** Thư ký kiểm tra thành phần hồ sơ đạo đức (UC-05). */
export class TrangKiemTra {
  constructor({ id }) {
    this.id = id;
  }

  async taiDuLieu() {
    Object.assign(this, await api.get(`/ho-so-dao-duc/${this.id}`));
  }

  ve() {
    return html`
      <h1>Kiểm tra hồ sơ đạo đức</h1>
      ${tomTat(this.deTai)}
      <section class="o-khung">${bangTep(this.tep, [dongGiayDeNghi(this.deTai)])}</section>
      ${this.hoSo.trangThai === 'CHO_THU_KY' ? html`
        <form class="o-khung" novalidate>
          ${nutChon('ketQua', [['DAY_DU', 'Hồ sơ đầy đủ, chuyển Hội đồng'], ['CAN_BO_SUNG', 'Yêu cầu bổ sung']])}
          ${oLyDo('Nội dung cần bổ sung (bắt buộc khi yêu cầu bổ sung)')}
          <button class="btn btn-primary">Lưu kết quả</button>
          <a class="btn btn-outline-secondary" href="#/de-tai/${this.id}">Quay lại</a>
        </form>` : html`<div class="alert alert-info">Hồ sơ này không chờ thư ký kiểm tra.</div>`}`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('form');
    const veChiTiet = () => { window.location.hash = `#/de-tai/${this.id}`; };
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const xong = await thucHien(form, form.querySelector('button'), () => api.post(`/ho-so-dao-duc/${this.id}/kiem-tra`, {
        ketQua: form.elements.ketQua.value, lyDo: form.elements.lyDo.value,
      }), veChiTiet);
      if (xong) veChiTiet();
    });
  }
}
