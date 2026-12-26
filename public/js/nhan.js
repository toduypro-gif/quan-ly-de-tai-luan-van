// Chữ hiển thị cho các mã trạng thái. Phải khớp với TEN_TRANG_THAI trong src/hang-so.js
// (kiem-thu/don-vi/giao-dien.test.js kiểm tra việc này).
export const TEN_TRANG_THAI = {
  NHAP: 'Bản nháp',
  CHO_GVHD: 'Chờ GVHD',
  CHO_DON_VI: 'Chờ đơn vị',
  CHO_BAN_GIAM_DOC: 'Chờ Ban Giám đốc',
  CHO_TIEP_NHAN: 'Chờ tiếp nhận',
  DA_TIEP_NHAN: 'Đã tiếp nhận',
  TRA_LAI: 'Bị trả lại',
  CHUA_NOP: 'Chưa nộp',
  CHO_THU_KY: 'Chờ thư ký kiểm tra',
  CHO_QUYET_DINH: 'Chờ quyết định',
  CAN_BO_SUNG: 'Cần bổ sung',
  DA_CHAP_THUAN: 'Đã chấp thuận',
  TU_CHOI: 'Bị từ chối',
};

export const TEN_VAI_TRO = {
  HOC_VIEN: 'Học viên',
  GVHD: 'Giáo viên hướng dẫn',
  TRUONG_DON_VI: 'Trưởng Khoa/giám đốc Trung tâm',
  BAN_GIAM_DOC: 'Ban Giám đốc',
  PHONG_QLDT: 'Phòng QLĐT',
  THU_KY_HOI_DONG: 'Thư ký Hội đồng',
  HOI_DONG_DAO_DUC: 'Hội đồng Đạo đức',
};

const XONG = ['DA_TIEP_NHAN', 'DA_CHAP_THUAN'];
const CAN_SUA = ['TRA_LAI', 'CAN_BO_SUNG', 'TU_CHOI'];
const CHUA_LAM = ['NHAP', 'CHUA_NOP'];

export function kieuNhan(ma) {
  if (XONG.includes(ma)) return 'nhan-xong';
  if (CAN_SUA.includes(ma)) return 'nhan-loi';
  return CHUA_LAM.includes(ma) ? 'nhan-xam' : 'nhan-cho';
}

export function ngay(chuoi) {
  if (!chuoi) return '';
  const [nam, thang, ngayTrongThang] = chuoi.slice(0, 10).split('-');
  return `${ngayTrongThang}/${thang}/${nam}`;
}

export const ngayGio = (chuoi) => (chuoi ? `${ngay(chuoi)} ${chuoi.slice(11, 16)}` : '');

export function dungLuong(soByte) {
  const mb = soByte / 1024 / 1024;
  return mb >= 0.1 ? `${mb.toFixed(1).replace('.', ',')} MB` : `${Math.ceil(soByte / 1024)} KB`;
}
