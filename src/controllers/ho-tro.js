import { maHoacNull } from '../tien-ich/chuyen-doi.js';
import { loiKhongThay } from '../tien-ich/loi.js';

/** Đọc mã trên đường dẫn. Không phải số nguyên dương thì coi như không có dữ liệu. */
export function layMa(giaTri) {
  const ma = maHoacNull(giaTri);
  if (!ma) throw loiKhongThay();
  return ma;
}

export const layMaDeTai = (req) => layMa(req.params.id);

/** Mở PDF ngay trên trình duyệt. filename* giữ được tên tệp có dấu tiếng Việt. */
export function tieuDeTep(tenTep) {
  const khongDau = tenTep.normalize('NFD').replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '');
  const maHoa = encodeURIComponent(tenTep).replace(/['()*]/g, (chu) => `%${chu.charCodeAt(0).toString(16).toUpperCase()}`);
  return `inline; filename="${khongDau}"; filename*=UTF-8''${maHoa}`;
}

export function guiPdf(res, { tenTep, pdf }) {
  res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': tieuDeTep(tenTep), 'Cache-Control': 'private, no-store' });
  res.send(pdf);
}
