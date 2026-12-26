import { api } from '../api.js';
import { html } from '../html.js';
import { thucHien } from '../thanh-phan.js';

const CAC_O_CHU = ['khoaHoc', 'coSoDaoTao', 'tenDeTai', 'mucTieu', 'phuongPhap', 'ngayBatDau', 'ngayKetThuc', 'doiTuong', 'maDonVi', 'maGvhd', 'nhomDeTai'];

const o = (ten, nhan, giaTri, { loai = 'text', dai = 500 } = {}) => html`
  <label class="form-label bat-buoc" for="${ten}">${nhan}</label>
  <input class="form-control" id="${ten}" name="${ten}" type="${loai}" maxlength="${dai}" value="${giaTri}">
  <div class="invalid-feedback" data-loi="${ten}"></div>`;

const oDai = (ten, nhan, giaTri, goiY) => html`
  <label class="form-label bat-buoc" for="${ten}">${nhan}</label>
  <textarea class="form-control" id="${ten}" name="${ten}" rows="3" maxlength="10000">${giaTri}</textarea>
  <div class="invalid-feedback" data-loi="${ten}"></div>
  ${goiY && html`<div class="form-text">${goiY}</div>`}`;

const oChon = (ten, nhan, cacMuc, dangChon, batBuoc = true) => html`
  <label class="form-label ${batBuoc && 'bat-buoc'}" for="${ten}">${nhan}</label>
  <select class="form-select" id="${ten}" name="${ten}"><option value="">Chọn</option>
    ${cacMuc.map(([ma, chu]) => html`<option value="${ma}" ${String(ma) === String(dangChon ?? '') && 'selected'}>${chu}</option>`)}
  </select>
  <div class="invalid-feedback" data-loi="${ten}"></div>`;

/** Lập, lưu nháp, sửa và gửi giấy đề nghị theo BM1 (UC-01, Hình 6.3). */
export class TrangLapGiay {
  constructor({ id = null, nguoiDung }) {
    this.maDeTai = id;
    this.nguoiDung = nguoiDung;
  }

  async taiDuLieu() {
    this.danhMuc = await api.get('/danh-muc');
    if (this.maDeTai) {
      const { deTai, hanhDong } = await api.get(`/de-tai/${this.maDeTai}`);
      this.deTai = deTai;
      this.suaDuoc = hanhDong.includes('SUA_GIAY');
    } else {
      const { nguoiDung } = await api.get('/toi');
      this.deTai = { hocVien: nguoiDung, bvChuTri: false };
      this.suaDuoc = true;
    }
  }

  ve() {
    const dt = this.deTai;
    if (!this.suaDuoc) {
      return html`<h1>Giấy đề nghị thực hiện nghiên cứu</h1>
        <div class="alert alert-warning">Giấy đang được xử lý hoặc đã tiếp nhận nên không sửa được nội dung.</div>
        <a class="btn btn-outline-secondary" href="#/de-tai/${this.maDeTai}">Xem chi tiết đề tài</a>`;
    }
    const { donVi, gvhd, nhomDeTai } = this.danhMuc;
    return html`
      <h1>Giấy đề nghị thực hiện nghiên cứu</h1>
      <form class="o-khung" id="bm1" novalidate>
        <p>Tên học viên: <strong>${dt.hocVien.hoTen}</strong></p>
        <div class="row g-3">
          <div class="col-md-6">${o('khoaHoc', 'Học viên khóa', dt.hocVien.khoaHoc, { dai: 50 })}</div>
          <div class="col-md-6">${o('coSoDaoTao', 'Trường/Viện nghiên cứu', dt.hocVien.coSoDaoTao, { dai: 150 })}</div>
          <div class="col-12">${o('tenDeTai', 'Tên đề tài dự kiến', dt.tenDeTai)}</div>
          <div class="col-12">${oDai('mucTieu', 'Mục tiêu dự kiến', dt.mucTieu, 'Mỗi mục tiêu viết trên một dòng.')}</div>
          <div class="col-12">${oDai('phuongPhap', 'Phương pháp nghiên cứu', dt.phuongPhap)}</div>
          <div class="col-md-6">${o('ngayBatDau', 'Từ ngày', dt.ngayBatDau, { loai: 'date' })}</div>
          <div class="col-md-6">${o('ngayKetThuc', 'Đến ngày', dt.ngayKetThuc, { loai: 'date' })}</div>
          <div class="col-12">${oDai('doiTuong', 'Đối tượng nghiên cứu', dt.doiTuong)}</div>
          <div class="col-md-6">${oChon('maDonVi', 'Khoa/Phòng thực hiện', donVi.map((d) => [d.maDonVi, d.tenDonVi]), dt.donVi?.maDonVi)}</div>
          <div class="col-md-6">${oChon('maGvhd', 'Giáo viên hướng dẫn', gvhd.map((g) => [g.maNguoiDung, `${g.hoTen} (${g.tenDonVi ?? 'ngoài bệnh viện'})`]), dt.gvhd?.maNguoiDung)}</div>
          <div class="col-12">
            <div class="form-check">
              <input class="form-check-input" type="checkbox" id="bvChuTri" name="bvChuTri" ${dt.bvChuTri && 'checked'}>
              <label class="form-check-label" for="bvChuTri">Đề tài do bệnh viện chủ trì hoặc phối hợp thực hiện</label>
            </div>
          </div>
          <div class="col-12" id="o-nhom" ${dt.bvChuTri && 'hidden'}>${oChon('nhomDeTai', 'Nhóm đề tài', nhomDeTai.map((n) => [n.ma, n.ten]), dt.nhomDeTai, false)}</div>
        </div>
        <div class="d-flex flex-wrap gap-2 mt-4">
          <button type="submit" class="btn btn-primary">Gửi giấy đề nghị</button>
          <button type="button" class="btn btn-outline-secondary" id="luu-nhap">Lưu nháp</button>
        </div>
      </form>`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('#bm1');
    if (!form) return;
    form.elements.bvChuTri.addEventListener('change', (e) => { goc.querySelector('#o-nhom').hidden = e.target.checked; });

    goc.querySelector('#luu-nhap').addEventListener('click', (e) => thucHien(form, e.target, () => this.#luu(form)));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const xong = await thucHien(form, e.submitter ?? form.querySelector('[type=submit]'), async () => {
        await this.#luu(form);
        return api.post(`/de-tai/${this.maDeTai}/gui`);
      });
      if (xong) window.location.hash = `#/de-tai/${this.maDeTai}`;
    });
  }

  async #luu(form) {
    const duLieu = Object.fromEntries(CAC_O_CHU.map((ten) => [ten, form.elements[ten].value]));
    duLieu.bvChuTri = form.elements.bvChuTri.checked;
    if (this.maDeTai) return api.put(`/de-tai/${this.maDeTai}`, duLieu);
    const ketQua = await api.post('/de-tai', duLieu);
    // Nhớ mã vừa tạo để lần lưu sau là sửa bản nháp này, không tạo thêm bản mới.
    this.maDeTai = ketQua.deTai.maDeTai;
    window.history.replaceState(null, '', `#/de-tai/${this.maDeTai}/sua`);
    return ketQua;
  }
}
