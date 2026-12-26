import { layMa } from './ho-tro.js';

export class ThongBaoController {
  constructor({ thongBaoService }) {
    this.thongBaoService = thongBaoService;
  }

  danhSach = async (req, res) => {
    const { soChuaDoc, thongBao } = await this.thongBaoService.danhSach(req.nguoiDung);
    res.json({
      soChuaDoc,
      thongBao: thongBao.map(({ maThongBao, noiDung, thoiGian, daDoc }) => ({ maThongBao, noiDung, thoiGian, daDoc: daDoc === 1 })),
    });
  };

  danhDauDaDoc = async (req, res) => {
    await this.thongBaoService.danhDauDaDoc(req.nguoiDung, layMa(req.params.maThongBao));
    res.json({ thongBao: 'Đã đánh dấu đã đọc.' });
  };
}
