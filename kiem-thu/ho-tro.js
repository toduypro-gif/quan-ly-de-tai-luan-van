// Dựng máy chủ thật với một cơ sở dữ liệu MySQL riêng cho kiểm thử, chạy xong thì xóa.
// Không đụng đến cơ sở dữ liệu đang dùng.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const thuMucGoc = path.resolve(import.meta.dirname, '..');
try { process.loadEnvFile(path.join(thuMucGoc, '.env')); } catch { /* chạy bằng biến môi trường có sẵn */ }

const khoTep = await fs.mkdtemp(path.join(os.tmpdir(), 'kho-tep-'));
Object.assign(process.env, {
  MYSQL_CSDL: `${process.env.MYSQL_CSDL || 'quan_ly_de_tai'}_kiem_thu_${process.pid}`,
  KHOA_BI_MAT: 'khoa-chi-dung-khi-kiem-thu-0123456789',
  HIEN_TAI_KHOAN_MAU: 'true',
  KHO_TEP: khoTep,
  NGAY_GIA_LAP: '',
});

export const MAT_KHAU = 'MatKhauKiemThu1';

const { cauHinh } = await import('../src/cau-hinh.js');
const { nhomKetNoi } = await import('../src/co-so-du-lieu.js');
const { taoUngDung } = await import('../src/app.js');
const { taoCsdl } = await import('../scripts/tao-csdl.js');
const { napDuLieuMau } = await import('../scripts/du-lieu-mau.js');

export { cauHinh, nhomKetNoi, khoTep };

export async function batMayChu() {
  const ketNoi = await taoCsdl();
  await napDuLieuMau(ketNoi, MAT_KHAU);
  await ketNoi.end();
  const ungDung = taoUngDung();
  const mayChu = await new Promise((xong) => { const m = ungDung.listen(0, '127.0.0.1', () => xong(m)); });
  const diaChi = `http://127.0.0.1:${mayChu.address().port}`;
  return {
    ungDung,
    diaChi,
    /** Đăng nhập và trả về một người dùng để gọi API. */
    dangNhap: async (email) => {
      const nguoi = new NguoiGoi(diaChi);
      const kq = await nguoi.post('/dang-nhap', { email, matKhau: MAT_KHAU });
      if (kq.ma !== 200) throw new Error(`Không đăng nhập được ${email}: ${kq.ma}`);
      return nguoi;
    },
    tat: async () => {
      mayChu.closeAllConnections();
      await new Promise((xong) => { mayChu.close(xong); });
      await nhomKetNoi.query('DROP DATABASE ??', [cauHinh.mysql.database]);
      await nhomKetNoi.end();
      await fs.rm(khoTep, { recursive: true, force: true });
    },
  };
}

/** Gọi API như một trình duyệt: giữ cookie giữa các lần gọi. */
export class NguoiGoi {
  constructor(diaChi) {
    this.diaChi = diaChi;
    this.cookie = '';
  }

  async goi(phuongThuc, duongDan, { json, bieuMau } = {}) {
    const headers = { cookie: this.cookie };
    if (json !== undefined) headers['content-type'] = 'application/json';
    const traLoi = await fetch(`${this.diaChi}/api${duongDan}`, {
      method: phuongThuc, headers, body: bieuMau ?? (json === undefined ? undefined : JSON.stringify(json)),
    });
    const datCookie = traLoi.headers.getSetCookie()[0];
    if (datCookie) this.cookie = datCookie.split(';')[0];
    const laPdf = traLoi.headers.get('content-type')?.startsWith('application/pdf');
    return {
      ma: traLoi.status,
      headers: traLoi.headers,
      duLieu: laPdf ? Buffer.from(await traLoi.arrayBuffer()) : await traLoi.json(),
    };
  }

  get(duongDan) { return this.goi('GET', duongDan); }

  post(duongDan, json = {}) { return this.goi('POST', duongDan, { json }); }

  put(duongDan, json = {}) { return this.goi('PUT', duongDan, { json }); }

  /** @param {Object<string,[Buffer|string, string]>} tep  { tenTruong: [nội dung, tên tệp] } */
  taiLen(duongDan, tep) {
    const bieuMau = new FormData();
    for (const [truong, [noiDung, ten]] of Object.entries(tep)) bieuMau.append(truong, new Blob([noiDung]), ten);
    return this.goi('POST', duongDan, { bieuMau });
  }
}

const PDF = await fs.readFile(path.join(thuMucGoc, 'tep-mau/de-cuong-mau.pdf'));
export const tepDaoDuc = () => ({ deCuong: [PDF, 'Đề cương nghiên cứu.pdf'], minhChungDeCuong: [PDF, 'Minh chứng.pdf'] });
export const tepLuanVan = () => ({ luanVan: [PDF, 'Luận văn.pdf'], minhChungLuanVan: [PDF, 'Minh chứng bản sửa.pdf'] });

/** Một giấy đề nghị điền đủ mục. maDonVi 1 là Khoa Hồi sức tích cực, maGvhd 4 là gvhd.hung@demo.vn. */
export const giayDuMuc = (thayDoi = {}) => ({
  khoaHoc: 'Cao học K32',
  coSoDaoTao: 'Trường Đại học Y mẫu A',
  tenDeTai: 'Đề tài kiểm thử tự động (dữ liệu giả)',
  mucTieu: 'Mục tiêu một.\nMục tiêu hai.',
  phuongPhap: 'Mô tả cắt ngang.',
  doiTuong: 'Trẻ em dưới 5 tuổi (dữ liệu giả).',
  ngayBatDau: '2027-01-10',
  ngayKetThuc: '2027-10-30',
  maDonVi: 1,
  maGvhd: 4,
  bvChuTri: false,
  nhomDeTai: 'CAP_CO_SO',
  ...thayDoi,
});
