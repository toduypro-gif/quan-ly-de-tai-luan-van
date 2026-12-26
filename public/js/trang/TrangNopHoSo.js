import { api } from '../api.js';
import { html } from '../html.js';
import { bangTep, baoTin, hienLoi, tomTat, thucHien } from '../thanh-phan.js';

const TOI_DA = 50 * 1024 * 1024;

const CHE_DO = {
  'nop-ho-so': {
    tieuDe: 'Nộp hồ sơ đạo đức',
    duongDan: 'ho-so-dao-duc',
    cacO: [['deCuong', 'Đề cương đã bảo vệ'], ['minhChungDeCuong', 'Minh chứng bảo vệ đề cương']],
    chuaDuoc: 'Chưa nộp được hồ sơ đạo đức. Giấy đề nghị phải được Phòng QLĐT tiếp nhận và hồ sơ chưa nộp hoặc đang cần bổ sung.',
  },
  'nop-luan-van': {
    tieuDe: 'Nộp luận văn',
    duongDan: 'luan-van',
    cacO: [['luanVan', 'Luận văn sau chỉnh sửa'], ['minhChungLuanVan', 'Minh chứng bản sửa được chấp thuận']],
    chuaDuoc: 'Chưa nộp được luận văn. Đề tài phải được Hội đồng Đạo đức chấp thuận và luận văn chưa nộp hoặc bị trả lại.',
    ghiChu: 'Ngoài hai tệp này, học viên nộp trực tiếp 01 cuốn luận văn bản in cho Phòng QLĐT.',
  },
};

/** Tải lên hai tệp PDF của bước 3 (UC-04) hoặc bước 6 (UC-07). */
export class TrangNopHoSo {
  constructor({ id, viec }) {
    this.id = id;
    this.cheDo = CHE_DO[viec];
  }

  async taiDuLieu() {
    Object.assign(this, await api.get(`/${this.cheDo.duongDan}/${this.id}`));
  }

  ve() {
    const { tieuDe, cacO, chuaDuoc, ghiChu } = this.cheDo;
    const lyDo = this.hoSo?.trangThai === 'CAN_BO_SUNG' && this.hoSo.lyDo;
    return html`
      <h1>${tieuDe}</h1>
      ${tomTat(this.deTai)}
      ${lyDo && html`<div class="alert alert-warning giu-dong"><strong>Cần bổ sung:</strong> ${lyDo}</div>`}
      ${this.duocNop ? html`
        <form class="o-khung" novalidate>
          <p>Chỉ nhận tệp PDF, mỗi tệp không quá 50 MB. ${ghiChu}</p>
          ${cacO.map(([ten, nhan]) => html`<div class="mb-3">
            <label class="form-label bat-buoc" for="${ten}">${nhan}</label>
            <input class="form-control" type="file" id="${ten}" name="${ten}" accept="application/pdf,.pdf">
            <div class="invalid-feedback" data-loi="${ten}"></div></div>`)}
          <button class="btn btn-primary">${tieuDe}</button>
          <a class="btn btn-outline-secondary" href="#/de-tai/${this.id}">Quay lại</a>
          <span class="ms-2" id="dang-tai" role="status" hidden>Đang tải tệp lên…</span>
        </form>` : html`<div class="alert alert-info">${chuaDuoc}</div>`}
      ${this.tep.length > 0 && html`<section class="o-khung"><h2>Tệp đã nộp</h2>${bangTep(this.tep)}</section>`}`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      // Báo sớm để khỏi chờ tải lên một tệp quá lớn. Máy chủ vẫn kiểm tra lại.
      const quaLon = this.cheDo.cacO.filter(([ten]) => form.elements[ten].files[0]?.size > TOI_DA);
      if (quaLon.length > 0) {
        hienLoi(form, Object.fromEntries(quaLon.map(([ten]) => [ten, 'Tệp lớn hơn 50 MB.'])));
        baoTin('Bạn cần chọn lại tệp.', true);
        return;
      }
      const duLieu = new FormData();
      for (const [ten] of this.cheDo.cacO) {
        const tep = form.elements[ten].files[0];
        if (tep) duLieu.append(ten, tep);
      }
      const dangTai = goc.querySelector('#dang-tai');
      dangTai.hidden = false;
      const xong = await thucHien(form, form.querySelector('button'), () => api.taiLen(`/${this.cheDo.duongDan}/${this.id}/nop`, duLieu));
      dangTai.hidden = true;
      if (xong) window.location.hash = `#/de-tai/${this.id}`;
    });
  }
}
