import { chuoiHoacNull } from '../tien-ich/chuyen-doi.js';
import { deTaiDayDu, deTaiRutGon } from '../trinh-bay.js';
import { guiPdf, layMaDeTai } from './ho-tro.js';

/** Nhận yêu cầu của bước 1 rồi chuyển cho GiayDeNghiService. Không chứa quy tắc nghiệp vụ. */
export class GiayDeNghiController {
  constructor({ giayDeNghiService }) {
    this.giayDeNghiService = giayDeNghiService;
  }

  danhSach = async (req, res) => {
    const { loc, trang } = req.query;
    const danhSach = await this.giayDeNghiService.danhSach(req.nguoiDung, { loc: chuoiHoacNull(loc), trang });
    res.json({ ...danhSach, deTai: danhSach.deTai.map(deTaiRutGon) });
  };

  xemChiTiet = async (req, res) => {
    const { deTai, lichSu, tep, hanhDong } = await this.giayDeNghiService.xemChiTiet(req.nguoiDung, layMaDeTai(req));
    res.json({ deTai: deTaiDayDu(deTai), lichSu, tep: tep.map((t) => t.thongTinCongKhai()), hanhDong });
  };

  danhMuc = async (req, res) => {
    res.json(await this.giayDeNghiService.danhMuc());
  };

  taoNhap = async (req, res) => {
    const deTai = await this.giayDeNghiService.luuNhap(req.nguoiDung, null, req.body);
    res.status(201).json({ thongBao: 'Đã lưu bản nháp.', deTai: deTaiDayDu(deTai) });
  };

  luuNhap = async (req, res) => {
    const deTai = await this.giayDeNghiService.luuNhap(req.nguoiDung, layMaDeTai(req), req.body);
    res.json({ thongBao: 'Đã lưu giấy đề nghị.', deTai: deTaiDayDu(deTai) });
  };

  gui = async (req, res) => {
    const deTai = await this.giayDeNghiService.gui(req.nguoiDung, layMaDeTai(req));
    res.json({ thongBao: 'Đã gửi giấy đề nghị cho giáo viên hướng dẫn.', deTai: deTaiDayDu(deTai) });
  };

  xetDuyet = async (req, res) => {
    const { ketQua, lyDo } = req.body;
    const deTai = await this.giayDeNghiService.xetDuyet(req.nguoiDung, layMaDeTai(req), ketQua, lyDo);
    res.json({ thongBao: 'Đã gửi kết quả xét duyệt.', deTai: deTaiDayDu(deTai) });
  };

  tiepNhan = async (req, res) => {
    const deTai = await this.giayDeNghiService.tiepNhan(req.nguoiDung, layMaDeTai(req));
    res.json({ thongBao: `Đã tiếp nhận giấy đề nghị, mã hồ sơ ${deTai.maHoSo}.`, deTai: deTaiDayDu(deTai) });
  };

  taiGiayDeNghi = async (req, res) => {
    guiPdf(res, await this.giayDeNghiService.taiGiayDeNghi(req.nguoiDung, layMaDeTai(req)));
  };
}
