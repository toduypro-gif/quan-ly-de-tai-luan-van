import { TEP_DAO_DUC } from '../hang-so.js';
import { nhanTep } from '../middlewares/tai-tep.js';
import { deTaiDayDu, hoSoDaoDuc } from '../trinh-bay.js';
import { layMaDeTai } from './ho-tro.js';

export class HoSoDaoDucController {
  constructor({ hoSoDaoDucService }) {
    this.hoSoDaoDucService = hoSoDaoDucService;
  }

  xem = async (req, res) => {
    const { deTai, hoSo, tep, duocNop } = await this.hoSoDaoDucService.xemHoSo(req.nguoiDung, layMaDeTai(req));
    res.json({ deTai: deTaiDayDu(deTai), hoSo: hoSoDaoDuc(hoSo), tep: tep.map((t) => t.thongTinCongKhai()), duocNop });
  };

  nop = async (req, res) => {
    const maDeTai = layMaDeTai(req);
    // Kiểm tra điều kiện của đề tài trước, sau đó mới nhận tệp (mục 6.2.2.1).
    await this.hoSoDaoDucService.kiemTraDieuKien(req.nguoiDung, maDeTai);
    const hoSo = await nhanTep(req, res, TEP_DAO_DUC, (tep) => this.hoSoDaoDucService.nop(req.nguoiDung, maDeTai, tep));
    res.json({ thongBao: 'Đã nộp hồ sơ đạo đức, đang chờ thư ký kiểm tra.', hoSo: hoSoDaoDuc(hoSo) });
  };

  kiemTra = async (req, res) => {
    const { ketQua, lyDo } = req.body;
    const hoSo = await this.hoSoDaoDucService.kiemTra(req.nguoiDung, layMaDeTai(req), ketQua, lyDo);
    res.json({ thongBao: 'Đã lưu kết quả kiểm tra hồ sơ.', hoSo: hoSoDaoDuc(hoSo) });
  };

  quyetDinh = async (req, res) => {
    const { ketQua, lyDo, ngayQuyetDinh } = req.body;
    const hoSo = await this.hoSoDaoDucService.ghiQuyetDinh(req.nguoiDung, layMaDeTai(req), { ketQua, lyDo, ngayQuyetDinh });
    res.json({ thongBao: 'Đã lưu quyết định của Hội đồng.', hoSo: hoSoDaoDuc(hoSo) });
  };
}
