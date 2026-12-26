// Tạo cơ sở dữ liệu và 12 bảng từ các tệp trong thư mục csdl/. khoi-tao.js và kiểm thử cùng dùng tệp này.
import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { cauHinh, THU_MUC_GOC } from '../src/cau-hinh.js';

const docSql = (ten) => fs.readFile(path.join(THU_MUC_GOC, 'csdl', ten), 'utf8');

export async function demBang() {
  const { database, ...mayChu } = cauHinh.mysql;
  const ketNoi = await mysql.createConnection(mayChu);
  try {
    const [[dong]] = await ketNoi.query('SELECT COUNT(*) AS so FROM information_schema.tables WHERE table_schema = ?', [database]);
    return dong.so;
  } finally {
    await ketNoi.end();
  }
}

/** Xóa cơ sở dữ liệu cũ (nếu có) rồi tạo lại từ đầu. Trả về kết nối để nạp dữ liệu. */
export async function taoCsdl() {
  const { database, ...mayChu } = cauHinh.mysql;
  const ketNoi = await mysql.createConnection({ ...mayChu, charset: 'utf8mb4', multipleStatements: true });
  await ketNoi.query('DROP DATABASE IF EXISTS ??', [database]);
  await ketNoi.query('CREATE DATABASE ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci', [database]);
  await ketNoi.changeUser({ database });
  await ketNoi.query(await docSql('01_tao_bang.sql'));
  try {
    await ketNoi.query(await docSql('02_khoa_lich_su.sql'));
  } catch (loi) {
    // Một số dịch vụ MySQL thuê ngoài không cho tạo trigger. Hệ thống vẫn chạy đúng khi thiếu lớp chặn này.
    console.warn(`Bỏ qua trigger khóa lịch sử: ${loi.message}`);
  }
  return ketNoi;
}
