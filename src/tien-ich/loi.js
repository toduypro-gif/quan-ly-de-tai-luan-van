// Lỗi nghiệp vụ. Service ném ra, middleware xu-ly-loi.js đổi thành mã HTTP theo phụ lục B.

export class LoiNghiepVu extends Error {
  /**
   * @param {number} maHttp
   * @param {string} thongBao  câu hiện cho người dùng
   * @param {Object<string,string>} [truongLoi]  lỗi của từng ô trên biểu mẫu
   */
  constructor(maHttp, thongBao, truongLoi) {
    super(thongBao);
    this.maHttp = maHttp;
    this.truongLoi = truongLoi;
  }
}

/** 400: dữ liệu gửi lên sai hoặc thiếu. */
export const loiDuLieu = (thongBao, truongLoi) => new LoiNghiepVu(400, thongBao, truongLoi);
/** 401: chưa đăng nhập hoặc sai thông tin đăng nhập. */
export const loiDangNhap = (thongBao = 'Bạn cần đăng nhập để tiếp tục.') => new LoiNghiepVu(401, thongBao);
/** 403: đã đăng nhập nhưng không có quyền. */
export const loiQuyen = (thongBao = 'Bạn không có quyền thực hiện thao tác này.') => new LoiNghiepVu(403, thongBao);
/** 404: không có dữ liệu. */
export const loiKhongThay = (thongBao = 'Không tìm thấy dữ liệu.') => new LoiNghiepVu(404, thongBao);
/** 409: đúng quyền nhưng hồ sơ không ở trạng thái cho phép. */
export const loiTrangThai = (thongBao) => new LoiNghiepVu(409, thongBao);
