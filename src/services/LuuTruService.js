import { SO_DONG_MOT_TRANG, VAI_TRO } from '../hang-so.js';
import { chuoiHoacNull, maHoacNull } from '../tien-ich/chuyen-doi.js';
import { homNay } from '../tien-ich/dong-ho.js';

/** Tra cứu hồ sơ lưu trữ (UC-10). Chỉ đọc, không có chức năng xóa hồ sơ hết hạn. */
export class LuuTruService {
  constructor({ luanVanRepository, xacThucService }) {
    this.luanVanRepository = luanVanRepository;
    this.xacThucService = xacThucService;
  }

  async timKiem(nguoiDung, { tuKhoa, maDonVi, nam, hetHan, trang }) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.PHONG_QLDT);
    const boLoc = {
      tuKhoa: chuoiHoacNull(tuKhoa), maDonVi: maHoacNull(maDonVi), nam: maHoacNull(nam), hetHan: hetHan === 'true', trang: maHoacNull(trang) ?? 1,
    };
    const { tongSo, hoSo } = await this.luanVanRepository.timHoSoLuuTru(boLoc, homNay());
    return { tongSo, trang: boLoc.trang, soTrang: Math.max(1, Math.ceil(tongSo / SO_DONG_MOT_TRANG)), hoSo };
  }
}
