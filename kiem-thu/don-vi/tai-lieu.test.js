// TC-13 và TC-23, phần nội dung: đọc lại chữ trong tệp PDF rồi so với hai mẫu gốc (TT-05).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { DeTai } from '../../src/entities/DeTai.js';
import { GiayBienNhan } from '../../src/entities/GiayBienNhan.js';
import { GiayDeNghi } from '../../src/entities/GiayDeNghi.js';
import { TaiLieuService } from '../../src/services/TaiLieuService.js';

async function docChu(pdf) {
  const taiLieu = await getDocument({ data: new Uint8Array(pdf), verbosity: 0 }).promise;
  let chu = '';
  for (let i = 1; i <= taiLieu.numPages; i += 1) {
    const { items } = await (await taiLieu.getPage(i)).getTextContent();
    chu += `${items.map((muc) => muc.str).join(' ')} `;
  }
  return { soTrang: taiLieu.numPages, chu: chu.normalize('NFC').replace(/\s+/g, ' ') };
}

/** Các cụm phải xuất hiện đủ và đúng thứ tự. */
function dungThuTu(chu, cacCum) {
  let viTri = 0;
  for (const cum of cacCum) {
    const thay = chu.indexOf(cum, viTri);
    assert.notEqual(thay, -1, `Thiếu hoặc sai thứ tự: "${cum}"\n${chu}`);
    viTri = thay + cum.length;
  }
}

const deTai = (thayDoi = {}) => new DeTai({
  maDeTai: 1, maHoSo: 'HS-2026-015', tenDeTai: 'Ưu thế của phương pháp Ậ Ễ Ộ Ữ Ỵ ở trẻ nhỏ',
  mucTieu: '1. Mục tiêu thứ nhất.\n- Mục tiêu thứ hai.', phuongPhap: 'Mô tả cắt ngang', doiTuong: 'Trẻ dưới 5 tuổi',
  ngayBatDau: '2027-01-10', ngayKetThuc: '2027-10-30', bvChuTri: 0, nhomDeTai: 'CAP_CO_SO',
  hocVien: { hoTen: 'Nguyễn Thị Thử', khoaHoc: 'K32', coSoDaoTao: 'Trường mẫu' }, donVi: { tenDonVi: 'Khoa Tim mạch' },
  giayDeNghi: new GiayDeNghi({ ngayGui: '2026-12-26 08:00:00' }),
  ...thayDoi,
});

test('BM1 đủ mục, đúng thứ tự của mẫu gốc và hiện đúng tiếng Việt', async () => {
  const { chu, soTrang } = await docChu(await new TaiLieuService().taoGiayDeNghi(deTai()));
  dungThuTu(chu, [
    'BỘ Y TẾ', 'BỆNH VIỆN NHI TRUNG ƯƠNG', 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'Độc lập – Tự do – Hạnh phúc', 'ngày 26 tháng 12 năm 2026',
    'GIẤY ĐỀ NGHỊ THỰC HIỆN', 'NGHIÊN CỨU', 'Kính gửi: Trưởng Khoa/Trung tâm: Khoa Tim mạch', 'Ban Giám đốc Bệnh viện Nhi Trung ương',
    'TÊN HỌC VIÊN: Nguyễn Thị Thử', 'Học viên khóa: K32', 'Trường/Viện nghiên cứu: Trường mẫu', 'cho phép tôi được tiến hành nghiên cứu',
    'Tên đề tài dự kiến: Ưu thế của phương pháp Ậ Ễ Ộ Ữ Ỵ ở trẻ nhỏ', 'Mục tiêu dự kiến:', 'Mục tiêu thứ nhất.', 'Mục tiêu thứ hai.',
    'Phương pháp nghiên cứu: Mô tả cắt ngang', 'Thời gian nghiên cứu dự kiến: từ 10/01/2027 đến 30/10/2027', 'Đối tượng: Trẻ dưới 5 tuổi', 'tại Khoa/Phòng: Khoa Tim mạch',
    'Nghiên cứu này thuộc nhóm đề tài sau đây', 'Đề tài cấp cơ sở', 'Đề tài cấp bộ/ tỉnh/ quỹ khoa học và công nghệ', 'Đề tài Thử nghiệm lâm sàng', 'Phương pháp mới/kỹ thuật mới', 'Không loại nào phía trên',
    'Tôi xin cam kết', 'Trân trọng cảm ơn', 'GIÁO VIÊN HƯỚNG DẪN', 'HỌC VIÊN', 'XÁC NHẬN CỦA', 'TRƯỞNG KHOA/TRUNG TÂM', '(đồng ý duyệt)', 'PHÒNG QUẢN LÝ ĐÀO TẠO', 'PHÊ DUYỆT CỦA BAN GIÁM ĐỐC',
  ]);
  assert.equal(soTrang, 2);
  assert.match(chu, /BM1\/QTQL\.NC\.2\.3\.1 Trang 1 trên 2 14\/09\/2024/);
});

test('BM1 của bản nháp trống và của nội dung rất dài vẫn tạo được', async () => {
  const trong = deTai({ tenDeTai: null, mucTieu: null, phuongPhap: null, doiTuong: null, ngayBatDau: null, ngayKetThuc: null, nhomDeTai: null, donVi: null, hocVien: { hoTen: 'A' }, giayDeNghi: new GiayDeNghi() });
  assert.equal((await docChu(await new TaiLieuService().taoGiayDeNghi(trong))).soTrang, 2);
  const dai = deTai({ phuongPhap: 'Nội dung dài. '.repeat(600), tenDeTai: 'Tên dài '.repeat(62) });
  const { soTrang, chu } = await docChu(await new TaiLieuService().taoGiayDeNghi(dai));
  assert.ok(soTrang > 2 && soTrang <= 5, `${soTrang} trang`);
  assert.match(chu, new RegExp(`Trang ${soTrang} trên ${soTrang}`));
});

test('BM2 đúng mẫu, đúng tên học viên, tên đề tài và người tiếp nhận', async () => {
  const giayBienNhan = new GiayBienNhan({ soBienNhan: '120/GBN-TTHL', ngayLap: '2027-03-15', nguoiTiepNhan: { hoTen: 'Người Nhận Thử', chucVu: 'Nhân viên - Phòng Quản lý đào tạo' } });
  const { chu, soTrang } = await docChu(await new TaiLieuService().taoGiayBienNhan(deTai({ giayBienNhan })));
  dungThuTu(chu, [
    'VIỆN ĐÀO TẠO VÀ NGHIÊN CỨU SKTE', 'TRUNG TÂM HỌC LIỆU', 'Số: 120/GBN-TTHL', 'CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'ngày 15 tháng 03 năm 2027',
    'GIẤY BIÊN NHẬN HỒ SƠ', 'Họ và tên: Người Nhận Thử', 'Chức vụ, đơn vị công tác: Nhân viên - Phòng Quản lý đào tạo', 'Đã tiếp nhận luận văn của:',
    'Ông (bà): Nguyễn Thị Thử', 'Đề tài: Ưu thế của phương pháp Ậ Ễ Ộ Ữ Ỵ ở trẻ nhỏ', 'NGƯỜI TIẾP NHẬN',
  ]);
  assert.equal(soTrang, 1);
});
