// Đọc cấu hình từ tệp .env. Mật khẩu và khóa bí mật không bao giờ viết thẳng trong mã nguồn.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const THU_MUC_GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const tepEnv = path.join(THU_MUC_GOC, '.env');
if (fs.existsSync(tepEnv)) process.loadEnvFile(tepEnv);

const env = process.env;
const mayChuMysql = env.MYSQL_MAY_CHU || '127.0.0.1';
const mysqlCungMay = ['127.0.0.1', 'localhost', '::1'].includes(mayChuMysql);

export const cauHinh = {
  cong: Number(env.PORT || env.CONG || 3000),
  mysql: {
    host: mayChuMysql,
    port: Number(env.MYSQL_CONG || 3306),
    user: env.MYSQL_NGUOI_DUNG || 'root',
    password: env.MYSQL_MAT_KHAU || '',
    database: env.MYSQL_CSDL || 'quan_ly_de_tai',
    // MySQL 8 mã hóa mật khẩu bằng khóa công khai của máy chủ khi đăng nhập. Lấy khóa này qua mạng
    // không mã hóa thì có thể bị giả mạo, nên chỉ cho phép khi MySQL chạy cùng máy.
    // MySQL ở máy khác thì phải đặt MYSQL_SSL=true để kết nối được mã hóa.
    allowPublicKeyRetrieval: mysqlCungMay || mayChuMysql.endsWith('.railway.internal') || env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
    ssl: env.MYSQL_SSL === 'true' ? {} : undefined,
  },
  khoaBiMat: env.KHOA_BI_MAT || '',
  matKhauMau: env.MAT_KHAU_MAU || '',
  hienTaiKhoanMau: env.HIEN_TAI_KHOAN_MAU === 'true',
  dungHttps: env.DUNG_HTTPS === 'true',
  // Thư mục này nằm ngoài public/ nên trình duyệt không mở thẳng được.
  khoTep: path.resolve(THU_MUC_GOC, env.KHO_TEP || 'kho-tep'),
  // Chỉ dùng khi kiểm thử, xem src/tien-ich/dong-ho.js.
  ngayGiaLap: env.NGAY_GIA_LAP || '',
};

export function kiemTraCauHinh() {
  if (cauHinh.khoaBiMat.length < 32) {
    throw new Error('KHOA_BI_MAT trong tệp .env còn trống hoặc ngắn hơn 32 ký tự. Xem bước 3 của README.md.');
  }
  if (cauHinh.ngayGiaLap && !/^\d{4}-\d{2}-\d{2}$/.test(cauHinh.ngayGiaLap)) {
    throw new Error('NGAY_GIA_LAP phải có dạng YYYY-MM-DD, ví dụ 2027-03-15.');
  }
}
