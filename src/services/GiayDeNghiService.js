import { DeTai } from '../entities/DeTai.js';
import { GiayDeNghi } from '../entities/GiayDeNghi.js';
import { LichSuXuLy } from '../entities/LichSuXuLy.js';
import { CAP_DUYET, GIAY, HANH_DONG, KET_QUA_DUYET, NHOM_DE_TAI, SO_DONG_MOT_TRANG, TEN_VAI_TRO, TEP_DAO_DUC, TEP_LUAN_VAN, VAI_TRO } from '../hang-so.js';
import { chuoiHoacNull, maHoacNull } from '../tien-ich/chuyen-doi.js';
import { bayGio, laNgayHopLe } from '../tien-ich/dong-ho.js';
import { loiDuLieu, loiQuyen, loiTrangThai } from '../tien-ich/loi.js';

const CAC_VAI_TRO_DUYET = Object.values(CAP_DUYET).map((cap) => cap.vaiTro);
const DO_DAI_TOI_DA = { tenDeTai: 500, khoaHoc: 50, coSoDaoTao: 150, mucTieu: 10000, phuongPhap: 10000, doiTuong: 10000 };

/** Bước 1: lập, gửi, xét duyệt và tiếp nhận giấy đề nghị (UC-01, UC-02, UC-03, UC-09). */
export class GiayDeNghiService {
  constructor({
    deTaiRepository, nguoiDungRepository, donViRepository, lichSuXuLyRepository, tepDinhKemRepository,
    xacThucService, thongBaoService, taiLieuService, giaoDich,
  }) {
    Object.assign(this, {
      deTaiRepository, nguoiDungRepository, donViRepository, lichSuXuLyRepository, tepDinhKemRepository,
      xacThucService, thongBaoService, taiLieuService, giaoDich,
    });
  }

  // ---------- Đọc dữ liệu ----------

  /** Danh sách đề tài theo phạm vi của từng vai trò, chia trang. */
  async danhSach(nguoiDung, { loc, trang }) {
    const soTrangMuonXem = maHoacNull(trang) ?? 1;
    const { tongSo, deTai: cacDeTai } = loc === 'choXuLy'
      ? await this.deTaiRepository.danhSachChoXuLy(nguoiDung, soTrangMuonXem)
      : await this.deTaiRepository.danhSachTheoNguoiDung(nguoiDung, { loc, trang: soTrangMuonXem });
    return {
      tongSo,
      trang: soTrangMuonXem,
      soTrang: Math.max(1, Math.ceil(tongSo / SO_DONG_MOT_TRANG)),
      deTai: cacDeTai.map((deTai) => ({ deTai, hanhDong: this.xacThucService.hanhDongDuocPhep(nguoiDung, deTai) })),
    };
  }

  async xemChiTiet(nguoiDung, maDeTai) {
    const deTai = await this.#timDeTaiXemDuoc(nguoiDung, maDeTai);
    const [lichSu, tep] = await Promise.all([
      this.lichSuXuLyRepository.danhSachTheoDeTai(maDeTai),
      this.tepDinhKemRepository.danhSachTheoDeTai(maDeTai, [...TEP_DAO_DUC, ...TEP_LUAN_VAN]),
    ]);
    return { deTai, lichSu, tep, hanhDong: this.xacThucService.hanhDongDuocPhep(nguoiDung, deTai) };
  }

  /** Danh sách Khoa/Phòng, GVHD và nhóm đề tài để điền vào biểu mẫu. */
  async danhMuc() {
    const [donVi, gvhd] = await Promise.all([
      this.donViRepository.danhSachCoNguoiDuyet(),
      this.nguoiDungRepository.danhSachGvhd(),
    ]);
    return { donVi, gvhd, nhomDeTai: Object.entries(NHOM_DE_TAI).map(([ma, ten]) => ({ ma, ten })) };
  }

  async taiGiayDeNghi(nguoiDung, maDeTai) {
    const deTai = await this.#timDeTaiXemDuoc(nguoiDung, maDeTai);
    return { tenTep: `BM1_${deTai.maHoSo ?? `de-tai-${maDeTai}`}.pdf`, pdf: await this.taiLieuService.taoGiayDeNghi(deTai) };
  }

  // ---------- Học viên ----------

  /** Tạo bản nháp (maDeTai bằng null) hoặc sửa bản nháp, giấy bị trả lại. Được phép thiếu mục. */
  async luuNhap(nguoiDung, maDeTai, duLieu) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.HOC_VIEN);
    return this.giaoDich(async (ketNoi) => {
      let deTai;
      let lichSu = null;
      if (maDeTai) {
        deTai = await this.#khoaDeTai(nguoiDung, maDeTai, ketNoi);
        if (!deTai.giayDeNghi.suaDuoc()) throw loiTrangThai('Giấy đang được xử lý hoặc đã tiếp nhận nên không sửa được nội dung.');
      } else {
        const { maNguoiDung, hoTen, khoaHoc, coSoDaoTao } = nguoiDung;
        deTai = new DeTai({ hocVien: { maNguoiDung, hoTen, khoaHoc, coSoDaoTao }, giayDeNghi: new GiayDeNghi() });
        lichSu = new LichSuXuLy({
          maNguoiDung: nguoiDung.maNguoiDung, hanhDong: HANH_DONG.LAP_NHAP, trangThaiSau: GIAY.NHAP, thoiGian: bayGio(),
        });
      }
      await this.#ganNoiDung(deTai, duLieu, ketNoi);
      await this.deTaiRepository.luu(deTai, lichSu, ketNoi);
      return deTai;
    });
  }

  /** Gửi lần đầu hoặc gửi lại sau khi bị trả, luôn bắt đầu từ GVHD (GĐ-02). */
  async gui(nguoiDung, maDeTai) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.HOC_VIEN);
    return this.giaoDich(async (ketNoi) => {
      const deTai = await this.#khoaDeTai(nguoiDung, maDeTai, ketNoi);
      const truoc = deTai.giayDeNghi.trangThai;
      if (deTai.giayDeNghi.suaDuoc()) {
        const loi = deTai.kiemTraHopLe();
        if (Object.keys(loi).length > 0) throw loiDuLieu('Giấy chưa gửi được. Bạn cần sửa các mục được đánh dấu.', loi);
        await this.#kiemTraNguoiDuyet(deTai, ketNoi);
      }
      deTai.giayDeNghi.gui(bayGio());

      const hanhDong = deTai.giayDeNghi.lanGui === 1 ? HANH_DONG.GUI : HANH_DONG.GUI_LAI;
      await this.#luuVoiLichSu(deTai, nguoiDung, hanhDong, truoc, null, ketNoi);
      await this.thongBaoService.guiCapDangCho(deTai, `Giấy đề nghị "${tenNgan(deTai)}" của học viên ${deTai.hocVien.hoTen} đang chờ bạn xét duyệt.`, ketNoi);
      return deTai;
    });
  }

  // ---------- Ba cấp duyệt ----------

  async xetDuyet(nguoiDung, maDeTai, ketQua, lyDo) {
    return this.giaoDich(async (ketNoi) => {
      const deTai = await this.#khoaDeTai(nguoiDung, maDeTai, ketNoi);
      this.kiemTraQuyen(nguoiDung);
      const truoc = deTai.giayDeNghi.trangThai;
      const yKien = chuoiHoacNull(lyDo);
      const nguoiDuyet = TEN_VAI_TRO[nguoiDung.vaiTro];

      if (ketQua === KET_QUA_DUYET.CHAP_THUAN) {
        deTai.giayDeNghi.chapThuan(nguoiDung);
        await this.#luuVoiLichSu(deTai, nguoiDung, HANH_DONG.CHAP_THUAN, truoc, yKien, ketNoi);
        await this.#baoSauKhiChapThuan(deTai, nguoiDuyet, ketNoi);
      } else if (ketQua === KET_QUA_DUYET.TRA_LAI) {
        deTai.giayDeNghi.traLai(nguoiDung, yKien);
        await this.#luuVoiLichSu(deTai, nguoiDung, HANH_DONG.TRA_LAI, truoc, yKien, ketNoi);
        await this.thongBaoService.guiHocVienVaGvhd(deTai, `${nguoiDuyet} đã trả lại giấy đề nghị "${tenNgan(deTai)}". Lý do: ${yKien}`, ketNoi);
      } else {
        throw loiDuLieu('Bạn cần chọn Chấp thuận hoặc Trả lại.', { ketQua: 'Chưa chọn kết quả.' });
      }
      return deTai;
    });
  }

  /** Chỉ ba vai trò duyệt được dùng chức năng này. Giấy có đúng cấp hay không do GiayDeNghi kiểm tra. */
  kiemTraQuyen(nguoiDung) {
    if (!CAC_VAI_TRO_DUYET.includes(nguoiDung.vaiTro)) throw loiQuyen('Chỉ người duyệt mới được chấp thuận hoặc trả lại giấy đề nghị.');
  }

  // ---------- Phòng QLĐT ----------

  /** Tiếp nhận bản gốc, cấp mã hồ sơ và khóa nội dung. */
  async tiepNhan(nguoiDung, maDeTai) {
    this.xacThucService.kiemTraVaiTro(nguoiDung, VAI_TRO.PHONG_QLDT);
    return this.giaoDich(async (ketNoi) => {
      const deTai = await this.#khoaDeTai(nguoiDung, maDeTai, ketNoi);
      const truoc = deTai.giayDeNghi.trangThai;
      const thoiGian = bayGio();
      deTai.giayDeNghi.tiepNhan(thoiGian);

      const nam = thoiGian.slice(0, 4);
      const so = (await this.deTaiRepository.soHoSoLonNhat(nam, ketNoi)) + 1;
      deTai.maHoSo = `HS-${nam}-${String(so).padStart(3, '0')}`;

      await this.#luuVoiLichSu(deTai, nguoiDung, HANH_DONG.TIEP_NHAN, truoc, null, ketNoi);
      await this.thongBaoService.guiHocVienVaGvhd(deTai, `Phòng QLĐT đã tiếp nhận giấy đề nghị "${tenNgan(deTai)}", mã hồ sơ ${deTai.maHoSo}. Học viên có thể nộp hồ sơ đạo đức.`, ketNoi);
      return deTai;
    }, 'cap_ma_ho_so'); // hai nhân viên tiếp nhận cùng lúc thì lần lượt lấy số, không trùng mã
  }

  // ---------- Hàm dùng nội bộ ----------

  async #timDeTaiXemDuoc(nguoiDung, maDeTai) {
    const deTai = await this.deTaiRepository.timTheoMa(maDeTai);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai);
    return deTai;
  }

  async #khoaDeTai(nguoiDung, maDeTai, ketNoi) {
    const deTai = await this.deTaiRepository.timVaKhoa(maDeTai, ketNoi);
    await this.xacThucService.kiemTraQuyenXem(nguoiDung, deTai, ketNoi);
    return deTai;
  }

  async #luuVoiLichSu(deTai, nguoiDung, hanhDong, trangThaiTruoc, yKien, ketNoi) {
    await this.deTaiRepository.luu(deTai, new LichSuXuLy({
      maNguoiDung: nguoiDung.maNguoiDung,
      hanhDong,
      trangThaiTruoc,
      trangThaiSau: deTai.giayDeNghi.trangThai,
      yKien,
      thoiGian: bayGio(),
    }), ketNoi);
  }

  async #baoSauKhiChapThuan(deTai, nguoiDuyet, ketNoi) {
    const ten = tenNgan(deTai);
    if (deTai.giayDeNghi.trangThai === GIAY.CHO_TIEP_NHAN) {
      await this.thongBaoService.guiCapDangCho(deTai, `Giấy đề nghị "${ten}" đã đủ ba cấp chấp thuận, đang chờ Phòng QLĐT tiếp nhận bản gốc.`, ketNoi);
      await this.thongBaoService.guiHocVienVaGvhd(deTai, `Giấy đề nghị "${ten}" đã đủ ba cấp chấp thuận. Học viên in giấy, lấy chữ ký tay và nộp bản gốc cho Phòng QLĐT.`, ketNoi);
      return;
    }
    await this.thongBaoService.guiCapDangCho(deTai, `Giấy đề nghị "${ten}" của học viên ${deTai.hocVien.hoTen} đang chờ bạn xét duyệt.`, ketNoi);
    await this.thongBaoService.gui([deTai.hocVien.maNguoiDung], `${nguoiDuyet} đã chấp thuận giấy đề nghị "${ten}".`, ketNoi);
  }

  /** Chép dữ liệu từ biểu mẫu vào đề tài. Chỉ báo lỗi khi giá trị sai, còn thiếu mục thì vẫn cho lưu nháp. */
  async #ganNoiDung(deTai, duLieu, ketNoi) {
    const loi = {};
    const docChuoi = (truong) => {
      const giaTri = chuoiHoacNull(duLieu[truong]);
      if (giaTri && giaTri.length > DO_DAI_TOI_DA[truong]) loi[truong] = `Tối đa ${DO_DAI_TOI_DA[truong]} ký tự.`;
      return giaTri;
    };
    const docNgay = (truong) => {
      const giaTri = chuoiHoacNull(duLieu[truong]);
      if (giaTri && !laNgayHopLe(giaTri)) loi[truong] = 'Ngày không hợp lệ.';
      return giaTri;
    };

    deTai.tenDeTai = docChuoi('tenDeTai');
    deTai.mucTieu = docChuoi('mucTieu');
    deTai.phuongPhap = docChuoi('phuongPhap');
    deTai.doiTuong = docChuoi('doiTuong');
    deTai.ngayBatDau = docNgay('ngayBatDau');
    deTai.ngayKetThuc = docNgay('ngayKetThuc');
    const khoaHoc = docChuoi('khoaHoc');
    const coSoDaoTao = docChuoi('coSoDaoTao');

    const { donVi, gvhd } = await this.#chonTuDanhMuc(duLieu, loi, ketNoi);
    deTai.donVi = donVi;
    deTai.gvhd = gvhd;

    // Mục nhóm đề tài chỉ dùng khi bệnh viện không chủ trì hoặc phối hợp (US-01).
    deTai.bvChuTri = duLieu.bvChuTri === true || duLieu.bvChuTri === 1 ? 1 : 0;
    deTai.nhomDeTai = deTai.bvChuTri ? null : chuoiHoacNull(duLieu.nhomDeTai);
    if (deTai.nhomDeTai && !Object.hasOwn(NHOM_DE_TAI, deTai.nhomDeTai)) loi.nhomDeTai = 'Nhóm đề tài không có trong mẫu BM1.';

    if (Object.keys(loi).length > 0) throw loiDuLieu('Có mục chưa đúng. Bạn kiểm tra lại các mục được đánh dấu.', loi);

    await this.#luuKhoaHocVaTruong(deTai.hocVien, khoaHoc, coSoDaoTao, ketNoi);
  }

  async #chonTuDanhMuc(duLieu, loi, ketNoi) {
    const maDonVi = maHoacNull(duLieu.maDonVi);
    const maGvhd = maHoacNull(duLieu.maGvhd);
    const donVi = maDonVi && (await this.donViRepository.danhSachCoNguoiDuyet(ketNoi)).find((dv) => dv.maDonVi === maDonVi);
    const gvhd = maGvhd && (await this.nguoiDungRepository.danhSachGvhd(ketNoi)).find((gv) => gv.maNguoiDung === maGvhd);
    if (maDonVi && !donVi) loi.maDonVi = 'Khoa/Phòng này không có trong danh sách.';
    if (maGvhd && !gvhd) loi.maGvhd = 'Giáo viên hướng dẫn này không có trong danh sách.';
    return { donVi: donVi || null, gvhd: gvhd || null };
  }

  /** Lúc gửi thì kiểm tra lại, vì tài khoản người duyệt có thể đã bị khóa sau khi lưu nháp. */
  async #kiemTraNguoiDuyet(deTai, ketNoi) {
    const loi = {};
    await this.#chonTuDanhMuc({ maDonVi: deTai.donVi.maDonVi, maGvhd: deTai.gvhd.maNguoiDung }, loi, ketNoi);
    if (Object.keys(loi).length > 0) throw loiDuLieu('Giấy chưa gửi được. Bạn cần chọn lại người duyệt.', loi);
  }

  /**
   * Khóa học và trường nằm ở bảng hoc_vien nên dùng chung cho mọi giấy của học viên.
   * Khi đã có giấy khác được gửi đi thì không cho đổi, để nội dung giấy đó không bị thay theo (US-04).
   */
  async #luuKhoaHocVaTruong(hocVien, khoaHoc, coSoDaoTao, ketNoi) {
    if (khoaHoc === hocVien.khoaHoc && coSoDaoTao === hocVien.coSoDaoTao) return;
    if (await this.deTaiRepository.coGiayDaKhoa(hocVien.maNguoiDung, ketNoi)) {
      throw loiTrangThai('Khóa học và trường đang được dùng trong một giấy đề nghị khác đã gửi nên không đổi được.');
    }
    hocVien.khoaHoc = khoaHoc;
    hocVien.coSoDaoTao = coSoDaoTao;
    await this.nguoiDungRepository.luuThongTinHocVien(hocVien, ketNoi);
  }
}

/** Tên đề tài dài tối đa 500 ký tự nên rút ngắn khi đưa vào thông báo. */
export function tenNgan(deTai) {
  const ten = deTai.tenHienThi();
  return ten.length > 120 ? `${ten.slice(0, 117)}...` : ten;
}
