import { TEP_LUAN_VAN } from '../hang-so.js';
import { nhanTep } from '../middlewares/tai-tep.js';
import { deTaiDayDu, giayBienNhan, luanVan } from '../trinh-bay.js';
import { guiPdf, layMaDeTai } from './ho-tro.js';

export class LuanVanController {
  constructor({ luanVanService }) {
    this.luanVanService = luanVanService;
  }

  xem = async (req, res) => {
    const ketQua = await this.luanVanService.xemLuanVan(req.nguoiDung, layMaDeTai(req));
    res.json({
      deTai: deTaiDayDu(ketQua.deTai),
      luanVan: luanVan(ketQua.luanVan),
      giayBienNhan: giayBienNhan(ketQua.giayBienNhan),
      tep: ketQua.tep.map((t) => t.thongTinCongKhai()),
      duocNop: ketQua.duocNop,
    });
  };

  nop = async (req, res) => {
    const maDeTai = layMaDeTai(req);
    await this.luanVanService.kiemTraDieuKien(req.nguoiDung, maDeTai);
    const lv = await nhanTep(req, res, TEP_LUAN_VAN, (tep) => this.luanVanService.nop(req.nguoiDung, maDeTai, tep));
    res.json({ thongBao: 'Đã nộp luận văn, đang chờ Phòng QLĐT tiếp nhận.', luanVan: luanVan(lv) });
  };

  tiepNhan = async (req, res) => {
    const { daNhanTep, daNhanBanIn } = req.body;
    const ketQua = await this.luanVanService.tiepNhan(req.nguoiDung, layMaDeTai(req), { daNhanTep, daNhanBanIn });
    res.json({
      thongBao: `Đã tiếp nhận luận văn và lập giấy biên nhận số ${ketQua.giayBienNhan.soBienNhan}.`,
      luanVan: luanVan(ketQua.luanVan),
      giayBienNhan: giayBienNhan(ketQua.giayBienNhan),
    });
  };

  traLai = async (req, res) => {
    const lv = await this.luanVanService.traLai(req.nguoiDung, layMaDeTai(req), req.body.lyDo);
    res.json({ thongBao: 'Đã trả lại luận văn.', luanVan: luanVan(lv) });
  };

  taiBienNhan = async (req, res) => {
    guiPdf(res, await this.luanVanService.taiBienNhan(req.nguoiDung, layMaDeTai(req)));
  };
}
