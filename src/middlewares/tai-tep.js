import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { cauHinh } from '../cau-hinh.js';
import { DUNG_LUONG_TOI_DA, LOAI_TEP } from '../hang-so.js';
import { loiDuLieu } from '../tien-ich/loi.js';

const thuMucTam = path.join(cauHinh.khoTep, 'tam');
await fs.mkdir(thuMucTam, { recursive: true });

const boNhan = multer({ dest: thuMucTam, limits: { fileSize: DUNG_LUONG_TOI_DA, files: 2 }, defParamCharset: 'utf8' });

/**
 * Nhận các tệp tải lên vào thư mục tạm, gọi xuLy, rồi luôn dọn tệp tạm còn sót.
 * @param {string[]} cacLoai  các mã trong LOAI_TEP được phép gửi
 * @param {(tep: Object) => Promise} xuLy  nhận { [loaiTep]: { tenTep, dungLuong, duongDanTam } }
 */
export async function nhanTep(req, res, cacLoai, xuLy) {
  const cacTruong = cacLoai.map((loai) => ({ name: LOAI_TEP[loai].tenTruong, maxCount: 1 }));
  await new Promise((xong, hong) => {
    boNhan.fields(cacTruong)(req, res, (loi) => (loi ? hong(doiLoi(loi)) : xong()));
  });

  const tep = {};
  for (const loai of cacLoai) {
    const nhan = req.files?.[LOAI_TEP[loai].tenTruong]?.[0];
    if (nhan) tep[loai] = { tenTep: tenGon(nhan.originalname), dungLuong: nhan.size, duongDanTam: nhan.path };
  }
  try {
    return await xuLy(tep);
  } finally {
    // Tệp hợp lệ đã được chuyển vào kho nên không còn ở đây.
    for (const { duongDanTam } of Object.values(tep)) await fs.rm(duongDanTam, { force: true });
  }
}

/** Cột ten_tep dài tối đa 255 ký tự, cắt phần giữa để giữ lại đuôi .pdf. */
function tenGon(ten) {
  return ten.length <= 255 ? ten : `${ten.slice(0, 240)}${path.extname(ten).slice(0, 10)}`;
}

function doiLoi(loi) {
  if (!(loi instanceof multer.MulterError)) return loi;
  if (loi.code === 'LIMIT_FILE_SIZE') return loiDuLieu('Tệp lớn hơn 50 MB. Bạn cần chọn lại tệp.', { [loi.field]: 'Tệp lớn hơn 50 MB.' });
  return loiDuLieu('Tệp gửi lên không đúng các mục cần nộp.');
}
