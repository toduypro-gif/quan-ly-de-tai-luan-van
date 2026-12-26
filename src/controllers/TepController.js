import { cauHinh } from '../cau-hinh.js';
import { layMa, tieuDeTep } from './ho-tro.js';

/** Đường duy nhất để mở một tệp đã nộp. Thư mục kho-tep không được công khai. */
export class TepController {
  constructor({ khoTepService }) {
    this.khoTepService = khoTepService;
  }

  xem = async (req, res) => {
    const { tenTep, duongDan } = await this.khoTepService.moTep(req.nguoiDung, layMa(req.params.maTep));
    res.set({ 'Content-Type': 'application/pdf', 'Content-Disposition': tieuDeTep(tenTep), 'Cache-Control': 'private, no-store' });
    await new Promise((xong, hong) => {
      res.sendFile(duongDan, { root: cauHinh.khoTep, cacheControl: false }, (loi) => (loi ? hong(loi) : xong()));
    });
  };
}
