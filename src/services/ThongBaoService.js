import { ThongBao } from '../entities/ThongBao.js';
import { VAI_TRO } from '../hang-so.js';
import { bayGio } from '../tien-ich/dong-ho.js';
import { loiKhongThay, loiQuyen } from '../tien-ich/loi.js';

/** Thông báo trong hệ thống (US-14). */
export class ThongBaoService {
  constructor({ thongBaoRepository, nguoiDungRepository }) {
    this.thongBaoRepository = thongBaoRepository;
    this.nguoiDungRepository = nguoiDungRepository;
  }

  /** Báo cho từng người trong danh sách. Chạy trong giao dịch của service gọi đến. */
  async gui(cacMaNguoiDung, noiDung, ketNoi) {
    for (const maNguoiDung of new Set(cacMaNguoiDung)) {
      await this.thongBaoRepository.them(new ThongBao({ maNguoiDung, noiDung, thoiGian: bayGio() }), ketNoi);
    }
  }

  /** Báo cho mọi cán bộ giữ một vai trò. Có maDonVi thì chỉ báo cho cán bộ của đơn vị đó. */
  async guiTheoVaiTro(vaiTro, noiDung, ketNoi, maDonVi) {
    const cacMa = await this.nguoiDungRepository.maCanBoTheoVaiTro(vaiTro, maDonVi, ketNoi);
    await this.gui(cacMa, noiDung, ketNoi);
  }

  /** Báo cho người sẽ xử lý giấy ở cấp hiện tại. */
  async guiCapDangCho(deTai, noiDung, ketNoi) {
    const vaiTro = deTai.giayDeNghi.vaiTroDangCho();
    if (vaiTro === VAI_TRO.GVHD) await this.gui([deTai.gvhd.maNguoiDung], noiDung, ketNoi);
    else if (vaiTro === VAI_TRO.TRUONG_DON_VI) await this.guiTheoVaiTro(vaiTro, noiDung, ketNoi, deTai.donVi.maDonVi);
    else await this.guiTheoVaiTro(vaiTro ?? VAI_TRO.PHONG_QLDT, noiDung, ketNoi);
  }

  /** Báo kết quả cho học viên và GVHD của đề tài. */
  async guiHocVienVaGvhd(deTai, noiDung, ketNoi) {
    await this.gui([deTai.hocVien.maNguoiDung, deTai.gvhd.maNguoiDung], noiDung, ketNoi);
  }

  async danhSach(nguoiDung) {
    const [thongBao, soChuaDoc] = await Promise.all([
      this.thongBaoRepository.danhSachTheoNguoiDung(nguoiDung.maNguoiDung),
      this.thongBaoRepository.demChuaDoc(nguoiDung.maNguoiDung),
    ]);
    return { soChuaDoc, thongBao };
  }

  async danhDauDaDoc(nguoiDung, maThongBao) {
    const thongBao = await this.thongBaoRepository.timTheoMa(maThongBao);
    if (!thongBao) throw loiKhongThay('Không tìm thấy thông báo.');
    if (thongBao.maNguoiDung !== nguoiDung.maNguoiDung) throw loiQuyen();
    await this.thongBaoRepository.danhDauDaDoc(maThongBao);
  }
}
