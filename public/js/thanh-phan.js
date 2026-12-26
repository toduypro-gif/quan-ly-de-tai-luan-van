// Các mảnh giao diện dùng lại ở nhiều trang.
import { html } from './html.js';
import { TEN_TRANG_THAI, TEN_VAI_TRO, dungLuong, kieuNhan, ngay, ngayGio } from './nhan.js';

export const nhanTrangThai = (ma) => html`<span class="nhan ${kieuNhan(ma)}">${TEN_TRANG_THAI[ma]}</span>`;

/** Bước nào chưa đủ điều kiện thì hiện "Chưa mở" như Hình 6.8. */
export function thanhBaBuoc({ trangThai }) {
  const cacBuoc = [
    ['Bước 1. Giấy đề nghị', trangThai.giayDeNghi, true],
    ['Bước 3. Đạo đức', trangThai.hoSoDaoDuc, trangThai.moBuoc3],
    ['Bước 6. Nộp luận văn', trangThai.luanVan, trangThai.moBuoc6],
  ];
  const hienTai = cacBuoc.findLastIndex(([, , mo]) => mo);
  return html`<ol class="thanh-buoc" aria-label="Tiến trình ba bước">${cacBuoc.map(([ten, ma, mo], i) => html`
    <li class="${i === hienTai ? 'hien-tai' : ''} ${mo ? '' : 'chua-mo'}">
      <div>${ten}</div>${mo ? nhanTrangThai(ma) : html`<span class="nhan nhan-xam">Chưa mở</span>`}
    </li>`)}</ol>`;
}

export function noiDungGiay(dt) {
  return html`
    <table class="table bang-thong-tin"><tbody>
      <tr><th scope="row">Học viên</th><td>${dt.hocVien.hoTen}${dt.hocVien.khoaHoc && `, khóa ${dt.hocVien.khoaHoc}`}${dt.hocVien.coSoDaoTao && `, ${dt.hocVien.coSoDaoTao}`}</td></tr>
      <tr><th scope="row">Tên đề tài</th><td>${dt.tenHienThi}</td></tr>
      <tr><th scope="row">Mục tiêu</th><td class="giu-dong">${dt.mucTieu}</td></tr>
      <tr><th scope="row">Phương pháp</th><td class="giu-dong">${dt.phuongPhap}</td></tr>
      <tr><th scope="row">Đối tượng</th><td class="giu-dong">${dt.doiTuong}</td></tr>
      <tr><th scope="row">Thời gian</th><td>${(dt.ngayBatDau || dt.ngayKetThuc) && `Từ ${ngay(dt.ngayBatDau) || '…'} đến ${ngay(dt.ngayKetThuc) || '…'}`}</td></tr>
      <tr><th scope="row">Nơi thực hiện</th><td>${dt.donVi?.tenDonVi}</td></tr>
      <tr><th scope="row">Giáo viên hướng dẫn</th><td>${dt.gvhd?.hoTen}</td></tr>
      <tr><th scope="row">Nhóm đề tài</th><td>${dt.bvChuTri ? 'Bệnh viện chủ trì hoặc phối hợp thực hiện' : dt.tenNhomDeTai ?? 'Chưa chọn nhóm'}</td></tr>
    </tbody></table>`;
}

export function tomTat(dt, dongThem) {
  return html`
    <div class="o-khung">
      <div class="ten-de-tai"><strong>${dt.tenHienThi}</strong></div>
      <div>Học viên: ${dt.hocVien.hoTen}${dt.maHoSo && html` | Mã hồ sơ: <strong>${dt.maHoSo}</strong>`}</div>
      ${dongThem && html`<div>${dongThem}</div>`}
    </div>`;
}

/** Mỗi loại tệp hiện bản nộp mới nhất, các bản nộp trước được thu gọn ở dưới. */
export function bangTep(tep, cacDongDau = []) {
  const moiNhat = [];
  const banCu = [];
  for (const t of tep) (moiNhat.some((m) => m.loaiTep === t.loaiTep) ? banCu : moiNhat).push(t);
  const dong = (t) => html`<tr>
    <td>${t.tenLoai}<div class="text-secondary small ten-de-tai">${t.tenTep}</div></td>
    <td class="text-nowrap">${ngayGio(t.ngayTai)}</td><td class="text-nowrap">${dungLuong(t.dungLuong)}</td>
    <td class="text-end"><a href="/api/tep/${t.maTep}" target="_blank" rel="noopener">Xem</a></td></tr>`;
  return html`
    <div class="table-responsive"><table class="table align-middle">
      <thead><tr><th>Tài liệu</th><th>Ngày nộp</th><th>Dung lượng</th><th><span class="visually-hidden">Mở tệp</span></th></tr></thead>
      <tbody>${cacDongDau}${moiNhat.sort((a, b) => a.maTep - b.maTep).map(dong)}</tbody>
    </table></div>
    ${banCu.length > 0 && html`<details class="mt-2"><summary>Các bản nộp trước (${banCu.length} tệp)</summary>
      <div class="table-responsive"><table class="table align-middle"><tbody>${banCu.map(dong)}</tbody></table></div></details>`}`;
}

export const dongGiayDeNghi = (dt) => html`<tr><td>Giấy đề nghị (BM1)</td><td class="text-nowrap">${ngayGio(dt.giayDeNghi.ngayGui)}</td><td></td>
  <td class="text-end"><a href="/api/de-tai/${dt.maDeTai}/giay-de-nghi" target="_blank" rel="noopener">Xem</a></td></tr>`;

export function bangLichSu(lichSu) {
  return html`<div class="table-responsive"><table class="table align-middle">
    <thead><tr><th>Thời gian</th><th>Người xử lý</th><th>Hành động</th><th>Trạng thái sau</th><th>Ý kiến</th></tr></thead>
    <tbody>${lichSu.map((ls) => html`<tr>
      <td class="text-nowrap">${ngayGio(ls.thoiGian)}</td>
      <td>${ls.hoTen}<div class="text-secondary small">${TEN_VAI_TRO[ls.vaiTro]}</div></td>
      <td>${ls.hanhDong}</td><td>${nhanTrangThai(ls.trangThaiSau)}</td><td class="giu-dong">${ls.yKien}</td></tr>`)}
    </tbody></table></div>`;
}

export const oLyDo = (nhan, id = 'lyDo') => html`
  <div class="mb-3">
    <label class="form-label" for="${id}">${nhan}</label>
    <textarea class="form-control" id="${id}" name="${id}" rows="3"></textarea>
    <div class="invalid-feedback" data-loi="${id}"></div>
  </div>`;

export function nutChon(ten, cacLuaChon) {
  return html`<div class="mb-3" role="radiogroup">${cacLuaChon.map(([giaTri, nhan], i) => html`
    <div class="form-check form-check-inline">
      <input class="form-check-input" type="radio" name="${ten}" id="${ten}-${giaTri}" value="${giaTri}" ${i === 0 && 'checked'}>
      <label class="form-check-label" for="${ten}-${giaTri}">${nhan}</label>
    </div>`)}<div class="text-danger small" data-loi="${ten}"></div></div>`;
}

/** Nút chuyển trang, chỉ hiện khi danh sách dài hơn một trang. */
export const chiaTrang = ({ trang, soTrang, tongSo }) => soTrang > 1 && html`
  <nav class="d-flex align-items-center gap-2 mt-3" aria-label="Chuyển trang">
    <button type="button" class="btn btn-sm btn-outline-secondary" data-trang="${trang - 1}" ${trang <= 1 && 'disabled'}>Trang trước</button>
    <span>Trang ${trang} trên ${soTrang}, tổng ${tongSo} hồ sơ</span>
    <button type="button" class="btn btn-sm btn-outline-secondary" data-trang="${trang + 1}" ${trang >= soTrang && 'disabled'}>Trang sau</button>
  </nav>`;

export function ganChiaTrang(goc, chuyenTrang) {
  goc.querySelectorAll('[data-trang]').forEach((nut) => {
    nut.addEventListener('click', () => thucHien(goc, nut, () => chuyenTrang(Number(nut.dataset.trang))));
  });
}

/** Câu báo ngắn ở góc dưới bên phải, tự ẩn sau vài giây. */
export function baoTin(noiDung, laLoi = false) {
  const o = document.createElement('div');
  o.className = `toast show align-items-center border-0 ${laLoi ? 'text-bg-danger' : 'text-bg-success'}`;
  o.setAttribute('role', laLoi ? 'alert' : 'status');
  o.innerHTML = html`<div class="d-flex"><div class="toast-body">${noiDung}</div>
    <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Đóng"></button></div>`;
  o.querySelector('button').addEventListener('click', () => o.remove());
  document.getElementById('vung-bao').append(o);
  setTimeout(() => o.remove(), laLoi ? 9000 : 5000);
}

/** Đánh dấu các ô bị lỗi theo truongLoi mà máy chủ trả về. */
export function hienLoi(goc, truongLoi) {
  goc.querySelectorAll('.is-invalid').forEach((o) => o.classList.remove('is-invalid'));
  goc.querySelectorAll('[data-loi]').forEach((o) => { o.textContent = ''; });
  let dauTien = null;
  for (const [ten, noiDung] of Object.entries(truongLoi)) {
    const oLoi = goc.querySelector(`[data-loi="${ten}"]`);
    if (oLoi) oLoi.textContent = noiDung;
    const oNhap = goc.querySelector(`[name="${ten}"]`);
    oNhap?.classList.add('is-invalid');
    dauTien ??= oNhap;
  }
  dauTien?.focus();
}

/**
 * Chạy một thao tác khi bấm nút: khóa nút để không gửi hai lần, hiện câu báo và lỗi của từng ô.
 * @param {() => void} [khiXungDot]  chạy khi máy chủ báo 409, thường để mở lại trang với trạng thái mới
 * @returns {Promise<boolean>} true nếu thành công
 */
export async function thucHien(goc, nut, congViec, khiXungDot) {
  nut.disabled = true;
  try {
    const ketQua = await congViec();
    hienLoi(goc, {});
    if (ketQua?.thongBao) baoTin(ketQua.thongBao);
    return true;
  } catch (loi) {
    if (loi.maHttp === undefined) throw loi;
    hienLoi(goc, loi.truongLoi);
    if (loi.maHttp !== 401) baoTin(loi.message, true);
    if (loi.maHttp === 409) khiXungDot?.();
    return false;
  } finally {
    nut.disabled = false;
  }
}
