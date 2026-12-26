// npm run khoi-tao                  tạo cơ sở dữ liệu và nạp dữ liệu mẫu
// npm run khoi-tao -- --lam-lai     XÓA toàn bộ dữ liệu hiện có rồi tạo lại
import fs from 'node:fs/promises';
import path from 'node:path';
import { cauHinh } from '../src/cau-hinh.js';
import { napDuLieuMau } from './du-lieu-mau.js';
import { demBang, taoCsdl } from './tao-csdl.js';

try {
  if (cauHinh.matKhauMau.length < 8) throw new Error('MAT_KHAU_MAU trong tệp .env còn trống hoặc ngắn hơn 8 ký tự. Xem bước 3 của README.md.');
  if ((await demBang()) > 0 && !process.argv.includes('--lam-lai')) {
    throw new Error(`Cơ sở dữ liệu ${cauHinh.mysql.database} đã có dữ liệu nên không tạo lại.\nMuốn xóa hết và làm lại từ đầu thì chạy: npm run khoi-tao -- --lam-lai`);
  }

  // Dọn tệp của lần chạy trước: chỉ xóa các thư mục tên là số và thư mục tạm.
  await fs.mkdir(cauHinh.khoTep, { recursive: true });
  for (const ten of await fs.readdir(cauHinh.khoTep)) {
    if (/^\d+$/.test(ten) || ten === 'tam') await fs.rm(path.join(cauHinh.khoTep, ten), { recursive: true });
  }

  const ketNoi = await taoCsdl();
  await napDuLieuMau(ketNoi, cauHinh.matKhauMau);
  const [taiKhoan] = await ketNoi.query('SELECT email FROM nguoi_dung ORDER BY ma_nguoi_dung');
  await ketNoi.end();

  console.log(`Đã tạo cơ sở dữ liệu ${cauHinh.mysql.database} với 12 bảng và dữ liệu mẫu.`);
  console.log(`Có ${taiKhoan.length} tài khoản mẫu, cùng dùng mật khẩu MAT_KHAU_MAU trong tệp .env:`);
  for (const { email } of taiKhoan) console.log(`  ${email}`);
  console.log('Bước tiếp theo: npm start');
} catch (loi) {
  const goiY = {
    ECONNREFUSED: 'Không kết nối được MySQL. Kiểm tra dịch vụ MySQL đã bật chưa và MYSQL_CONG trong tệp .env.',
    ER_ACCESS_DENIED_ERROR: 'MySQL từ chối đăng nhập. Kiểm tra MYSQL_NGUOI_DUNG và MYSQL_MAT_KHAU trong tệp .env.',
  };
  console.error(goiY[loi.code] ?? loi.message);
  process.exitCode = 1;
}
