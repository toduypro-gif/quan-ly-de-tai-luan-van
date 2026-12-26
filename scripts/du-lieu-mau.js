// Dữ liệu mẫu để chạy thử. Mọi tên người, email và đề tài đều là giả (RB-04).
// Mỗi đề tài dừng ở một trạng thái khác nhau để thử được từng ca kiểm thử trong phụ lục A.
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cauHinh, THU_MUC_GOC } from '../src/cau-hinh.js';
import { DAO_DUC, GIAY, HANH_DONG, LUAN_VAN, VAI_TRO } from '../src/hang-so.js';

const DON_VI = {
  HOI_SUC: 'Khoa Hồi sức tích cực',
  TIM_MACH: 'Khoa Tim mạch',
  SO_SINH: 'Trung tâm Sơ sinh',
  QLDT: 'Phòng Quản lý đào tạo',
};

const NGUOI_DUNG = [
  { ma: 'minhAnh', email: 'hv.minhanh@demo.vn', hoTen: 'Nguyễn Minh Anh', vaiTro: VAI_TRO.HOC_VIEN, khoaHoc: 'Cao học K32', coSoDaoTao: 'Trường Đại học Y mẫu A' },
  { ma: 'haiLong', email: 'hv.hailong@demo.vn', hoTen: 'Trần Hải Long', vaiTro: VAI_TRO.HOC_VIEN, khoaHoc: 'Bác sĩ nội trú K48', coSoDaoTao: 'Trường Đại học Y mẫu A' },
  { ma: 'thuyLinh', email: 'hv.thuylinh@demo.vn', hoTen: 'Lý Thùy Linh', vaiTro: VAI_TRO.HOC_VIEN, khoaHoc: 'Chuyên khoa II K15', coSoDaoTao: 'Trường Đại học Y mẫu B' },
  { ma: 'gvHung', email: 'gvhd.hung@demo.vn', hoTen: 'Lê Văn Hùng', vaiTro: VAI_TRO.GVHD, donVi: 'HOI_SUC', chucVu: 'Bác sĩ, giảng viên kiêm nhiệm' },
  { ma: 'gvMai', email: 'gvhd.mai@demo.vn', hoTen: 'Cao Tuyết Mai', vaiTro: VAI_TRO.GVHD, donVi: null, chucVu: 'Giảng viên ngoài bệnh viện' },
  { ma: 'tkHa', email: 'tk.ha@demo.vn', hoTen: 'Phạm Thu Hà', vaiTro: VAI_TRO.TRUONG_DON_VI, donVi: 'HOI_SUC', chucVu: 'Trưởng khoa Hồi sức tích cực' },
  { ma: 'tkKhoa', email: 'tk.khoa@demo.vn', hoTen: 'Vũ Đình Khoa', vaiTro: VAI_TRO.TRUONG_DON_VI, donVi: 'TIM_MACH', chucVu: 'Trưởng khoa Tim mạch' },
  { ma: 'tkYen', email: 'tk.yen@demo.vn', hoTen: 'Hồ Hải Yến', vaiTro: VAI_TRO.TRUONG_DON_VI, donVi: 'SO_SINH', chucVu: 'Giám đốc Trung tâm Sơ sinh' },
  { ma: 'bgdDat', email: 'bgd.dat@demo.vn', hoTen: 'Vương Quốc Đạt', vaiTro: VAI_TRO.BAN_GIAM_DOC, donVi: null, chucVu: 'Phó Giám đốc' },
  { ma: 'qldtThao', email: 'qldt.thao@demo.vn', hoTen: 'Đinh Phương Thảo', vaiTro: VAI_TRO.PHONG_QLDT, donVi: 'QLDT', chucVu: 'Nhân viên - Phòng Quản lý đào tạo' },
  { ma: 'tkyHuong', email: 'tky.huong@demo.vn', hoTen: 'Đỗ Lan Hương', vaiTro: VAI_TRO.THU_KY_HOI_DONG, donVi: null, chucVu: 'Thư ký Hội đồng Đạo đức' },
  { ma: 'hdddBao', email: 'hddd.bao@demo.vn', hoTen: 'Hoàng Quốc Bảo', vaiTro: VAI_TRO.HOI_DONG_DAO_DUC, donVi: null, chucVu: 'Đại diện Hội đồng Đạo đức' },
];

// den: đề tài đã đi đến bước nào. ngay: ngày bắt đầu của chuỗi lịch sử, mỗi bước sau cách vài ngày.
const DE_TAI = [
  {
    hocVien: 'thuyLinh', gvhd: 'gvHung', donVi: 'HOI_SUC', maHoSo: 'HS-2020-042', ngay: '2020-01-06', den: 'LUU_TRU',
    ngayTiepNhanLuanVan: '2020-06-15', hanLuu: '2025-06-15', soBienNhan: '042/GBN-TTHL', bvChuTri: 1,
    ten: 'Khảo sát thời gian thở máy ở trẻ viêm phổi nặng (dữ liệu giả)', doiTuong: 'Trẻ từ 2 tháng đến 5 tuổi (dữ liệu giả).',
  },
  {
    hocVien: 'haiLong', gvhd: 'gvMai', donVi: 'TIM_MACH', maHoSo: 'HS-2025-031', ngay: '2025-03-03', den: 'LUU_TRU',
    ngayTiepNhanLuanVan: '2025-11-20', hanLuu: '2030-11-20', soBienNhan: '119/GBN-TTHL', bvChuTri: 0, nhom: 'CAP_CO_SO',
    ten: 'Theo dõi huyết áp sau phẫu thuật tim bẩm sinh ở trẻ em (dữ liệu giả)', doiTuong: 'Trẻ dưới 6 tuổi sau phẫu thuật (dữ liệu giả).',
  },
  {
    hocVien: 'thuyLinh', gvhd: 'gvMai', donVi: 'SO_SINH', maHoSo: 'HS-2026-010', ngay: '2026-10-05', den: 'CHO_THU_KY', bvChuTri: 0, nhom: 'KHONG_THUOC_LOAI_TREN',
    ten: 'Nhận xét tình trạng dinh dưỡng của trẻ sinh non trong tháng đầu (dữ liệu giả)', doiTuong: 'Trẻ sinh non dưới 34 tuần (dữ liệu giả).',
  },
  {
    hocVien: 'thuyLinh', gvhd: 'gvHung', donVi: 'HOI_SUC', maHoSo: 'HS-2026-011', ngay: '2026-03-02', den: 'LUAN_VAN_CHO_NHAN', bvChuTri: 1,
    ten: 'Đánh giá thang điểm tiên lượng nặng ở trẻ sốc nhiễm khuẩn (dữ liệu giả)', doiTuong: 'Trẻ từ 1 tháng đến 15 tuổi (dữ liệu giả).',
  },
  {
    hocVien: 'minhAnh', gvhd: 'gvHung', donVi: 'HOI_SUC', maHoSo: 'HS-2026-012', ngay: '2026-08-03', den: 'BI_TU_CHOI', bvChuTri: 0, nhom: 'THU_NGHIEM_LAM_SANG',
    ten: 'Thử nghiệm phác đồ an thần mới ở trẻ thở máy (dữ liệu giả)', doiTuong: 'Trẻ thở máy trên 48 giờ (dữ liệu giả).',
  },
  {
    hocVien: 'minhAnh', gvhd: 'gvHung', donVi: 'HOI_SUC', maHoSo: 'HS-2026-013', ngay: '2026-08-17', den: 'DA_CHAP_THUAN', bvChuTri: 1,
    ten: 'Kết quả thông khí không xâm nhập ở trẻ suy hô hấp cấp (dữ liệu giả)', doiTuong: 'Trẻ suy hô hấp cấp nhập khoa (dữ liệu giả).',
  },
  {
    hocVien: 'haiLong', gvhd: 'gvMai', donVi: 'TIM_MACH', maHoSo: 'HS-2026-014', ngay: '2026-10-12', den: 'CHO_QUYET_DINH', bvChuTri: 0, nhom: 'PHUONG_PHAP_MOI',
    ten: 'Ứng dụng siêu âm tim tại giường trong theo dõi suy tim ở trẻ em (dữ liệu giả)', doiTuong: 'Trẻ suy tim điều trị nội trú (dữ liệu giả).',
  },
  {
    hocVien: 'haiLong', gvhd: 'gvHung', donVi: 'HOI_SUC', ngay: '2026-12-02', den: 'CHO_TIEP_NHAN', bvChuTri: 0, nhom: 'CAP_CO_SO',
    ten: 'Tuân thủ quy trình rửa tay của người chăm sóc tại khoa Hồi sức (dữ liệu giả)', doiTuong: 'Người chăm sóc trẻ nằm viện (dữ liệu giả).',
  },
  {
    hocVien: 'minhAnh', gvhd: 'gvHung', donVi: 'HOI_SUC', ngay: '2026-12-18', den: 'CHO_GVHD', bvChuTri: 1,
    ten: 'Đặc điểm lâm sàng của trẻ viêm tiểu phế quản nặng (dữ liệu giả)', doiTuong: 'Trẻ dưới 24 tháng tuổi (dữ liệu giả).',
  },
  {
    hocVien: 'thuyLinh', gvhd: 'gvMai', donVi: 'TIM_MACH', ngay: '2026-12-10', den: 'BI_TRA_LAI', bvChuTri: 1,
    ten: 'Chất lượng giấc ngủ của trẻ sau phẫu thuật tim (dữ liệu giả)', doiTuong: 'Trẻ từ 3 đến 10 tuổi (dữ liệu giả).',
  },
  { hocVien: 'haiLong', ngay: '2026-12-21', den: 'NHAP', bvChuTri: 0, ten: null, doiTuong: null },
];

const TEP_MAU = {
  DE_CUONG: 'de-cuong-mau.pdf',
  MINH_CHUNG_DE_CUONG: 'minh-chung-de-cuong-mau.pdf',
  LUAN_VAN: 'luan-van-mau.pdf',
  MINH_CHUNG_LUAN_VAN: 'minh-chung-luan-van-mau.pdf',
};

/** '2026-12-18' cộng thêm số ngày, trả về '2026-12-20 09:15:00'. */
function moc(ngay, them, gio = '09:15:00') {
  const d = new Date(`${ngay}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + them);
  return `${d.toISOString().slice(0, 10)} ${gio}`;
}

export async function napDuLieuMau(ketNoi, matKhauMau) {
  const them = async (bang, dong) => (await ketNoi.query('INSERT INTO ?? SET ?', [bang, dong]))[0].insertId;

  const maDonVi = {};
  for (const [ma, ten] of Object.entries(DON_VI)) maDonVi[ma] = await them('don_vi', { ten_don_vi: ten });

  const nguoi = {};
  const matKhauBam = await bcrypt.hash(matKhauMau, 10);
  for (const nd of NGUOI_DUNG) {
    const id = await them('nguoi_dung', { ho_ten: nd.hoTen, email: nd.email, mat_khau_bam: matKhauBam, trang_thai: 1 });
    nguoi[nd.ma] = id;
    if (nd.vaiTro === VAI_TRO.HOC_VIEN) {
      await them('hoc_vien', { ma_nguoi_dung: id, khoa_hoc: nd.khoaHoc, co_so_dao_tao: nd.coSoDaoTao });
    } else {
      await them('can_bo', { ma_nguoi_dung: id, ma_don_vi: nd.donVi ? maDonVi[nd.donVi] : null, vai_tro: nd.vaiTro, chuc_vu: nd.chucVu });
    }
  }
  const truongDonVi = Object.fromEntries(
    NGUOI_DUNG.filter((nd) => nd.vaiTro === VAI_TRO.TRUONG_DON_VI).map((nd) => [nd.donVi, nguoi[nd.ma]]),
  );

  for (const dt of DE_TAI) await themDeTai(dt, { them, nguoi, maDonVi, truongDonVi });
}

async function themDeTai(dt, { them, nguoi, maDonVi, truongDonVi }) {
  const laNhap = dt.den === 'NHAP';
  const maDeTai = await them('de_tai', {
    ma_hoc_vien: nguoi[dt.hocVien],
    ma_gvhd: dt.gvhd ? nguoi[dt.gvhd] : null,
    ma_don_vi: dt.donVi ? maDonVi[dt.donVi] : null,
    ma_ho_so: dt.maHoSo ?? null,
    ten_de_tai: dt.ten,
    muc_tieu: laNhap ? 'Mô tả thực trạng (đang viết dở, dữ liệu giả).' : 'Mô tả đặc điểm của nhóm đối tượng nghiên cứu.\nTìm hiểu một số yếu tố liên quan.',
    phuong_phap: laNhap ? null : 'Mô tả cắt ngang, có theo dõi dọc.',
    doi_tuong: dt.doiTuong,
    ngay_bat_dau: laNhap ? null : moc(dt.ngay, 45).slice(0, 10),
    ngay_ket_thuc: laNhap ? null : moc(dt.ngay, 300).slice(0, 10),
    bv_chu_tri: dt.bvChuTri,
    nhom_de_tai: dt.nhom ?? null,
  });

  const ghi = (ma, hanhDong, truoc, sau, thoiGian, yKien = null) => them('lich_su_xu_ly', {
    ma_de_tai: maDeTai, ma_nguoi_dung: ma, hanh_dong: hanhDong, trang_thai_truoc: truoc, trang_thai_sau: sau, y_kien: yKien, thoi_gian: thoiGian,
  });
  const bao = (ma, noiDung, thoiGian) => them('thong_bao', { ma_nguoi_dung: ma, noi_dung: noiDung, thoi_gian: thoiGian, da_doc: 0 });
  const luuTep = async (loaiTep, ngayTai) => {
    const nguon = path.join(THU_MUC_GOC, 'tep-mau', TEP_MAU[loaiTep]);
    const duongDan = `${maDeTai}/${randomUUID()}.pdf`;
    await fs.mkdir(path.join(cauHinh.khoTep, String(maDeTai)), { recursive: true });
    await fs.copyFile(nguon, path.join(cauHinh.khoTep, duongDan));
    const { size } = await fs.stat(nguon);
    await them('tep_dinh_kem', { ma_de_tai: maDeTai, loai_tep: loaiTep, ten_tep: TEP_MAU[loaiTep], duong_dan: duongDan, dung_luong: size, ngay_tai: ngayTai });
  };

  const hv = nguoi[dt.hocVien];
  const gv = nguoi[dt.gvhd];
  const giay = { ma_de_tai: maDeTai, trang_thai: GIAY.NHAP, lan_gui: 0, ngay_gui: null, ngay_tiep_nhan: null };

  // ----- Bước 1 -----
  await ghi(hv, HANH_DONG.LAP_NHAP, null, GIAY.NHAP, moc(dt.ngay, 0, '08:30:00'));
  if (laNhap) return them('giay_de_nghi', giay);

  await ghi(hv, HANH_DONG.GUI, GIAY.NHAP, GIAY.CHO_GVHD, moc(dt.ngay, 0));
  Object.assign(giay, { trang_thai: GIAY.CHO_GVHD, lan_gui: 1, ngay_gui: moc(dt.ngay, 0) });
  if (dt.den === 'CHO_GVHD') {
    await bao(gv, `Giấy đề nghị "${dt.ten}" đang chờ bạn xét duyệt.`, moc(dt.ngay, 0));
    return them('giay_de_nghi', giay);
  }

  await ghi(gv, HANH_DONG.CHAP_THUAN, GIAY.CHO_GVHD, GIAY.CHO_DON_VI, moc(dt.ngay, 2));
  if (dt.den === 'BI_TRA_LAI') {
    const lyDo = 'Cần nêu rõ cỡ mẫu và cách chọn mẫu.';
    await ghi(truongDonVi[dt.donVi], HANH_DONG.TRA_LAI, GIAY.CHO_DON_VI, GIAY.TRA_LAI, moc(dt.ngay, 4), lyDo);
    await bao(hv, `Trưởng Khoa/giám đốc Trung tâm đã trả lại giấy đề nghị "${dt.ten}". Lý do: ${lyDo}`, moc(dt.ngay, 4));
    return them('giay_de_nghi', { ...giay, trang_thai: GIAY.TRA_LAI });
  }
  await ghi(truongDonVi[dt.donVi], HANH_DONG.CHAP_THUAN, GIAY.CHO_DON_VI, GIAY.CHO_BAN_GIAM_DOC, moc(dt.ngay, 4));
  await ghi(nguoi.bgdDat, HANH_DONG.CHAP_THUAN, GIAY.CHO_BAN_GIAM_DOC, GIAY.CHO_TIEP_NHAN, moc(dt.ngay, 7));
  if (dt.den === 'CHO_TIEP_NHAN') {
    await bao(nguoi.qldtThao, `Giấy đề nghị "${dt.ten}" đã đủ ba cấp chấp thuận, đang chờ Phòng QLĐT tiếp nhận bản gốc.`, moc(dt.ngay, 7));
    return them('giay_de_nghi', { ...giay, trang_thai: GIAY.CHO_TIEP_NHAN });
  }
  await ghi(nguoi.qldtThao, HANH_DONG.TIEP_NHAN, GIAY.CHO_TIEP_NHAN, GIAY.DA_TIEP_NHAN, moc(dt.ngay, 9));
  await them('giay_de_nghi', { ...giay, trang_thai: GIAY.DA_TIEP_NHAN, ngay_tiep_nhan: moc(dt.ngay, 9) });

  // ----- Bước 3 -----
  const hoSo = { ma_de_tai: maDeTai, trang_thai: DAO_DUC.CHO_THU_KY, ngay_nop: moc(dt.ngay, 30) };
  await luuTep('DE_CUONG', moc(dt.ngay, 30));
  await luuTep('MINH_CHUNG_DE_CUONG', moc(dt.ngay, 30));
  await ghi(hv, HANH_DONG.NOP_DAO_DUC, 'CHUA_NOP', DAO_DUC.CHO_THU_KY, moc(dt.ngay, 30));
  if (dt.den === 'CHO_THU_KY') {
    await bao(nguoi.tkyHuong, `Hồ sơ đạo đức ${dt.maHoSo} đang chờ thư ký kiểm tra.`, moc(dt.ngay, 30));
    return them('ho_so_dao_duc', hoSo);
  }
  await ghi(nguoi.tkyHuong, HANH_DONG.DU_HO_SO, DAO_DUC.CHO_THU_KY, DAO_DUC.CHO_QUYET_DINH, moc(dt.ngay, 32));
  if (dt.den === 'CHO_QUYET_DINH') {
    await bao(nguoi.hdddBao, `Hồ sơ đạo đức ${dt.maHoSo} đã đầy đủ, đang chờ quyết định của Hội đồng.`, moc(dt.ngay, 32));
    return them('ho_so_dao_duc', { ...hoSo, trang_thai: DAO_DUC.CHO_QUYET_DINH });
  }
  const ngayQuyetDinh = moc(dt.ngay, 40).slice(0, 10);
  if (dt.den === 'BI_TU_CHOI') {
    const lyDo = 'Chưa có phương án theo dõi tác dụng không mong muốn.';
    await ghi(nguoi.hdddBao, HANH_DONG.HD_TU_CHOI, DAO_DUC.CHO_QUYET_DINH, DAO_DUC.TU_CHOI, moc(dt.ngay, 40), lyDo);
    await bao(hv, `Hội đồng Đạo đức đã từ chối hồ sơ ${dt.maHoSo}. Lý do: ${lyDo}`, moc(dt.ngay, 40));
    return them('ho_so_dao_duc', { ...hoSo, trang_thai: DAO_DUC.TU_CHOI, ket_qua: 'TU_CHOI', ly_do: lyDo, ngay_quyet_dinh: ngayQuyetDinh });
  }
  await ghi(nguoi.hdddBao, HANH_DONG.HD_CHAP_THUAN, DAO_DUC.CHO_QUYET_DINH, DAO_DUC.DA_CHAP_THUAN, moc(dt.ngay, 40));
  await them('ho_so_dao_duc', { ...hoSo, trang_thai: DAO_DUC.DA_CHAP_THUAN, ket_qua: 'CHAP_THUAN', ngay_quyet_dinh: ngayQuyetDinh });
  if (dt.den === 'DA_CHAP_THUAN') return undefined;

  // ----- Bước 6 -----
  const ngayNop = moc(dt.ngay, 150);
  await luuTep('LUAN_VAN', ngayNop);
  await luuTep('MINH_CHUNG_LUAN_VAN', ngayNop);
  await ghi(hv, HANH_DONG.NOP_LUAN_VAN, 'CHUA_NOP', LUAN_VAN.CHO_TIEP_NHAN, ngayNop);
  const luanVan = { ma_de_tai: maDeTai, trang_thai: LUAN_VAN.CHO_TIEP_NHAN, ngay_nop: ngayNop, da_nhan_ban_in: 0 };
  if (dt.den === 'LUAN_VAN_CHO_NHAN') {
    await bao(nguoi.qldtThao, `Luận văn của hồ sơ ${dt.maHoSo} đang chờ tiếp nhận.`, ngayNop);
    return them('luan_van', luanVan);
  }
  await ghi(nguoi.qldtThao, HANH_DONG.TIEP_NHAN_LUAN_VAN, LUAN_VAN.CHO_TIEP_NHAN, LUAN_VAN.DA_TIEP_NHAN, `${dt.ngayTiepNhanLuanVan} 14:00:00`, `Đã nhận đủ tệp và 01 cuốn bản in. Giấy biên nhận số ${dt.soBienNhan}.`);
  const maLuanVan = await them('luan_van', {
    ...luanVan, trang_thai: LUAN_VAN.DA_TIEP_NHAN, da_nhan_ban_in: 1, ngay_tiep_nhan: dt.ngayTiepNhanLuanVan, han_luu: dt.hanLuu,
  });
  return them('giay_bien_nhan', { ma_luan_van: maLuanVan, nguoi_tiep_nhan: nguoi.qldtThao, so_bien_nhan: dt.soBienNhan, ngay_lap: dt.ngayTiepNhanLuanVan });
}
