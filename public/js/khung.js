// Khung chung sau khi đăng nhập: thanh trên cùng, menu trái theo vai trò và bảng thông báo.
import { api } from './api.js';
import { html } from './html.js';
import { ngayGio } from './nhan.js';

const TRONG_CHO = 'Hiện không có hồ sơ nào chờ bạn xử lý.';
const DA_QUA = 'Chưa có đề tài nào.';

// Mỗi mục: [đường dẫn, tên trên menu, chế độ của TrangDanhSach]
const MENU = {
  HOC_VIEN: [
    ['de-tai', 'Đề tài của tôi', { trong: 'Bạn chưa có đề tài nào. Bấm Lập giấy đề nghị để bắt đầu.' }],
    ['lap-giay', 'Lập giấy đề nghị'],
    ['ho-so-dao-duc', 'Hồ sơ đạo đức', { loc: 'moBuoc3', trong: 'Chưa có đề tài nào mở bước 3. Giấy đề nghị phải được Phòng QLĐT tiếp nhận trước.' }],
    ['luan-van', 'Nộp luận văn', { loc: 'moBuoc6', trong: 'Chưa có đề tài nào mở bước 6. Đề tài phải được Hội đồng Đạo đức chấp thuận trước.' }],
  ],
  GVHD: [['cho-xu-ly', 'Chờ tôi xử lý', { loc: 'choXuLy', trong: TRONG_CHO }], ['de-tai', 'Đề tài hướng dẫn', { trong: DA_QUA }]],
  TRUONG_DON_VI: [['cho-xu-ly', 'Chờ tôi xử lý', { loc: 'choXuLy', trong: TRONG_CHO }], ['de-tai', 'Đề tài tại đơn vị', { trong: DA_QUA }]],
  BAN_GIAM_DOC: [['cho-xu-ly', 'Chờ tôi xử lý', { loc: 'choXuLy', trong: TRONG_CHO }], ['de-tai', 'Đề tài đã đến Ban Giám đốc', { trong: DA_QUA }]],
  PHONG_QLDT: [
    ['cho-xu-ly', 'Giấy chờ tiếp nhận', { loc: 'giayChoTiepNhan', trong: 'Không có giấy đề nghị nào chờ tiếp nhận.' }],
    ['luan-van-cho-nhan', 'Luận văn chờ nhận', { loc: 'luanVanChoNhan', trong: 'Không có luận văn nào chờ nhận.' }],
    ['de-tai', 'Tất cả đề tài', { trong: DA_QUA }],
    ['luu-tru', 'Tra cứu lưu trữ'],
  ],
  THU_KY_HOI_DONG: [
    ['cho-xu-ly', 'Hồ sơ chờ kiểm tra', { loc: 'choXuLy', trong: TRONG_CHO }],
    ['de-tai', 'Hồ sơ đã xử lý', { loc: 'daXuLy', trong: 'Chưa có hồ sơ nào đã xử lý.' }],
  ],
  HOI_DONG_DAO_DUC: [
    ['cho-xu-ly', 'Hồ sơ chờ quyết định', { loc: 'choXuLy', trong: TRONG_CHO }],
    ['de-tai', 'Hồ sơ đã xử lý', { loc: 'daXuLy', trong: 'Chưa có hồ sơ nào đã xử lý.' }],
  ],
};

export const trangDau = (nguoiDung) => MENU[nguoiDung.vaiTro][0][0];

/** Chế độ danh sách ứng với một mục menu, undefined nếu vai trò này không có mục đó. */
export function cheDoDanhSach(nguoiDung, duongDan) {
  const muc = MENU[nguoiDung.vaiTro].find(([ma]) => ma === duongDan);
  return muc?.[2] && { tieuDe: muc[1], ...muc[2] };
}

export const coMuc = (nguoiDung, duongDan) => MENU[nguoiDung.vaiTro].some(([ma]) => ma === duongDan);

export class Khung {
  constructor({ nguoiDung, khiDangXuat }) {
    this.nguoiDung = nguoiDung;
    this.khiDangXuat = khiDangXuat;
  }

  ve(goc) {
    this.goc = goc;
    goc.innerHTML = html`
      <header class="thanh-tren"><div class="d-flex flex-wrap align-items-center gap-2 px-3 py-2">
        <a class="ten-he-thong me-auto" href="#/${trangDau(this.nguoiDung)}">Quản lý đề tài luận văn</a>
        <span>${this.nguoiDung.hoTen} (${this.nguoiDung.tenVaiTro})</span>
        <div class="o-chuong">
          <button type="button" class="nut-chu" id="nut-bao" aria-expanded="false" aria-controls="bang-bao">Thông báo (<span id="so-bao">0</span>)</button>
          <div class="bang-bao" id="bang-bao" hidden></div>
        </div>
        <button type="button" class="nut-chu" id="dang-xuat">Đăng xuất</button>
      </div></header>
      <div class="khung">
        <nav class="menu-trai" aria-label="Chức năng">${MENU[this.nguoiDung.vaiTro].map(([ma, ten]) => html`<a href="#/${ma}" data-muc="${ma}">${ten}</a>`)}</nav>
        <main class="noi-dung" id="noi-dung" tabindex="-1"></main>
      </div>`;
    goc.querySelector('#dang-xuat').addEventListener('click', this.khiDangXuat);
    goc.querySelector('#nut-bao').addEventListener('click', () => this.#moBang(this.#bang().hidden));
    this.#bang().addEventListener('click', (e) => this.#bamTrongBang(e));
  }

  get noiDung() {
    return this.goc.querySelector('#noi-dung');
  }

  chonMuc(duongDan) {
    this.goc.querySelectorAll('[data-muc]').forEach((a) => {
      const chon = a.dataset.muc === duongDan;
      a.classList.toggle('dang-chon', chon);
      if (chon) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    this.#moBang(false);
  }

  async taiThongBao() {
    const { soChuaDoc, thongBao } = await api.get('/thong-bao');
    this.thongBao = thongBao;
    this.goc.querySelector('#so-bao').textContent = soChuaDoc;
    this.#bang().innerHTML = html`
      <div class="d-flex justify-content-between align-items-center px-3 py-2">
        <strong>Thông báo</strong>
        ${soChuaDoc > 0 && html`<button type="button" class="btn btn-sm btn-link p-0" data-doc-het>Đánh dấu tất cả đã đọc</button>`}
      </div>
      ${thongBao.length === 0 ? html`<p class="px-3 pb-2 mb-0">Chưa có thông báo nào.</p>` : html`
        <ul class="list-unstyled mb-0">${thongBao.map((tb) => html`<li class="${!tb.daDoc && 'chua-doc'}">${tb.noiDung}
          <div class="d-flex justify-content-between small text-secondary mt-1"><span>${ngayGio(tb.thoiGian)}</span>
          ${!tb.daDoc && html`<button type="button" class="btn btn-sm btn-link p-0" data-doc="${tb.maThongBao}">Đã đọc</button>`}</div></li>`)}</ul>`}`;
  }

  #bang() {
    return this.goc.querySelector('#bang-bao');
  }

  #moBang(mo) {
    this.#bang().hidden = !mo;
    this.goc.querySelector('#nut-bao').setAttribute('aria-expanded', String(mo));
  }

  async #bamTrongBang(e) {
    const cacMa = e.target.dataset.doc ? [e.target.dataset.doc]
      : 'docHet' in e.target.dataset ? this.thongBao.filter((tb) => !tb.daDoc).map((tb) => tb.maThongBao) : [];
    if (cacMa.length === 0) return;
    e.target.disabled = true;
    await Promise.all(cacMa.map((ma) => api.post(`/thong-bao/${ma}/da-doc`)));
    await this.taiThongBao();
  }
}
