// Các mã dùng chung. Cột trang_thai, vai_tro, loai_tep... trong cơ sở dữ liệu lưu đúng các mã này,
// còn phần chữ tiếng Việt chỉ dùng để hiển thị.

export const VAI_TRO = Object.freeze({
  HOC_VIEN: 'HOC_VIEN',
  GVHD: 'GVHD',
  TRUONG_DON_VI: 'TRUONG_DON_VI',
  BAN_GIAM_DOC: 'BAN_GIAM_DOC',
  PHONG_QLDT: 'PHONG_QLDT',
  THU_KY_HOI_DONG: 'THU_KY_HOI_DONG',
  HOI_DONG_DAO_DUC: 'HOI_DONG_DAO_DUC',
});

export const TEN_VAI_TRO = Object.freeze({
  HOC_VIEN: 'Học viên',
  GVHD: 'Giáo viên hướng dẫn',
  TRUONG_DON_VI: 'Trưởng Khoa/giám đốc Trung tâm',
  BAN_GIAM_DOC: 'Ban Giám đốc',
  PHONG_QLDT: 'Phòng QLĐT',
  THU_KY_HOI_DONG: 'Thư ký Hội đồng',
  HOI_DONG_DAO_DUC: 'Hội đồng Đạo đức',
});

// ---- Trạng thái theo Bảng 7.3 ----

export const GIAY = Object.freeze({
  NHAP: 'NHAP',
  CHO_GVHD: 'CHO_GVHD',
  CHO_DON_VI: 'CHO_DON_VI',
  CHO_BAN_GIAM_DOC: 'CHO_BAN_GIAM_DOC',
  CHO_TIEP_NHAN: 'CHO_TIEP_NHAN',
  DA_TIEP_NHAN: 'DA_TIEP_NHAN',
  TRA_LAI: 'TRA_LAI',
});

// "Chưa nộp" không được lưu: khi đó bảng ho_so_dao_duc hoặc luan_van chưa có dòng nào.
export const CHUA_NOP = 'CHUA_NOP';

export const DAO_DUC = Object.freeze({
  CHO_THU_KY: 'CHO_THU_KY',
  CHO_QUYET_DINH: 'CHO_QUYET_DINH',
  CAN_BO_SUNG: 'CAN_BO_SUNG',
  DA_CHAP_THUAN: 'DA_CHAP_THUAN',
  TU_CHOI: 'TU_CHOI',
});

export const LUAN_VAN = Object.freeze({
  CHO_TIEP_NHAN: 'CHO_TIEP_NHAN',
  DA_TIEP_NHAN: 'DA_TIEP_NHAN',
  TRA_LAI: 'TRA_LAI',
});

export const TEN_TRANG_THAI = Object.freeze({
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
});

// ---- Kết quả người dùng chọn trên màn hình ----

export const KET_QUA_DUYET = Object.freeze({ CHAP_THUAN: 'CHAP_THUAN', TRA_LAI: 'TRA_LAI' });
export const KET_QUA_KIEM_TRA = Object.freeze({ DAY_DU: 'DAY_DU', CAN_BO_SUNG: 'CAN_BO_SUNG' });
export const KET_QUA_HOI_DONG = Object.freeze({ CHAP_THUAN: 'CHAP_THUAN', CAN_SUA: 'CAN_SUA', TU_CHOI: 'TU_CHOI' });

// ---- Thứ tự ba cấp duyệt (RB-01), cố định trong mã nguồn theo Bảng 7.4 ----

export const CAP_DUYET = Object.freeze({
  CHO_GVHD: { vaiTro: VAI_TRO.GVHD, tiepTheo: GIAY.CHO_DON_VI },
  CHO_DON_VI: { vaiTro: VAI_TRO.TRUONG_DON_VI, tiepTheo: GIAY.CHO_BAN_GIAM_DOC },
  CHO_BAN_GIAM_DOC: { vaiTro: VAI_TRO.BAN_GIAM_DOC, tiepTheo: GIAY.CHO_TIEP_NHAN },
});

// ---- Tên hành động ghi vào cột lich_su_xu_ly.hanh_dong ----

export const HANH_DONG = Object.freeze({
  LAP_NHAP: 'Lập bản nháp giấy đề nghị',
  GUI: 'Gửi giấy đề nghị',
  GUI_LAI: 'Gửi lại giấy đề nghị',
  CHAP_THUAN: 'Chấp thuận giấy đề nghị',
  TRA_LAI: 'Trả lại giấy đề nghị',
  TIEP_NHAN: 'Tiếp nhận giấy đề nghị',
  NOP_DAO_DUC: 'Nộp hồ sơ đạo đức',
  NOP_LAI_DAO_DUC: 'Nộp lại hồ sơ đạo đức',
  DU_HO_SO: 'Xác nhận đủ hồ sơ đạo đức',
  YEU_CAU_BO_SUNG: 'Yêu cầu bổ sung hồ sơ đạo đức',
  HD_CHAP_THUAN: 'Hội đồng chấp thuận',
  HD_CAN_SUA: 'Hội đồng yêu cầu sửa',
  HD_TU_CHOI: 'Hội đồng từ chối',
  NOP_LUAN_VAN: 'Nộp luận văn',
  NOP_LAI_LUAN_VAN: 'Nộp lại luận văn',
  TRA_LAI_LUAN_VAN: 'Trả lại luận văn',
  TIEP_NHAN_LUAN_VAN: 'Tiếp nhận luận văn, lập giấy biên nhận',
});

// ---- Năm nhóm đề tài in sẵn trên BM1 ----

export const NHOM_DE_TAI = Object.freeze({
  CAP_CO_SO: 'Đề tài cấp cơ sở',
  CAP_BO_TINH_QUY: 'Đề tài cấp bộ/ tỉnh/ quỹ khoa học và công nghệ',
  THU_NGHIEM_LAM_SANG: 'Đề tài Thử nghiệm lâm sàng',
  PHUONG_PHAP_MOI: 'Phương pháp mới/kỹ thuật mới',
  KHONG_THUOC_LOAI_TREN: 'Không loại nào phía trên',
});

// ---- Tệp đính kèm. Khóa tenTruong là tên ô chọn tệp trên biểu mẫu tải lên ----

export const LOAI_TEP = Object.freeze({
  DE_CUONG: { tenTruong: 'deCuong', ten: 'Đề cương đã bảo vệ' },
  MINH_CHUNG_DE_CUONG: { tenTruong: 'minhChungDeCuong', ten: 'Minh chứng bảo vệ đề cương' },
  LUAN_VAN: { tenTruong: 'luanVan', ten: 'Luận văn sau chỉnh sửa' },
  MINH_CHUNG_LUAN_VAN: { tenTruong: 'minhChungLuanVan', ten: 'Minh chứng bản sửa được chấp thuận' },
});

export const TEP_DAO_DUC = ['DE_CUONG', 'MINH_CHUNG_DE_CUONG'];
export const TEP_LUAN_VAN = ['LUAN_VAN', 'MINH_CHUNG_LUAN_VAN'];

export const DUNG_LUONG_TOI_DA = 50 * 1024 * 1024;
export const SO_NAM_LUU = 5;
export const SO_DONG_MOT_TRANG = 20;
