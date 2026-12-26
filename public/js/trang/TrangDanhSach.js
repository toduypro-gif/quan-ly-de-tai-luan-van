import { api } from '../api.js';
import { html } from '../html.js';
import { chiaTrang, ganChiaTrang, nhanTrangThai } from '../thanh-phan.js';

/** Danh sách đề tài theo vai trò (Hình 7.4). Mỗi mục trên menu trái là một cách lọc của trang này. */
export class TrangDanhSach {
  /** @param {{tieuDe: string, loc?: string, trong: string}} cheDo  loc là cách lọc do máy chủ thực hiện */
  constructor({ nguoiDung, cheDo }) {
    this.nguoiDung = nguoiDung;
    this.cheDo = cheDo;
    this.trang = 1;
  }

  async taiDuLieu() {
    const thamSo = new URLSearchParams({ loc: this.cheDo.loc ?? '', trang: this.trang });
    Object.assign(this, await api.get(`/de-tai?${thamSo}`));
  }

  ve() {
    const laHocVien = this.nguoiDung.vaiTro === 'HOC_VIEN';
    return html`
      <div class="d-flex justify-content-between align-items-start gap-2">
        <h1>${this.cheDo.tieuDe}</h1>
        ${laHocVien && html`<a class="btn btn-primary" href="#/lap-giay">Lập giấy đề nghị</a>`}
      </div>
      <div class="o-khung">${this.deTai.length === 0 ? html`<p class="mb-0">${this.cheDo.trong}</p>` : html`
        <div class="table-responsive"><table class="table align-middle">
          <thead><tr><th>Đề tài</th><th>Bước 1</th><th>Bước 3</th><th>Bước 6</th></tr></thead>
          <tbody>${this.deTai.map((dt) => html`<tr>
            <td class="ten-de-tai"><a href="#/de-tai/${dt.maDeTai}">${dt.tenDeTai}</a>
              <div class="text-secondary small">${[dt.maHoSo, !laHocVien && dt.tenHocVien, dt.tenDonVi].filter(Boolean).join(' | ')}</div>
              ${dt.hanhDong.length > 0 && html`<div class="small fw-semibold">Đang chờ bạn xử lý</div>`}</td>
            <td>${nhanTrangThai(dt.trangThai.giayDeNghi)}</td>
            <td>${dt.trangThai.moBuoc3 ? nhanTrangThai(dt.trangThai.hoSoDaoDuc) : html`<span class="nhan nhan-xam">Chưa mở</span>`}</td>
            <td>${dt.trangThai.moBuoc6 ? nhanTrangThai(dt.trangThai.luanVan) : html`<span class="nhan nhan-xam">Chưa mở</span>`}</td>
          </tr>`)}</tbody>
        </table></div>${chiaTrang(this)}`}</div>`;
  }

  ganSuKien(goc) {
    ganChiaTrang(goc, async (trang) => {
      this.trang = trang;
      await this.taiDuLieu();
      goc.innerHTML = this.ve();
      this.ganSuKien(goc);
    });
  }
}
