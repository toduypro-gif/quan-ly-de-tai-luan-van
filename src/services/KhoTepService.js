import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { cauHinh } from '../cau-hinh.js';
import { TepDinhKem } from '../entities/TepDinhKem.js';
import { LOAI_TEP } from '../hang-so.js';
import { bayGio } from '../tien-ich/dong-ho.js';
import { loiDuLieu, loiKhongThay } from '../tien-ich/loi.js';

/** Lưu và đọc tệp PDF trong thư mục không công khai (Bảng 4.3). */
export class KhoTepService {
  constructor({ tepDinhKemRepository, deTaiRepository, xacThucService }) {
    this.tepDinhKemRepository = tepDinhKemRepository;
    this.deTaiRepository = deTaiRepository;
    this.xacThucService = xacThucService;
  }

  /** Phải đủ các loại tệp bắt buộc và tệp nào cũng là PDF không quá 50 MB. */
  async kiemTraTep(tepTam, cacLoaiBatBuoc) {
    const loi = {};
    const cacTep = [];
    for (const loaiTep of cacLoaiBatBuoc) {
      const { tenTruong, ten } = LOAI_TEP[loaiTep];
      const tam = tepTam[loaiTep];
      if (!tam) {
        loi[tenTruong] = `Chưa chọn tệp "${ten}".`;
        continue;
      }
      const tep = new TepDinhKem({ loaiTep, tenTep: tam.tenTep, dungLuong: tam.dungLuong });
      const baoLoi = tep.kiemTraDinhDang(await docByteDau(tam.duongDanTam));
      if (baoLoi) loi[tenTruong] = baoLoi;
      cacTep.push(Object.assign(tep, { duongDanTam: tam.duongDanTam }));
    }
    if (Object.keys(loi).length > 0) throw loiDuLieu('Bạn cần chọn lại tệp.', loi);
    return cacTep;
  }

  /**
   * Chuyển tệp tạm vào kho rồi lưu cơ sở dữ liệu. Nếu cơ sở dữ liệu báo lỗi thì xóa tệp vừa chuyển,
   * nhờ vậy kho tệp và bảng tep_dinh_kem không lệch nhau.
   */
  async luuCungGiaoDich(maDeTai, cacTep, luuCoSoDuLieu) {
    const daChuyen = [];
    try {
      await fs.mkdir(path.join(cauHinh.khoTep, String(maDeTai)), { recursive: true });
      for (const tep of cacTep) {
        // Tên trong kho là chuỗi ngẫu nhiên, tên gốc chỉ lưu trong cơ sở dữ liệu.
        tep.maDeTai = maDeTai;
        tep.duongDan = `${maDeTai}/${randomUUID()}.pdf`;
        tep.ngayTai = bayGio();
        await fs.rename(tep.duongDanTam, path.join(cauHinh.khoTep, tep.duongDan));
        daChuyen.push(tep);
      }
      return await luuCoSoDuLieu();
    } catch (loi) {
      for (const tep of daChuyen) await fs.rm(path.join(cauHinh.khoTep, tep.duongDan), { force: true });
      throw loi;
    }
  }

  /** Người xem được đề tài thì mới mở được tệp của đề tài đó. */
  async moTep(nguoiDung, maTep) {
    const tep = await this.tepDinhKemRepository.timTheoMa(maTep);
    if (!tep) throw loiKhongThay('Không tìm thấy tệp.');
    const deTai = await this.deTaiRepository.timTheoMa(tep.maDeTai);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai);
    return { tenTep: tep.tenTep, duongDan: tep.duongDan };
  }
}

async function docByteDau(duongDan) {
  const tep = await fs.open(duongDan, 'r');
  try {
    const { buffer, bytesRead } = await tep.read(Buffer.alloc(5), 0, 5, 0);
    return buffer.subarray(0, bytesRead);
  } finally {
    await tep.close();
  }
}
