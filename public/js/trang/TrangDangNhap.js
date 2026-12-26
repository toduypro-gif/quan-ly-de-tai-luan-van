import { api } from '../api.js';
import { html } from '../html.js';

/** Trang đăng nhập (US-13). Nút chọn nhanh chỉ điền email, mật khẩu vẫn phải gõ. */
export class TrangDangNhap {
  constructor({ khiDangNhap }) {
    this.khiDangNhap = khiDangNhap;
  }

  async taiDuLieu() {
    this.taiKhoan = (await api.get('/tai-khoan-mau').catch(() => ({ taiKhoan: [] }))).taiKhoan;
  }

  ve() {
    return html`<main class="trang-dang-nhap"><div class="o-khung">
      <h1 class="h4 mb-1">Quản lý đề tài luận văn</h1>
      <p class="text-secondary">Bệnh viện Nhi Trung ương</p>
      <form id="dang-nhap" novalidate>
        <div class="alert alert-danger" id="loi" role="alert" hidden></div>
        <div class="mb-3">
          <label class="form-label" for="email">Email</label>
          <input class="form-control" id="email" name="email" type="email" autocomplete="username" required>
        </div>
        <div class="mb-3">
          <label class="form-label" for="matKhau">Mật khẩu</label>
          <input class="form-control" id="matKhau" name="matKhau" type="password" autocomplete="current-password" required>
        </div>
        <button class="btn btn-primary w-100">Đăng nhập</button>
      </form>
      ${this.taiKhoan.length > 0 && html`<div class="mt-4">
        <label class="form-label" for="chon-nhanh">Chọn nhanh tài khoản mẫu</label>
        <select class="form-select" id="chon-nhanh"><option value="">Chọn vai trò</option>
          ${this.taiKhoan.map((tk) => html`<option value="${tk.email}">${tk.tenVaiTro}: ${tk.hoTen}</option>`)}
        </select>
        <div class="form-text">Chỉ điền sẵn email. Mật khẩu là MAT_KHAU_MAU bạn đã đặt trong tệp .env.</div>
      </div>`}
    </div></main>`;
  }

  ganSuKien(goc) {
    const form = goc.querySelector('#dang-nhap');
    const oLoi = goc.querySelector('#loi');
    goc.querySelector('#chon-nhanh')?.addEventListener('change', (e) => {
      form.elements.email.value = e.target.value;
      form.elements.matKhau.focus();
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nut = form.querySelector('button');
      nut.disabled = true;
      oLoi.hidden = true;
      try {
        const { nguoiDung } = await api.post('/dang-nhap', { email: form.elements.email.value, matKhau: form.elements.matKhau.value });
        this.khiDangNhap(nguoiDung);
      } catch (loi) {
        oLoi.textContent = loi.message;
        oLoi.hidden = false;
        nut.disabled = false;
      }
    });
  }
}
