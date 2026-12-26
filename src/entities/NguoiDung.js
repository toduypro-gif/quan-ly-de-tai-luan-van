import bcrypt from 'bcryptjs';
import { TEN_VAI_TRO, VAI_TRO } from '../hang-so.js';

/** Thông tin chung của mọi tài khoản. HocVien và CanBo kế thừa lớp này (Hình 7.1). */
export class NguoiDung {
  constructor({ maNguoiDung, hoTen, email, matKhauBam, trangThai }) {
    this.maNguoiDung = maNguoiDung;
    this.hoTen = hoTen;
    this.email = email;
    this.trangThai = trangThai;
    // enumerable: false để mật khẩu đã băm không lọt ra ngoài khi đối tượng được sao chép hoặc đổi sang JSON.
    Object.defineProperty(this, 'matKhauBam', { value: matKhauBam, enumerable: false });
  }

  /** So mật khẩu người dùng gõ với mật khẩu đã băm. Tài khoản bị khóa thì không vào được. */
  async dangNhap(matKhau) {
    const dungMatKhau = await bcrypt.compare(matKhau, this.matKhauBam);
    return dungMatKhau && this.trangThai === 1;
  }

  /** Bản gửi ra giao diện, không bao giờ kèm mật khẩu đã băm. */
  thongTinCongKhai() {
    return {
      maNguoiDung: this.maNguoiDung,
      hoTen: this.hoTen,
      email: this.email,
      vaiTro: this.vaiTro,
      tenVaiTro: TEN_VAI_TRO[this.vaiTro],
    };
  }
}

export class HocVien extends NguoiDung {
  constructor(duLieu) {
    super(duLieu);
    this.vaiTro = VAI_TRO.HOC_VIEN;
    this.khoaHoc = duLieu.khoaHoc;
    this.coSoDaoTao = duLieu.coSoDaoTao;
  }

  thongTinCongKhai() {
    return { ...super.thongTinCongKhai(), khoaHoc: this.khoaHoc, coSoDaoTao: this.coSoDaoTao };
  }
}

export class CanBo extends NguoiDung {
  constructor(duLieu) {
    super(duLieu);
    this.vaiTro = duLieu.vaiTro;
    this.chucVu = duLieu.chucVu;
    this.maDonVi = duLieu.maDonVi;
  }

  thongTinCongKhai() {
    return { ...super.thongTinCongKhai(), chucVu: this.chucVu, maDonVi: this.maDonVi };
  }
}
