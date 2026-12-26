// Kết nối MySQL. Các repository dùng chung một nhóm kết nối (pool).
import mysql from 'mysql2/promise';
import { cauHinh } from './cau-hinh.js';

export const nhomKetNoi = mysql.createPool({
  ...cauHinh.mysql,
  charset: 'utf8mb4',
  dateStrings: true, // DATE và DATETIME trả về dạng chuỗi, tránh bị lệch ngày do múi giờ
  connectionLimit: 20,
});

/**
 * Chạy một công việc trong cùng một giao dịch: hoặc lưu tất cả, hoặc không lưu gì.
 * Nhờ vậy trạng thái, lịch sử và giấy biên nhận không bao giờ lệch nhau.
 *
 * @param {(ketNoi) => Promise} congViec  các câu lệnh cần chạy, phải dùng đúng ketNoi được truyền vào
 * @param {string} [tenKhoa]  khóa có tên, dùng khi cấp số tăng dần để hai người không nhận trùng số
 */
export async function giaoDich(congViec, tenKhoa) {
  const ketNoi = await nhomKetNoi.getConnection();
  let hong = false;
  try {
    if (tenKhoa) {
      const [[dong]] = await ketNoi.query('SELECT GET_LOCK(?, 10) AS duoc', [tenKhoa]);
      if (dong.duoc !== 1) throw new Error(`Không lấy được khóa ${tenKhoa}`);
    }
    // READ COMMITTED: sau khi khóa được dòng thì đọc ngay dữ liệu mới nhất người khác vừa lưu.
    await ketNoi.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await ketNoi.beginTransaction();
    const ketQua = await congViec(ketNoi);
    await ketNoi.commit();
    return ketQua;
  } catch (loi) {
    // Nếu kết nối đã đứt thì MySQL tự hủy giao dịch.
    await ketNoi.rollback().catch(() => { hong = true; });
    throw loi;
  } finally {
    if (tenKhoa) await ketNoi.query('SELECT RELEASE_LOCK(?)', [tenKhoa]).catch(() => { hong = true; });
    if (hong) ketNoi.destroy();
    else ketNoi.release();
  }
}
