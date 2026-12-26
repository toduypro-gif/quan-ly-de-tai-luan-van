// Chọn các trường được gửi ra giao diện. Controller dùng tệp này để JSON trả về luôn cùng một dạng
// và không kèm thông tin nội bộ.
import { CHUA_NOP } from './hang-so.js';

export function deTaiRutGon({ deTai, hanhDong }) {
  return {
    maDeTai: deTai.maDeTai,
    maHoSo: deTai.maHoSo,
    tenDeTai: deTai.tenHienThi(),
    tenHocVien: deTai.hocVien.hoTen,
    tenGvhd: deTai.gvhd?.hoTen ?? null,
    tenDonVi: deTai.donVi?.tenDonVi ?? null,
    trangThai: trangThaiBaBuoc(deTai),
    hanhDong,
  };
}

export function deTaiDayDu(deTai) {
  return {
    maDeTai: deTai.maDeTai,
    maHoSo: deTai.maHoSo,
    tenDeTai: deTai.tenDeTai,
    tenHienThi: deTai.tenHienThi(),
    mucTieu: deTai.mucTieu,
    phuongPhap: deTai.phuongPhap,
    doiTuong: deTai.doiTuong,
    ngayBatDau: deTai.ngayBatDau,
    ngayKetThuc: deTai.ngayKetThuc,
    bvChuTri: deTai.bvChuTri === 1,
    nhomDeTai: deTai.nhomDeTai,
    tenNhomDeTai: deTai.tenNhomDeTai(),
    hocVien: { hoTen: deTai.hocVien.hoTen, khoaHoc: deTai.hocVien.khoaHoc, coSoDaoTao: deTai.hocVien.coSoDaoTao },
    gvhd: deTai.gvhd && { maNguoiDung: deTai.gvhd.maNguoiDung, hoTen: deTai.gvhd.hoTen },
    donVi: deTai.donVi,
    trangThai: trangThaiBaBuoc(deTai),
    giayDeNghi: {
      trangThai: deTai.giayDeNghi.trangThai,
      lanGui: deTai.giayDeNghi.lanGui,
      ngayGui: deTai.giayDeNghi.ngayGui,
      ngayTiepNhan: deTai.giayDeNghi.ngayTiepNhan,
    },
    hoSoDaoDuc: hoSoDaoDuc(deTai.hoSoDaoDuc),
    luanVan: luanVan(deTai.luanVan),
    giayBienNhan: giayBienNhan(deTai.giayBienNhan),
  };
}

export function hoSoDaoDuc(hoSo) {
  if (!hoSo?.trangThai || hoSo.trangThai === CHUA_NOP) return { trangThai: CHUA_NOP };
  const { trangThai, ngayNop, ketQua, lyDo, ngayQuyetDinh } = hoSo;
  return { trangThai, ngayNop, ketQua, lyDo, ngayQuyetDinh };
}

export function luanVan(lv) {
  if (!lv?.trangThai || lv.trangThai === CHUA_NOP) return { trangThai: CHUA_NOP };
  const { trangThai, ngayNop, daNhanBanIn, ngayTiepNhan, hanLuu } = lv;
  return { trangThai, ngayNop, daNhanBanIn: daNhanBanIn === 1, ngayTiepNhan, hanLuu };
}

export function giayBienNhan(bn) {
  return bn && { soBienNhan: bn.soBienNhan, ngayLap: bn.ngayLap, nguoiTiepNhan: bn.nguoiTiepNhan.hoTen };
}

/** moBuoc3 và moBuoc6 cho giao diện biết bước nào còn khóa. */
function trangThaiBaBuoc(deTai) {
  return {
    giayDeNghi: deTai.giayDeNghi.trangThai,
    hoSoDaoDuc: deTai.hoSoDaoDuc?.trangThai ?? CHUA_NOP,
    luanVan: deTai.luanVan?.trangThai ?? CHUA_NOP,
    moBuoc3: deTai.duocNopHoSoDaoDuc(),
    moBuoc6: deTai.duocNopLuanVan(),
  };
}
