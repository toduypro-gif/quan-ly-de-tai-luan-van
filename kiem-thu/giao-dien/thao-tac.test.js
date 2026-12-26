// Chạy chính mã JavaScript của giao diện trên một trang mô phỏng (jsdom), nối với máy chủ và MySQL thật.
// Kịch bản: bấm chuột và gõ phím như bảy vai trò để đưa một đề tài đi trọn sáu mục của phụ lục A.2.
// jsdom không vẽ hình, nên bố cục và màu sắc vẫn cần xem bằng trình duyệt.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { JSDOM } from 'jsdom';
import { MAT_KHAU, NguoiGoi, batMayChu, giayDuMuc } from '../ho-tro.js';

const thuMucGoc = path.resolve(import.meta.dirname, '../..');
const PDF = await fs.readFile(path.join(thuMucGoc, 'tep-mau/luan-van-mau.pdf'));
let he;
let dom;
const $ = (chon) => document.querySelector(chon);

before(async () => {
  he = await batMayChu();
  dom = new JSDOM(await fs.readFile(path.join(thuMucGoc, 'public/index.html'), 'utf8'), { url: `${he.diaChi}/`, pretendToBeVisual: true });
  const { window } = dom;
  window.scrollTo = () => {};
  const trinhDuyet = new NguoiGoi(he.diaChi);
  Object.assign(globalThis, {
    window,
    document: window.document,
    Event: window.Event,
    // fetch của trang dùng địa chỉ tương đối và tự gửi cookie, ở đây làm thay việc đó.
    fetch: ((goc) => async (duongDan, tuyChon = {}) => {
      if (duongDan.startsWith('http')) return goc(duongDan, tuyChon);
      const traLoi = await goc(he.diaChi + duongDan, { ...tuyChon, headers: { ...tuyChon.headers, cookie: trinhDuyet.cookie } });
      const datCookie = traLoi.headers.getSetCookie()[0];
      if (datCookie) trinhDuyet.cookie = datCookie.split(';')[0];
      return traLoi;
    })(globalThis.fetch),
  });
  await import('../../public/js/main.js');
});
after(async () => { dom.window.close(); await he.tat(); });

async function cho(dieuKien, moTa) {
  for (let i = 0; i < 200; i += 1) {
    const kq = dieuKien();
    if (kq) return kq;
    await new Promise((xong) => { setTimeout(xong, 15); });
  }
  throw new Error(`Chờ mãi không thấy: ${moTa}\nTrang hiện tại: ${document.body.textContent.replace(/\s+/g, ' ').slice(0, 600)}`);
}
const chuTrang = () => $('#noi-dung')?.textContent.replace(/\s+/g, ' ') ?? '';
const thayChu = (chu) => cho(() => chuTrang().includes(chu), chu);
const dien = (ten, giaTri) => { $(`[name="${ten}"]`).value = giaTri; };
const chon = (id) => $(`#${id}`).click();
function bam(chu) {
  const nut = [...document.querySelectorAll('button, a')].find((n) => n.textContent.trim() === chu && !n.closest('[hidden]'));
  assert.ok(nut, `Không có nút "${chu}". ${chuTrang().slice(0, 400)}`);
  nut.click();
}
function chonTep(ten, noiDung = PDF, tenTep = 'tep.pdf') {
  Object.defineProperty($(`[name="${ten}"]`), 'files', { configurable: true, value: [new File([noiDung], tenTep, { type: 'application/pdf' })] });
}
async function dangNhap(email) {
  await cho(() => $('#dang-nhap'), 'trang đăng nhập');
  dien('email', `${email}@demo.vn`);
  dien('matKhau', MAT_KHAU);
  bam('Đăng nhập');
  await cho(() => $('.thanh-tren') && $('#noi-dung h1'), `vào được hệ thống bằng ${email}`);
}
async function dangXuat() {
  bam('Đăng xuất');
  await cho(() => $('#dang-nhap'), 'đăng xuất');
}
const moDeTai = async () => { bam('Đề tài thử giao diện'); await thayChu('Chi tiết đề tài'); };

test('Đăng nhập sai thì báo lỗi, chọn nhanh thì điền sẵn email', async () => {
  await cho(() => $('#chon-nhanh'), 'ô chọn nhanh');
  assert.equal($('#chon-nhanh').options.length, 13);
  $('#chon-nhanh').value = 'hv.minhanh@demo.vn';
  $('#chon-nhanh').dispatchEvent(new window.Event('change'));
  assert.equal($('#email').value, 'hv.minhanh@demo.vn');
  dien('matKhau', 'sai');
  bam('Đăng nhập');
  await cho(() => !$('#loi').hidden, 'câu báo lỗi');
  assert.equal($('#loi').textContent, 'Thông tin đăng nhập không đúng.');
});

test('Học viên lưu nháp thiếu mục, gửi bị báo lỗi, sửa rồi gửi được', async () => {
  await dangNhap('hv.minhanh');
  bam('Lập giấy đề nghị');
  await cho(() => $('#bm1'), 'biểu mẫu BM1');
  assert.equal($('[name=khoaHoc]').value, 'Cao học K32'); // điền sẵn từ tài khoản
  bam('Lưu nháp');
  await cho(() => /\/sua$/.test(window.location.hash), 'địa chỉ chuyển sang sửa bản nháp');
  bam('Gửi giấy đề nghị');
  await cho(() => $('[name=tenDeTai]').classList.contains('is-invalid'), 'ô tên đề tài báo lỗi');
  assert.equal(document.querySelectorAll('.is-invalid').length, 8);

  const giay = giayDuMuc({ tenDeTai: 'Đề tài thử giao diện' });
  for (const ten of ['tenDeTai', 'mucTieu', 'phuongPhap', 'doiTuong', 'ngayBatDau', 'ngayKetThuc', 'maDonVi', 'maGvhd']) dien(ten, giay[ten]);
  assert.equal($('#o-nhom').hidden, false);
  chon('bvChuTri');
  assert.equal($('#o-nhom').hidden, true); // bệnh viện chủ trì thì ẩn mục nhóm đề tài
  bam('Gửi giấy đề nghị');
  await thayChu('Chi tiết đề tài');
  await thayChu('Chờ GVHD');
  assert.match(chuTrang(), /Đã gửi 1 lần/);
  bam('Đề tài của tôi');
  await cho(() => [...document.querySelectorAll('td a')].length === 4, 'chỉ tạo thêm một đề tài');
  await dangXuat();
});

test('Ba cấp duyệt, trong đó trưởng Khoa trả lại một lần', async () => {
  const xetDuyet = async (email, traLai) => {
    await dangNhap(email);
    await thayChu('Đề tài thử giao diện');
    assert.notEqual($('#so-bao').textContent, '0'); // có thông báo chưa đọc
    await moDeTai();
    bam('Xét duyệt');
    await thayChu('Xét duyệt giấy đề nghị');
    if (traLai) {
      chon('ketQua-TRA_LAI');
      bam('Gửi kết quả');
      await cho(() => $('[name=lyDo]').classList.contains('is-invalid'), 'ô lý do báo lỗi');
      dien('lyDo', 'Cần nêu cỡ mẫu <b>rõ</b>.');
    }
    bam('Gửi kết quả');
    await thayChu('Chi tiết đề tài');
    await dangXuat();
  };
  await xetDuyet('gvhd.hung');
  await xetDuyet('tk.ha', true);

  await dangNhap('hv.minhanh');
  await moDeTai();
  assert.match(chuTrang(), /Trả lại giấy đề nghị\. Cần nêu cỡ mẫu <b>rõ<\/b>\./); // hiện dưới dạng chữ
  bam('Sửa và gửi giấy đề nghị');
  await cho(() => $('#bm1'), 'biểu mẫu sửa');
  bam('Gửi giấy đề nghị');
  await thayChu('Đã gửi 2 lần');
  await dangXuat();

  for (const email of ['gvhd.hung', 'tk.ha', 'bgd.dat']) await xetDuyet(email);
});

test('Phòng QLĐT tiếp nhận, học viên nộp hồ sơ đạo đức', async () => {
  await dangNhap('qldt.thao');
  await moDeTai();
  bam('Tiếp nhận giấy đề nghị');
  await thayChu('Kết quả của ba cấp');
  bam('Đã nhận bản gốc, tiếp nhận');
  await thayChu('Chi tiết đề tài');
  assert.match(chuTrang(), /Mã hồ sơ: HS-\d{4}-\d{3}/);
  await dangXuat();

  await dangNhap('hv.minhanh');
  bam('Hồ sơ đạo đức');
  await cho(() => $('#noi-dung h1').textContent === 'Hồ sơ đạo đức', 'danh sách hồ sơ đạo đức');
  await moDeTai();
  bam('Nộp hồ sơ đạo đức');
  await cho(() => $('[name=deCuong]'), 'ô chọn đề cương');
  chonTep('deCuong', 'không phải pdf', 'a.pdf');
  chonTep('minhChungDeCuong');
  bam('Nộp hồ sơ đạo đức');
  await cho(() => $('[name=deCuong]').classList.contains('is-invalid'), 'báo sai định dạng');
  chonTep('deCuong');
  bam('Nộp hồ sơ đạo đức');
  await thayChu('Tài liệu đã nộp');
  assert.match(chuTrang(), /Chờ thư ký kiểm tra/);
  await dangXuat();
});

test('Thư ký xác nhận, Hội đồng chấp thuận', async () => {
  await dangNhap('tky.huong');
  await moDeTai();
  bam('Kiểm tra hồ sơ');
  await thayChu('Kiểm tra hồ sơ đạo đức');
  bam('Lưu kết quả');
  await thayChu('Chi tiết đề tài');
  await dangXuat();

  await dangNhap('hddd.bao');
  await moDeTai();
  bam('Ghi quyết định');
  await thayChu('Ghi quyết định của Hội đồng Đạo đức');
  bam('Lưu quyết định');
  await cho(() => $('[name=ngayQuyetDinh]').classList.contains('is-invalid'), 'ô ngày báo lỗi');
  dien('ngayQuyetDinh', '2026-12-25');
  bam('Lưu quyết định');
  await thayChu('Chi tiết đề tài');
  assert.match(chuTrang(), /Đã chấp thuận/);
  await dangXuat();
});

test('Nộp luận văn, tiếp nhận, lập giấy biên nhận và tra cứu', async () => {
  await dangNhap('hv.minhanh');
  await moDeTai();
  bam('Nộp luận văn'); // mục trên menu trái
  await cho(() => $('#noi-dung h1').textContent === 'Nộp luận văn', 'danh sách nộp luận văn');
  await moDeTai();
  $('#noi-dung a[href$="/nop-luan-van"]').click();
  await cho(() => $('[name=luanVan]'), 'ô chọn luận văn');
  chonTep('luanVan');
  chonTep('minhChungLuanVan');
  $('#noi-dung form button').click();
  await thayChu('Chi tiết đề tài');
  await dangXuat();

  await dangNhap('qldt.thao');
  bam('Luận văn chờ nhận');
  await cho(() => $('#noi-dung h1').textContent === 'Luận văn chờ nhận', 'danh sách luận văn chờ nhận');
  await moDeTai();
  bam('Tiếp nhận luận văn');
  await cho(() => $('#daNhanTep'), 'ô đánh dấu');
  chon('daNhanTep');
  bam('Tiếp nhận và lập giấy biên nhận');
  await cho(() => $('#vung-bao').textContent.includes('Chưa đủ hồ sơ'), 'báo chưa đủ hồ sơ');
  chon('daNhanBanIn');
  bam('Tiếp nhận và lập giấy biên nhận');
  await thayChu('Giấy biên nhận số');
  assert.ok($('a[href$="/bien-nhan"]'));

  bam('Tra cứu lưu trữ');
  await cho(() => $('[name=tuKhoa]'), 'trang tra cứu');
  assert.equal(document.querySelectorAll('#ket-qua tbody tr').length, 3);
  dien('tuKhoa', 'thu giao dien'); // gõ không dấu vẫn tìm được
  bam('Tìm kiếm');
  await cho(() => document.querySelectorAll('#ket-qua tbody tr').length === 1, 'một kết quả');
  dien('tuKhoa', '');
  chon('hetHan');
  bam('Tìm kiếm');
  await cho(() => $('#ket-qua').textContent.includes('HS-2020-042') && document.querySelectorAll('#ket-qua tbody tr').length === 1, 'chỉ hồ sơ hết hạn');

  bam(`Thông báo (${$('#so-bao').textContent})`);
  bam('Đánh dấu tất cả đã đọc');
  await cho(() => $('#so-bao').textContent === '0', 'đã đọc hết');
  await dangXuat();
});
