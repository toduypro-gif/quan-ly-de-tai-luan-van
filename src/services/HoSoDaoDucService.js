import { HoSoDaoDuc } from '../entities/HoSoDaoDuc.js';
import { LichSuXuLy } from '../entities/LichSuXuLy.js';
import { CHUA_NOP, HANH_DONG, KET_QUA_HOI_DONG, KET_QUA_KIEM_TRA, TEP_DAO_DUC, VAI_TRO } from '../hang-so.js';
import { chuoiHoacNull } from '../tien-ich/chuyen-doi.js';
import { bayGio, homNay, laNgayHopLe, ngayViet } from '../tien-ich/dong-ho.js';
import { loiDuLieu, loiTrangThai } from '../tien-ich/loi.js';
import { tenNgan } from './GiayDeNghiService.js';

const HANH_DONG_THEO_KET_QUA = {
  [KET_QUA_HOI_DONG.CHAP_THUAN]: HANH_DONG.HD_CHAP_THUAN,
  [KET_QUA_HOI_DONG.CAN_SUA]: HANH_DONG.HD_CAN_SUA,
  [KET_QUA_HOI_DONG.TU_CHOI]: HANH_DONG.HD_TU_CHOI,
};

/**
 * Bước 3: nộp, kiểm tra và ghi quyết định đạo đức (UC-04, UC-05, UC-06).
 * Luồng này dựa trên giả định GĐ-01 nên được tách riêng, khi có quy trình chính thức thì chỉ sửa ở đây.
 */
export class HoSoDaoDucService {
  constructor({
    deTaiRepository, hoSoDaoDucRepository, tepDinhKemRepository, xacThucService, thongBaoService, khoTepService, giaoDich,
  }) {
    Object.assign(this, {
      deTaiRepository, hoSoDaoDucRepository, tepDinhKemRepository, xacThucService, thongBaoService, khoTepService, giaoDich,
    });
  }

  async xemHoSo(nguoiDung, maDeTai) {
    const deTai = await this.deTaiRepository.timTheoMa(maDeTai);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai);
    return {
      deTai,
      hoSo: deTai.hoSoDaoDuc ?? { trangThai: CHUA_NOP },
      tep: await this.tepDinhKemRepository.danhSachTheoDeTai(maDeTai, TEP_DAO_DUC),
      duocNop: deTai.duocNopHoSoDaoDuc() && (deTai.hoSoDaoDuc?.nopDuoc() ?? true),
    };
  }

  /** Kiểm tra điều kiện trước khi nhận tệp, để học viên biết ngay còn thiếu bước nào (UC-04). */
  async kiemTraDieuKien(nguoiDung, maDeTai, ketNoi) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.HOC_VIEN);
    const deTai = ketNoi
      ? await this.deTaiRepository.timVaKhoa(maDeTai, ketNoi)
      : await this.deTaiRepository.timTheoMa(maDeTai);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai, ketNoi);
    if (!deTai.duocNopHoSoDaoDuc()) {
      throw loiTrangThai('Chưa nộp được hồ sơ đạo đức vì giấy đề nghị chưa được Phòng QLĐT tiếp nhận.');
    }
    if (deTai.hoSoDaoDuc && !deTai.hoSoDaoDuc.nopDuoc()) {
      throw loiTrangThai('Hồ sơ đạo đức đang được xử lý hoặc đã có quyết định nên không nộp lại được.');
    }
    return deTai;
  }

  /** @param {Object} tepTam  các tệp vừa tải lên, khóa là loại tệp */
  async nop(nguoiDung, maDeTai, tepTam) {
    const cacTep = await this.khoTepService.kiemTraTep(tepTam, TEP_DAO_DUC);
    return this.khoTepService.luuCungGiaoDich(maDeTai, cacTep, () => this.giaoDich(async (ketNoi) => {
      const deTai = await this.kiemTraDieuKien(nguoiDung, maDeTai, ketNoi);
      const hoSo = deTai.hoSoDaoDuc ?? new HoSoDaoDuc();
      const truoc = hoSo.trangThai;
      hoSo.nop(bayGio());

      const hanhDong = truoc ? HANH_DONG.NOP_LAI_DAO_DUC : HANH_DONG.NOP_DAO_DUC;
      await this.#luu(deTai, hoSo, nguoiDung, hanhDong, truoc ?? CHUA_NOP, null, ketNoi);
      for (const tep of cacTep) await this.tepDinhKemRepository.them(tep, ketNoi);
      await this.thongBaoService.guiTheoVaiTro(VAI_TRO.THU_KY_HOI_DONG, `Hồ sơ đạo đức ${deTai.maHoSo} của học viên ${deTai.hocVien.hoTen} đang chờ thư ký kiểm tra.`, ketNoi);
      return hoSo;
    }));
  }

  async kiemTra(nguoiDung, maDeTai, ketQua, lyDo) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.THU_KY_HOI_DONG);
    return this.giaoDich(async (ketNoi) => {
      const { deTai, hoSo } = await this.#khoaHoSo(nguoiDung, maDeTai, ketNoi);
      const truoc = hoSo.trangThai;
      const yKien = chuoiHoacNull(lyDo);

      if (ketQua === KET_QUA_KIEM_TRA.DAY_DU) {
        hoSo.xacNhanDayDu();
        await this.#luu(deTai, hoSo, nguoiDung, HANH_DONG.DU_HO_SO, truoc, yKien, ketNoi);
        await this.thongBaoService.guiTheoVaiTro(VAI_TRO.HOI_DONG_DAO_DUC, `Hồ sơ đạo đức ${deTai.maHoSo} đã đầy đủ, đang chờ quyết định của Hội đồng.`, ketNoi);
        await this.thongBaoService.gui([deTai.hocVien.maNguoiDung], `Thư ký đã xác nhận hồ sơ đạo đức ${deTai.maHoSo} đầy đủ và chuyển cho Hội đồng.`, ketNoi);
      } else if (ketQua === KET_QUA_KIEM_TRA.CAN_BO_SUNG) {
        hoSo.yeuCauBoSung(yKien);
        await this.#luu(deTai, hoSo, nguoiDung, HANH_DONG.YEU_CAU_BO_SUNG, truoc, yKien, ketNoi);
        await this.thongBaoService.guiHocVienVaGvhd(deTai, `Hồ sơ đạo đức ${deTai.maHoSo} cần bổ sung: ${yKien}`, ketNoi);
      } else {
        throw loiDuLieu('Bạn cần chọn Hồ sơ đầy đủ hoặc Yêu cầu bổ sung.', { ketQua: 'Chưa chọn kết quả.' });
      }
      return hoSo;
    });
  }

  async ghiQuyetDinh(nguoiDung, maDeTai, { ketQua, lyDo, ngayQuyetDinh }) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.HOI_DONG_DAO_DUC);
    return this.giaoDich(async (ketNoi) => {
      const { deTai, hoSo } = await this.#khoaHoSo(nguoiDung, maDeTai, ketNoi);
      this.#kiemTraQuyetDinh(ketQua, ngayQuyetDinh);
      const truoc = hoSo.trangThai;
      const yKien = chuoiHoacNull(lyDo);
      hoSo.ghiQuyetDinh(ketQua, yKien, ngayQuyetDinh);

      const ghiChu = `Ngày quyết định ${ngayViet(ngayQuyetDinh)}.${yKien ? ` ${yKien}` : ''}`;
      await this.#luu(deTai, hoSo, nguoiDung, HANH_DONG_THEO_KET_QUA[ketQua], truoc, ghiChu, ketNoi);
      await this.thongBaoService.guiHocVienVaGvhd(deTai, this.#noiDungBao(deTai, ketQua, yKien), ketNoi);
      return hoSo;
    });
  }

  #kiemTraQuyetDinh(ketQua, ngayQuyetDinh) {
    const loi = {};
    if (!Object.values(KET_QUA_HOI_DONG).includes(ketQua)) loi.ketQua = 'Chưa chọn kết quả.';
    if (!laNgayHopLe(ngayQuyetDinh)) loi.ngayQuyetDinh = 'Chưa nhập ngày quyết định.';
    else if (ngayQuyetDinh > homNay()) loi.ngayQuyetDinh = 'Ngày quyết định không được sau hôm nay.';
    if (Object.keys(loi).length > 0) throw loiDuLieu('Chưa lưu được quyết định. Bạn cần sửa các mục được đánh dấu.', loi);
  }

  #noiDungBao(deTai, ketQua, yKien) {
    if (ketQua === KET_QUA_HOI_DONG.CHAP_THUAN) return `Hội đồng Đạo đức đã chấp thuận hồ sơ ${deTai.maHoSo}. Sau khi bảo vệ, học viên có thể nộp luận văn.`;
    if (ketQua === KET_QUA_HOI_DONG.CAN_SUA) return `Hội đồng Đạo đức yêu cầu sửa hồ sơ ${deTai.maHoSo}: ${yKien}`;
    return `Hội đồng Đạo đức đã từ chối hồ sơ ${deTai.maHoSo} "${tenNgan(deTai)}". Lý do: ${yKien}`;
  }

  async #khoaHoSo(nguoiDung, maDeTai, ketNoi) {
    const deTai = await this.deTaiRepository.timVaKhoa(maDeTai, ketNoi);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai, ketNoi);
    return { deTai, hoSo: deTai.hoSoDaoDuc };
  }

  async #luu(deTai, hoSo, nguoiDung, hanhDong, trangThaiTruoc, yKien, ketNoi) {
    await this.hoSoDaoDucRepository.luu(deTai.maDeTai, hoSo, new LichSuXuLy({
      maDeTai: deTai.maDeTai,
      maNguoiDung: nguoiDung.maNguoiDung,
      hanhDong,
      trangThaiTruoc,
      trangThaiSau: hoSo.trangThai,
      yKien,
      thoiGian: bayGio(),
    }), ketNoi);
  }
}
