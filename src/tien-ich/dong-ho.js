// Ngày giờ của hệ thống, luôn theo giờ Việt Nam và ở dạng chuỗi giống MySQL.
import { cauHinh } from '../cau-hinh.js';
import { SO_NAM_LUU } from '../hang-so.js';

const dinhDang = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'medium',
});

/** Ví dụ '2026-12-26 09:30:00'. */
export function bayGio() {
  const [ngay, gio] = dinhDang.format(new Date()).split(' ');
  return `${cauHinh.ngayGiaLap || ngay} ${gio}`;
}

/** Ví dụ '2026-12-26'. */
export function homNay() {
  return bayGio().slice(0, 10);
}

/** Kiểm tra chuỗi YYYY-MM-DD có phải một ngày có thật không (30/02 là không). */
export function laNgayHopLe(chuoi) {
  if (typeof chuoi !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(chuoi)) return false;
  const ngay = new Date(`${chuoi}T00:00:00Z`);
  return !Number.isNaN(ngay.getTime()) && ngay.toISOString().slice(0, 10) === chuoi;
}

/** Cộng thêm 5 năm (GĐ-07). Ngày 29/02 mà năm đích không nhuận thì lấy 28/02. */
export function congNamLuu(ngay, soNam = SO_NAM_LUU) {
  const [nam, thang, ngayTrongThang] = ngay.split('-');
  const ketQua = `${Number(nam) + soNam}-${thang}-${ngayTrongThang}`;
  return laNgayHopLe(ketQua) ? ketQua : `${Number(nam) + soNam}-02-28`;
}

/** '2026-12-26' hoặc '2026-12-26 09:30:00' thành '26/12/2026'. */
export function ngayViet(chuoi) {
  if (!chuoi) return '';
  const [nam, thang, ngay] = chuoi.slice(0, 10).split('-');
  return `${ngay}/${thang}/${nam}`;
}
