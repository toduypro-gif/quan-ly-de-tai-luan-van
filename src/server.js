import fs from 'node:fs/promises';
import { setTimeout as cho } from 'node:timers/promises';
import { cauHinh, kiemTraCauHinh } from './cau-hinh.js';
import { napDuLieuMau } from '../scripts/du-lieu-mau.js';
import { demBang, taoCsdl } from '../scripts/tao-csdl.js';

const LOI_CHO_MYSQL = new Set([
  'ECONNREFUSED',
  'ENOTFOUND',
  'ETIMEDOUT',
  'PROTOCOL_CONNECTION_LOST',
  'ECONNRESET',
  'ER_SERVER_SHUTDOWN',
]);

async function choMysqlSanSang(soLanThu = 20, nghiMs = 2000) {
  for (let lan = 1; lan <= soLanThu; lan += 1) {
    try {
      return await demBang();
    } catch (loi) {
      if (!LOI_CHO_MYSQL.has(loi.code) || lan === soLanThu) throw loi;
      console.log(`Đang chờ MySQL sẵn sàng (${lan}/${soLanThu}): ${loi.code}`);
      await cho(nghiMs);
    }
  }
}

try {
  kiemTraCauHinh();
  const soBang = await choMysqlSanSang();
  if (soBang === 0) {
    if (cauHinh.matKhauMau.length < 8) {
      throw new Error('MAT_KHAU_MAU còn trống hoặc ngắn hơn 8 ký tự nên không thể tự khởi tạo dữ liệu mẫu.');
    }
    await fs.mkdir(cauHinh.khoTep, { recursive: true });
    const ketNoi = await taoCsdl();
    await napDuLieuMau(ketNoi, cauHinh.matKhauMau);
    await ketNoi.end();
    console.log(`Đã tự động khởi tạo cơ sở dữ liệu ${cauHinh.mysql.database} với 12 bảng và dữ liệu mẫu.`);
  }
  const { nhomKetNoi } = await import('./co-so-du-lieu.js');
  await nhomKetNoi.query('SELECT 1 FROM nguoi_dung LIMIT 1');
  const { taoUngDung } = await import('./app.js');
  const mayChu = taoUngDung().listen(cauHinh.cong, (loi) => {
    if (loi) {
      console.error(loi.code === 'EADDRINUSE'
        ? `Cổng ${cauHinh.cong} đang được chương trình khác dùng. Đổi CONG trong tệp .env rồi chạy lại.`
        : loi.message);
      process.exit(1);
    }
    console.log(`Hệ thống đang chạy tại http://localhost:${cauHinh.cong}`);
    if (cauHinh.ngayGiaLap) console.log(`Lưu ý: đang giả lập ngày ${cauHinh.ngayGiaLap} để kiểm thử.`);
  });
  for (const tinHieu of ['SIGINT', 'SIGTERM']) {
    process.on(tinHieu, () => mayChu.close(() => nhomKetNoi.end().finally(() => process.exit(0))));
  }
} catch (loi) {
  const goiY = {
    ECONNREFUSED: 'Không kết nối được MySQL. Kiểm tra dịch vụ MySQL đã bật chưa và MYSQL_CONG trong tệp .env.',
    ER_ACCESS_DENIED_ERROR: 'MySQL từ chối đăng nhập. Kiểm tra MYSQL_NGUOI_DUNG và MYSQL_MAT_KHAU trong tệp .env.',
    ER_BAD_DB_ERROR: 'Chưa có cơ sở dữ liệu. Chạy npm run khoi-tao trước.',
    ER_NO_SUCH_TABLE: 'Chưa có bảng dữ liệu. Chạy npm run khoi-tao trước.',
  };
  console.error(goiY[loi.code] ?? loi.message);
  process.exit(1);
}
