import { cauHinh } from '../cau-hinh.js';
import { TEN_VAI_TRO } from '../hang-so.js';
import { chuoiHoacNull } from '../tien-ich/chuyen-doi.js';

export const TEN_COOKIE = 'phien';
// httpOnly: mã JavaScript trên trang không đọc được phiên. sameSite strict: trang web khác không gửi yêu cầu thay người dùng được.
const TUY_CHON_COOKIE = { httpOnly: true, sameSite: 'strict', secure: cauHinh.dungHttps, path: '/' };

export class XacThucController {
  constructor({ xacThucService, nguoiDungRepository }) {
    this.xacThucService = xacThucService;
    this.nguoiDungRepository = nguoiDungRepository;
  }

  dangNhap = async (req, res) => {
    const { nguoiDung, phien } = await this.xacThucService.dangNhap(chuoiHoacNull(req.body.email), req.body.matKhau);
    res.cookie(TEN_COOKIE, phien, TUY_CHON_COOKIE).json({ nguoiDung: nguoiDung.thongTinCongKhai() });
  };

  dangXuat = (req, res) => {
    res.clearCookie(TEN_COOKIE, TUY_CHON_COOKIE).json({ thongBao: 'Đã đăng xuất.' });
  };

  toi = (req, res) => {
    res.json({ nguoiDung: req.nguoiDung.thongTinCongKhai() });
  };

  /** Email của tài khoản mẫu để chọn nhanh trên trang đăng nhập. Trống khi HIEN_TAI_KHOAN_MAU=false. */
  taiKhoanMau = async (req, res) => {
    const taiKhoan = cauHinh.hienTaiKhoanMau ? await this.nguoiDungRepository.danhSachTaiKhoanMau() : [];
    res.json({ taiKhoan: taiKhoan.map((tk) => ({ ...tk, tenVaiTro: TEN_VAI_TRO[tk.vaiTro] })) });
  };
}
