import { GiayBienNhan } from '../entities/GiayBienNhan.js';
import { LichSuXuLy } from '../entities/LichSuXuLy.js';
import { LuanVan } from '../entities/LuanVan.js';
import { CHUA_NOP, DAO_DUC, HANH_DONG, TEP_LUAN_VAN, VAI_TRO } from '../hang-so.js';
import { chuoiHoacNull } from '../tien-ich/chuyen-doi.js';
import { bayGio, congNamLuu, homNay, ngayViet } from '../tien-ich/dong-ho.js';
import { loiKhongThay, loiTrangThai } from '../tien-ich/loi.js';

/** Bước 6: nộp, tiếp nhận luận văn và lập giấy biên nhận (UC-07, UC-08). */
export class LuanVanService {
  constructor({
    deTaiRepository, luanVanRepository, tepDinhKemRepository, xacThucService, thongBaoService, khoTepService, taiLieuService, giaoDich,
  }) {
    Object.assign(this, {
      deTaiRepository, luanVanRepository, tepDinhKemRepository, xacThucService, thongBaoService, khoTepService, taiLieuService, giaoDich,
    });
  }

  async xemLuanVan(nguoiDung, maDeTai) {
    const deTai = await this.deTaiRepository.timTheoMa(maDeTai);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai);
    return {
      deTai,
      luanVan: deTai.luanVan ?? { trangThai: CHUA_NOP },
      giayBienNhan: deTai.giayBienNhan,
      tep: await this.tepDinhKemRepository.danhSachTheoDeTai(maDeTai, TEP_LUAN_VAN),
      duocNop: deTai.duocNopLuanVan() && (deTai.luanVan?.nopDuoc() ?? true),
    };
  }

  /** Đề tài chưa được chấp thuận hoặc bị từ chối thì không đi tiếp được (MT-03). */
  async kiemTraDieuKien(nguoiDung, maDeTai, ketNoi) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.HOC_VIEN);
    const deTai = ketNoi
      ? await this.deTaiRepository.timVaKhoa(maDeTai, ketNoi)
      : await this.deTaiRepository.timTheoMa(maDeTai);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai, ketNoi);
    if (!deTai.duocNopLuanVan()) {
      throw loiTrangThai(deTai.hoSoDaoDuc?.trangThai === DAO_DUC.TU_CHOI
        ? 'Không nộp được luận văn vì Hội đồng Đạo đức đã từ chối đề tài.'
        : 'Chưa nộp được luận văn vì đề tài chưa được Hội đồng Đạo đức chấp thuận.');
    }
    if (deTai.luanVan && !deTai.luanVan.nopDuoc()) {
      throw loiTrangThai('Luận văn đang chờ tiếp nhận hoặc đã được tiếp nhận nên không nộp lại được.');
    }
    return deTai;
  }

  /** @param {Object} tepTam  các tệp vừa tải lên, khóa là loại tệp */
  async nop(nguoiDung, maDeTai, tepTam) {
    const cacTep = await this.khoTepService.kiemTraTep(tepTam, TEP_LUAN_VAN);
    return this.khoTepService.luuCungGiaoDich(maDeTai, cacTep, () => this.giaoDich(async (ketNoi) => {
      const deTai = await this.kiemTraDieuKien(nguoiDung, maDeTai, ketNoi);
      const luanVan = deTai.luanVan ?? new LuanVan();
      const truoc = luanVan.trangThai;
      luanVan.nop(bayGio());

      const hanhDong = truoc ? HANH_DONG.NOP_LAI_LUAN_VAN : HANH_DONG.NOP_LUAN_VAN;
      await this.#luu(deTai, luanVan, null, nguoiDung, hanhDong, truoc ?? CHUA_NOP, null, ketNoi);
      for (const tep of cacTep) await this.tepDinhKemRepository.them(tep, ketNoi);
      await this.thongBaoService.guiTheoVaiTro(VAI_TRO.PHONG_QLDT, `Luận văn của hồ sơ ${deTai.maHoSo}, học viên ${deTai.hocVien.hoTen}, đang chờ tiếp nhận.`, ketNoi);
      return luanVan;
    }));
  }

  /**
   * Tiếp nhận luận văn và lập giấy biên nhận trong cùng một giao dịch, để không xảy ra
   * trường hợp luận văn đã tiếp nhận mà không có giấy biên nhận (UC-08).
   */
  async tiepNhan(nguoiDung, maDeTai, { daNhanTep, daNhanBanIn }) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.PHONG_QLDT);
    return this.giaoDich(async (ketNoi) => {
      const { deTai, luanVan } = await this.#khoaLuanVan(nguoiDung, maDeTai, ketNoi);
      const truoc = luanVan.trangThai;
      const ngayTiepNhan = homNay();
      luanVan.tiepNhan(
        { daNhanTep: daNhanTep === true, daNhanBanIn: daNhanBanIn === true },
        ngayTiepNhan,
        this.tinhHanLuu(ngayTiepNhan),
      );

      const so = (await this.luanVanRepository.soBienNhanLonNhat(ketNoi)) + 1;
      const giayBienNhan = new GiayBienNhan({
        soBienNhan: `${String(so).padStart(3, '0')}/GBN-TTHL`, ngayLap: ngayTiepNhan, nguoiTiepNhan: nguoiDung,
      });
      const ghiChu = `Đã nhận đủ tệp và 01 cuốn bản in. Giấy biên nhận số ${giayBienNhan.soBienNhan}.`;
      await this.#luu(deTai, luanVan, giayBienNhan, nguoiDung, HANH_DONG.TIEP_NHAN_LUAN_VAN, truoc, ghiChu, ketNoi);
      await this.thongBaoService.guiHocVienVaGvhd(deTai, `Phòng QLĐT đã tiếp nhận luận văn của hồ sơ ${deTai.maHoSo}. Giấy biên nhận số ${giayBienNhan.soBienNhan}, hạn lưu đến ${ngayViet(luanVan.hanLuu)}.`, ketNoi);
      return { luanVan, giayBienNhan };
    }, 'cap_so_bien_nhan'); // lần lượt lấy số để không trùng số biên nhận
  }

  async traLai(nguoiDung, maDeTai, lyDo) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.PHONG_QLDT);
    return this.giaoDich(async (ketNoi) => {
      const { deTai, luanVan } = await this.#khoaLuanVan(nguoiDung, maDeTai, ketNoi);
      const truoc = luanVan.trangThai;
      const yKien = chuoiHoacNull(lyDo);
      luanVan.traLai(yKien);
      await this.#luu(deTai, luanVan, null, nguoiDung, HANH_DONG.TRA_LAI_LUAN_VAN, truoc, yKien, ketNoi);
      await this.thongBaoService.guiHocVienVaGvhd(deTai, `Phòng QLĐT đã trả lại luận văn của hồ sơ ${deTai.maHoSo}. Lý do: ${yKien}`, ketNoi);
      return luanVan;
    });
  }

  /** Hạn lưu bằng ngày tiếp nhận cộng 5 năm (GĐ-07). */
  tinhHanLuu(ngayTiepNhan) {
    return congNamLuu(ngayTiepNhan);
  }

  /** Giấy biên nhận chỉ học viên và Phòng QLĐT tải được (Bảng B.1). */
  async taiBienNhan(nguoiDung, maDeTai) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.HOC_VIEN, VAI_TRO.PHONG_QLDT);
    const deTai = await this.deTaiRepository.timTheoMa(maDeTai);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai);
    if (!deTai.giayBienNhan) throw loiKhongThay('Đề tài này chưa có giấy biên nhận.');
    return { tenTep: `BM2_${deTai.maHoSo}.pdf`, pdf: await this.taiLieuService.taoGiayBienNhan(deTai) };
  }

  async #khoaLuanVan(nguoiDung, maDeTai, ketNoi) {
    const deTai = await this.deTaiRepository.timVaKhoa(maDeTai, ketNoi);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai, ketNoi);
    return { deTai, luanVan: deTai.luanVan ?? new LuanVan() };
  }

  async #luu(deTai, luanVan, giayBienNhan, nguoiDung, hanhDong, trangThaiTruoc, yKien, ketNoi) {
    await this.luanVanRepository.luu(deTai.maDeTai, luanVan, giayBienNhan, new LichSuXuLy({
      maDeTai: deTai.maDeTai,
      maNguoiDung: nguoiDung.maNguoiDung,
      hanhDong,
      trangThaiTruoc,
      trangThaiSau: luanVan.trangThai,
      yKien,
      thoiGian: bayGio(),
    }), ketNoi);
  }
}
