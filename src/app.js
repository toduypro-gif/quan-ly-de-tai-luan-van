import path from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import { THU_MUC_GOC } from './cau-hinh.js';
import { lapRap } from './lap-rap.js';
import { xuLyLoi } from './middlewares/xu-ly-loi.js';
import { taoTuyen } from './tuyen.js';

export function taoUngDung() {
  const ungDung = express();
  const { dichVu, controllers } = lapRap();

  ungDung.disable('x-powered-by');
  ungDung.set('trust proxy', 1);
  ungDung.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    });
    next();
  });

  ungDung.get('/health', (req, res) => res.json({ ok: true }));

  // Tầng giao diện: các trang web tĩnh. Chỉ hai thư mục này được công khai.
  ungDung.use('/thu-vien/bootstrap', express.static(path.join(THU_MUC_GOC, 'node_modules/bootstrap/dist')));
  ungDung.use(express.static(path.join(THU_MUC_GOC, 'public')));

  // Tầng xử lý nghiệp vụ: REST API
  ungDung.use('/api', cookieParser(), express.json({ limit: '200kb' }), (req, res, next) => {
    req.body ??= {};
    res.set('Cache-Control', 'no-store');
    next();
  }, taoTuyen(controllers, dichVu.xacThucService));

  ungDung.use((req, res) => res.status(404).json({ loi: 'Không tìm thấy đường dẫn này.' }));
  ungDung.use(xuLyLoi);

  ungDung.dichVu = dichVu; // để kiểm thử gọi thẳng service khi cần
  return ungDung;
}
