/** Giấy biên nhận hồ sơ theo mẫu BM2. Tệp PDF do TaiLieuService tạo. */
export class GiayBienNhan {
  constructor({ maBienNhan, soBienNhan, ngayLap, nguoiTiepNhan }) {
    this.maBienNhan = maBienNhan;
    this.soBienNhan = soBienNhan;
    this.ngayLap = ngayLap;
    this.nguoiTiepNhan = nguoiTiepNhan; // { maNguoiDung, hoTen, chucVu }
  }
}
