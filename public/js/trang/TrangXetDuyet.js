import { api } from '../api.js';
import { html } from '../html.js';
import { bangLichSu, noiDungGiay, nutChon, oLyDo, thucHien } from '../thanh-phan.js';

const CAC_CAP = [['CHO_GVHD', 'GVHD'], ['CHO_DON_VI', 'Khoa/Trung tâm'], ['CHO_BAN_GIAM_DOC', 'Ban Giám đốc'], ['CHO_TIEP_NHAN', 'Phòng QLĐT']];

/** Chấp thuận hoặc trả lại giấy đề nghị (UC-02, Hình 6.5). */
export class TrangXetDuyet {
  constructor({ id }) {
    this.id = id;
  }

  async taiDuLieu() {
    Object.assign(this, await api.get(`/de-tai/${this.id}`));
  }

  ve() {
    const dt = this.deTai;
    return html`
      <h1>Xét duyệt giấy đề nghị</h1>
      <ol class="thanh-buoc" aria-label="Các cấp xử lý">${CAC_CAP.map(([ma, ten]) => html`
        <li class="${dt.giayDeNghi.trangThai === ma && 'hien-tai'}">${ten}</li>`)}</ol>
      <section class="o-khung">${noiDungGiay(dt)}</section>
      ${this.hanhDong.includes('XET_DUYET') ? html`
        <form class="o-khung" novalidate>
          ${nutChon('ketQua', [['CHAP_THUAN', 'Chấp thuận'], ['TRA_LAI', 'Trả lại để chỉnh sửa']])}
          ${oLyDo('Ý kiến (bắt buộc khi trả lại)')}
          <button class="btn btn-primary">Gửi kết quả</button>
          <a class="btn btn-outline-secondary" href="#/de-tai/${dt.maDeTai}">Quay lại</a>
        </form>` : html`<div class="alert alert-info">Giấy này không chờ bạn xét duyệt.</div>`}
      <details class="o-khung"><summary>Xem lịch sử (${this.lichSu.length} lần xử lý)</summary><div class="mt-3">${bangLichSu(this.lichSu)}</div></details>`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('form');
    const veChiTiet = () => { window.location.hash = `#/de-tai/${this.id}`; };
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const xong = await thucHien(form, form.querySelector('button'), () => api.post(`/de-tai/${this.id}/xet-duyet`, {
        ketQua: form.elements.ketQua.value, lyDo: form.elements.lyDo.value,
      }), veChiTiet);
      if (xong) veChiTiet();
    });
  }
}
