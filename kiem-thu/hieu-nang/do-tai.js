// npm run do-tai
// Đo TT-06: 50 người dùng cùng lúc mở trang danh sách và trang chi tiết, mỗi lần mở phải dưới 3 giây.
// Dùng cơ sở dữ liệu riêng với 1.000 đề tài, đo xong thì xóa.
//
// Một lần mở trang gồm đúng những yêu cầu mà trình duyệt gửi khi mở lần đầu (chưa có bộ nhớ đệm):
// trang HTML, CSS, toàn bộ JavaScript rồi đến các API của trang đó, tối đa 6 yêu cầu song song
// cho mỗi người vì trình duyệt cũng giới hạn như vậy với HTTP/1.1. Con số không gồm thời gian
// trình duyệt vẽ trang và độ trễ mạng, vì máy chủ và phần đo là hai tiến trình trên cùng một máy.
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { MAT_KHAU, NguoiGoi, batMayChu, nhomKetNoi } from '../ho-tro.js';

const SO_NGUOI = 50;
const SO_GIAY = Number(process.argv[2]) || 20;
const SO_DE_TAI = 1000;
const NGUONG_MS = 3000;

const he = await batMayChu();

// 40 học viên, mỗi người 25 đề tài. 10 người còn lại là cán bộ, trong đó Phòng QLĐT và Ban Giám đốc thấy mọi đề tài.
const [[{ mat_khau_bam: matKhauBam }]] = await nhomKetNoi.query('SELECT mat_khau_bam FROM nguoi_dung LIMIT 1');
const email = [];
const hocVien = [];
for (let i = 0; i < 40; i += 1) {
  email.push(`tai${i}@demo.vn`);
  const [kq] = await nhomKetNoi.query('INSERT INTO nguoi_dung SET ?', { ho_ten: `Học viên giả ${i}`, email: email[i], mat_khau_bam: matKhauBam, trang_thai: 1 });
  await nhomKetNoi.query('INSERT INTO hoc_vien SET ?', { ma_nguoi_dung: kq.insertId, khoa_hoc: 'K1', co_so_dao_tao: 'Trường mẫu' });
  hocVien.push(kq.insertId);
}
email.push(...['qldt.thao', 'qldt.thao', 'bgd.dat', 'bgd.dat', 'gvhd.hung', 'gvhd.hung', 'tk.ha', 'tk.ha', 'tky.huong', 'hddd.bao'].map((ten) => `${ten}@demo.vn`));

const noiDung = 'Nội dung giả dùng để đo tải. '.repeat(10);
for (let i = 0; i < SO_DE_TAI; i += 1) {
  const hv = hocVien[i % hocVien.length];
  const [{ insertId: ma }] = await nhomKetNoi.query('INSERT INTO de_tai SET ?', {
    ma_hoc_vien: hv, ma_gvhd: 4, ma_don_vi: 1, ma_ho_so: `HS-2024-${String(i + 1).padStart(4, '0')}`, ten_de_tai: `Đề tài đo tải số ${i} (dữ liệu giả)`,
    muc_tieu: noiDung, phuong_phap: noiDung, doi_tuong: noiDung, ngay_bat_dau: '2024-01-01', ngay_ket_thuc: '2024-12-31', bv_chu_tri: 1,
  });
  await nhomKetNoi.query('INSERT INTO giay_de_nghi SET ?', { ma_de_tai: ma, trang_thai: 'DA_TIEP_NHAN', lan_gui: 1 });
  await nhomKetNoi.query('INSERT INTO lich_su_xu_ly (ma_de_tai, ma_nguoi_dung, hanh_dong, trang_thai_sau, thoi_gian) VALUES ?', [
    Array.from({ length: 6 }, () => [ma, hv, 'Dòng lịch sử giả', 'DA_TIEP_NHAN', '2024-01-01 08:00:00']),
  ]);
}

const goc = path.resolve(import.meta.dirname, '../../public');
const tepTinh = ['/', '/thu-vien/bootstrap/css/bootstrap.min.css', '/css/kieu.css', '/bieu-tuong.svg',
  ...(await fs.readdir(path.join(goc, 'js'), { recursive: true })).filter((t) => t.endsWith('.js')).map((t) => `/js/${t.replaceAll('\\', '/')}`)];

// Máy chủ được đo chạy ở tiến trình riêng, đúng như khi gõ npm start.
const cong = 3900 + (process.pid % 1000);
const mayChu = spawn(process.execPath, [path.resolve(import.meta.dirname, '../../src/server.js')], { env: { ...process.env, CONG: cong }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((xong, hong) => { mayChu.stdout.once('data', xong); mayChu.once('exit', () => hong(new Error('Máy chủ không khởi động được'))); });
const diaChi = `http://127.0.0.1:${cong}`;

async function dangNhapDo(taiKhoan) {
  const ai = new NguoiGoi(diaChi);
  if ((await ai.post('/dang-nhap', { email: taiKhoan, matKhau: MAT_KHAU })).ma !== 200) throw new Error(`Không đăng nhập được ${taiKhoan}`);
  return ai;
}
const nguoi = await Promise.all(email.map(dangNhapDo));
const ketQua = { 'Trang danh sách': [], 'Trang chi tiết': [] };
let soLoi = 0;

async function moTrang(ai, ten, apiCuaTrang) {
  const batDau = performance.now();
  const taiTep = async (duongDan) => { const kq = await fetch(diaChi + duongDan); await kq.arrayBuffer(); if (!kq.ok) soLoi += 1; };
  await taiTep('/');
  const conLai = tepTinh.slice(1);
  await Promise.all(Array.from({ length: 6 }, async () => { while (conLai.length > 0) await taiTep(conLai.shift()); }));
  if ((await ai.get('/toi')).ma !== 200) soLoi += 1;
  const cacTraLoi = await Promise.all([apiCuaTrang, '/thong-bao'].map((d) => ai.get(d)));
  if (cacTraLoi.some((kq) => kq.ma !== 200)) soLoi += 1;
  ketQua[ten].push(performance.now() - batDau);
  return cacTraLoi[0].duLieu;
}

console.log(`Đo ${SO_NGUOI} người dùng cùng lúc trong ${SO_GIAY} giây, ${SO_DE_TAI + 11} đề tài, mỗi lần mở trang ${tepTinh.length + 3} yêu cầu...`);
const het = performance.now() + SO_GIAY * 1000;
await Promise.all(nguoi.map(async (ai) => {
  while (performance.now() < het) {
    const { deTai } = await moTrang(ai, 'Trang danh sách', '/de-tai');
    const chon = deTai[Math.floor(Math.random() * deTai.length)];
    await moTrang(ai, 'Trang chi tiết', `/de-tai/${chon.maDeTai}`);
  }
}));

let dat = soLoi === 0;
for (const [ten, cacLan] of Object.entries(ketQua)) {
  cacLan.sort((a, b) => a - b);
  const giay = (tiLe) => `${(cacLan[Math.min(cacLan.length - 1, Math.floor(cacLan.length * tiLe))] / 1000).toFixed(2)} s`;
  const chamHon = cacLan.filter((ms) => ms > NGUONG_MS).length;
  console.log(`${ten}: ${cacLan.length} lần mở, giữa ${giay(0.5)}, 95% dưới ${giay(0.95)}, lâu nhất ${giay(1)}, ${chamHon} lần quá 3 giây`);
  if (cacLan.at(-1) > NGUONG_MS) dat = false;
}
console.log(`Số yêu cầu lỗi: ${soLoi}`);
console.log(`TT-06 (mọi lần mở dưới 3 giây): ${dat ? 'ĐẠT' : 'KHÔNG ĐẠT'} trên máy này (${os.cpus().length} nhân ${os.cpus()[0].model.trim()}, Node ${process.version})`);
mayChu.removeAllListeners('exit');
mayChu.kill();
await he.tat();
process.exitCode = dat ? 0 : 1;
