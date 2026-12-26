import { api } from '../api.js';
import { html } from '../html.js';
import { ngay } from '../nhan.js';
import { chiaTrang, ganChiaTrang, thucHien } from '../thanh-phan.js';

/** Tra cứu hồ sơ lưu trữ (UC-10, Hình 6.21). */
export class TrangLuuTru {
  async taiDuLieu() {
    const [danhMuc, ketQua] = await Promise.all([api.get('/danh-muc'), api.get('/luu-tru')]);
    this.donVi = danhMuc.donVi;
    this.ketQua = ketQua;
  }

  ve() {
    return html`
      <h1>Tra cứu hồ sơ lưu trữ</h1>
      <form class="o-khung">
        <div class="row g-3">
          <div class="col-md-5"><label class="form-label" for="tuKhoa">Học viên hoặc tên đề tài</label>
            <input class="form-control" id="tuKhoa" name="tuKhoa"></div>
          <div class="col-md-4"><label class="form-label" for="maDonVi">Khoa/Phòng</label>
            <select class="form-select" id="maDonVi" name="maDonVi"><option value="">Tất cả</option>${this.donVi.map((d) => html`<option value="${d.maDonVi}">${d.tenDonVi}</option>`)}</select></div>
          <div class="col-md-3"><label class="form-label" for="nam">Năm tiếp nhận</label>
            <input class="form-control" id="nam" name="nam" inputmode="numeric" maxlength="4" placeholder="Tất cả"></div>
        </div>
        <div class="form-check my-3">
          <input class="form-check-input" type="checkbox" id="hetHan" name="hetHan">
          <label class="form-check-label" for="hetHan">Chỉ hiện hồ sơ đã hết hạn lưu</label>
        </div>
        <button class="btn btn-primary">Tìm kiếm</button>
      </form>
      <section class="o-khung" id="ket-qua">${this.#bang(this.ketQua)}</section>`;
  }

  #bang(ketQua) {
    const { hoSo } = ketQua;
    if (hoSo.length === 0) return html`<p class="mb-0">Không tìm thấy hồ sơ phù hợp.</p>`;
    return html`<div class="table-responsive"><table class="table align-middle">
      <thead><tr><th>Mã hồ sơ</th><th>Học viên</th><th>Tên đề tài</th><th>Ngày nhận</th><th>Hạn lưu</th><th><span class="visually-hidden">Mở</span></th></tr></thead>
      <tbody>${hoSo.map((hs) => html`<tr>
        <td class="text-nowrap">${hs.maHoSo}</td><td>${hs.tenHocVien}</td><td class="ten-de-tai">${hs.tenDeTai}</td><td class="text-nowrap">${ngay(hs.ngayTiepNhan)}</td>
        <td class="text-nowrap">${ngay(hs.hanLuu)}${hs.daHetHan && html` <span class="nhan nhan-loi">Hết hạn</span>`}</td>
        <td><a href="#/de-tai/${hs.maDeTai}">Xem</a></td></tr>`)}</tbody></table></div>${chiaTrang(ketQua)}`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('form');
    const oKetQua = goc.querySelector('#ket-qua');
    const tim = async (trang) => {
      const { tuKhoa, maDonVi, nam, hetHan } = form.elements;
      const boLoc = new URLSearchParams({ tuKhoa: tuKhoa.value, maDonVi: maDonVi.value, nam: nam.value, hetHan: hetHan.checked, trang });
      oKetQua.innerHTML = this.#bang(await api.get(`/luu-tru?${boLoc}`));
      ganChiaTrang(oKetQua, tim);
    };
    ganChiaTrang(oKetQua, tim);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      thucHien(form, form.querySelector('button'), () => tim(1));
    });
  }
}
