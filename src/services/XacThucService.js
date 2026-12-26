import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { cauHinh } from '../cau-hinh.js';
import { GIAY, DAO_DUC, LUAN_VAN, VAI_TRO } from '../hang-so.js';
import { loiDangNhap, loiDuLieu, loiKhongThay, loiQuyen } from '../tien-ich/loi.js';

const THOI_HAN_PHIEN = '8h';
// Dùng khi email không tồn tại: vẫn so mật khẩu với một chuỗi băm giả
// để thời gian trả lời không cho biết email có trong hệ thống hay không.
const BAM_GIA = bcrypt.hashSync('khong-phai-mat-khau-cua-ai', 10);

/** Đăng nhập và phân quyền (US-13). Các service khác gọi lớp này để kiểm tra quyền. */
export class XacThucService {
  constructor({ nguoiDungRepository, deTaiRepository }) {
    this.nguoiDungRepository = nguoiDungRepository;
    this.deTaiRepository = deTaiRepository;
  }

  async dangNhap(email, matKhau) {
    if (!email || typeof matKhau !== 'string' || !matKhau) throw loiDuLieu('Bạn cần nhập email và mật khẩu.');
    const nguoiDung = await this.nguoiDungRepository.timTheoEmail(email);
    const hopLe = nguoiDung ? await nguoiDung.dangNhap(matKhau) : await bcrypt.compare(matKhau, BAM_GIA);
    // Không nói rõ sai email hay sai mật khẩu (US-13).
    if (!nguoiDung || !hopLe) throw loiDangNhap('Thông tin đăng nhập không đúng.');
    const phien = jwt.sign({ ma: nguoiDung.maNguoiDung }, cauHinh.khoaBiMat, { algorithm: 'HS256', expiresIn: THOI_HAN_PHIEN });
    return { nguoiDung, phien };
  }

  /** Đổi phiên trong cookie thành người dùng. Đọc lại cơ sở dữ liệu mỗi lần nên khóa tài khoản có tác dụng ngay. */
  async docPhien(phien) {
    let noiDung;
    try {
      noiDung = jwt.verify(phien ?? '', cauHinh.khoaBiMat, { algorithms: ['HS256'] });
    } catch {
      throw loiDangNhap();
    }
    const nguoiDung = await this.nguoiDungRepository.timTheoMa(noiDung.ma);
    if (!nguoiDung || nguoiDung.trangThai !== 1) throw loiDangNhap();
    return nguoiDung;
  }

  kiemTraVaiTro(nguoiDung, ...cacVaiTro) {
    if (!cacVaiTro.includes(nguoiDung.vaiTro)) throw loiQuyen();
  }

  /** Người không liên quan nhận mã 403 và không biết gì về nội dung đề tài (US-05, TT-04). */
  async kiemTraQuyenXem(nguoiDung, deTai, ketNoi) {
    if (!deTai) throw loiKhongThay('Không tìm thấy đề tài.');
    if (!(await this.deTaiRepository.trongPhamViXem(deTai.maDeTai, nguoiDung, ketNoi))) {
      throw loiQuyen('Bạn không có quyền xem đề tài này.');
    }
  }

  /**
   * Các việc người dùng làm được với đề tài ở trạng thái hiện tại.
   * Giao diện dựa vào danh sách này để hiện nút, còn mỗi API vẫn tự kiểm tra lại.
   */
  hanhDongDuocPhep(nguoiDung, deTai) {
    const { giayDeNghi, hoSoDaoDuc, luanVan } = deTai;
    switch (nguoiDung.vaiTro) {
      case VAI_TRO.HOC_VIEN: {
        const viec = [];
        if (giayDeNghi.suaDuoc()) viec.push('SUA_GIAY');
        if (deTai.duocNopHoSoDaoDuc() && (!hoSoDaoDuc || hoSoDaoDuc.nopDuoc())) viec.push('NOP_DAO_DUC');
        if (deTai.duocNopLuanVan() && (!luanVan || luanVan.nopDuoc())) viec.push('NOP_LUAN_VAN');
        return viec;
      }
      case VAI_TRO.PHONG_QLDT: {
        if (giayDeNghi.trangThai === GIAY.CHO_TIEP_NHAN) return ['TIEP_NHAN_GIAY'];
        return luanVan?.trangThai === LUAN_VAN.CHO_TIEP_NHAN ? ['TIEP_NHAN_LUAN_VAN'] : [];
      }
      case VAI_TRO.THU_KY_HOI_DONG:
        return hoSoDaoDuc?.trangThai === DAO_DUC.CHO_THU_KY ? ['KIEM_TRA_DAO_DUC'] : [];
      case VAI_TRO.HOI_DONG_DAO_DUC:
        return hoSoDaoDuc?.trangThai === DAO_DUC.CHO_QUYET_DINH ? ['QUYET_DINH_DAO_DUC'] : [];
      default: // ba cấp duyệt
        return giayDeNghi.vaiTroDangCho() === nguoiDung.vaiTro ? ['XET_DUYET'] : [];
    }
  }
}
