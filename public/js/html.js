// Ghép HTML an toàn. Mọi giá trị đưa vào html`...` đều được đổi các ký tự đặc biệt,
// nên nội dung người dùng gõ (ví dụ <script>) chỉ hiện ra dưới dạng chữ.

class HtmlAnToan {
  constructor(chuoi) { this.chuoi = chuoi; }
  toString() { return this.chuoi; }
}

const THAY = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const thoat = (giaTri) => String(giaTri).replace(/[&<>"']/g, (kyTu) => THAY[kyTu]);

function sangChuoi(giaTri) {
  if (giaTri === null || giaTri === undefined || giaTri === false) return '';
  if (giaTri instanceof HtmlAnToan) return giaTri.chuoi;
  if (Array.isArray(giaTri)) return giaTri.map(sangChuoi).join('');
  return thoat(giaTri);
}

export function html(cacDoan, ...cacGiaTri) {
  return new HtmlAnToan(cacDoan.reduce((ket, doan, i) => ket + sangChuoi(cacGiaTri[i - 1]) + doan));
}
