// 25 ca kiểm thử của phụ lục A, chạy qua API thật với MySQL thật.
// Mỗi ca tự chuẩn bị dữ liệu nên có thể chạy riêng, ví dụ:
//   node --test --test-name-pattern="TC-10" kiem-thu/api/25-ca-kiem-thu.test.js
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { NguoiGoi, batMayChu, cauHinh, giayDuMuc, nhomKetNoi, tepDaoDuc, tepLuanVan } from '../ho-tro.js';

let he;
const nguoi = {};
before(async () => {
  he = await batMayChu();
  const taiKhoan = {
    minhAnh: 'hv.minhanh', haiLong: 'hv.hailong', gvhd: 'gvhd.hung', truongKhoa: 'tk.ha', bgd: 'bgd.dat', qldt: 'qldt.thao', thuKy: 'tky.huong', hoiDong: 'hddd.bao',
  };
  for (const [ten, email] of Object.entries(taiKhoan)) nguoi[ten] = await he.dangNhap(`${email}@demo.vn`);
});
after(() => he.tat());

const dungMa = (kq, ma) => { assert.equal(kq.ma, ma, JSON.stringify(kq.duLieu)); return kq.duLieu; };
const chiTiet = async (ai, id) => dungMa(await ai.get(`/de-tai/${id}`), 200);
const trangThaiGiay = async (id) => (await chiTiet(nguoi.minhAnh, id)).deTai.giayDeNghi.trangThai;

async function taoNhap(thayDoi) {
  return dungMa(await nguoi.minhAnh.post('/de-tai', giayDuMuc(thayDoi)), 201).deTai.maDeTai;
}
async function taoDaGui() {
  const id = await taoNhap();
  dungMa(await nguoi.minhAnh.post(`/de-tai/${id}/gui`), 200);
  return id;
}
const duyet = (ai, id, ketQua = 'CHAP_THUAN', lyDo = '') => ai.post(`/de-tai/${id}/xet-duyet`, { ketQua, lyDo });
async function taoChoTiepNhan() {
  const id = await taoDaGui();
  for (const ai of [nguoi.gvhd, nguoi.truongKhoa, nguoi.bgd]) dungMa(await duyet(ai, id), 200);
  return id;
}
async function taoDaTiepNhan() {
  const id = await taoChoTiepNhan();
  dungMa(await nguoi.qldt.post(`/de-tai/${id}/tiep-nhan`), 200);
  return id;
}
async function taoChoThuKy() {
  const id = await taoDaTiepNhan();
  dungMa(await nguoi.minhAnh.taiLen(`/ho-so-dao-duc/${id}/nop`, tepDaoDuc()), 200);
  return id;
}
async function taoChoQuyetDinh() {
  const id = await taoChoThuKy();
  dungMa(await nguoi.thuKy.post(`/ho-so-dao-duc/${id}/kiem-tra`, { ketQua: 'DAY_DU' }), 200);
  return id;
}
const quyetDinh = (id, ketQua, lyDo = '') => nguoi.hoiDong.post(`/ho-so-dao-duc/${id}/quyet-dinh`, { ketQua, lyDo, ngayQuyetDinh: '2026-12-25' });
async function taoDaChapThuan() {
  const id = await taoChoQuyetDinh();
  dungMa(await quyetDinh(id, 'CHAP_THUAN'), 200);
  return id;
}
async function taoLuanVanChoNhan() {
  const id = await taoDaChapThuan();
  dungMa(await nguoi.minhAnh.taiLen(`/luan-van/${id}/nop`, tepLuanVan()), 200);
  return id;
}

describe('Đợt 1. Giấy đề nghị', () => {
  test('TC-01 Đăng nhập đúng', async () => {
    const hv = await he.dangNhap('hv.minhanh@demo.vn');
    const { deTai } = dungMa(await hv.get('/de-tai'), 200);
    assert.ok(deTai.length >= 3);
    assert.ok(deTai.every((dt) => dt.tenHocVien === 'Nguyễn Minh Anh'));
  });

  test('TC-02 Đăng nhập sai mật khẩu', async () => {
    const la = new NguoiGoi(he.diaChi);
    const saiMatKhau = await la.post('/dang-nhap', { email: 'hv.minhanh@demo.vn', matKhau: 'sai-mat-khau' });
    const saiEmail = await la.post('/dang-nhap', { email: 'khong.co@demo.vn', matKhau: 'sai-mat-khau' });
    assert.equal(dungMa(saiMatKhau, 401).loi, 'Thông tin đăng nhập không đúng.');
    assert.deepEqual(saiEmail.duLieu, saiMatKhau.duLieu); // không cho biết sai email hay sai mật khẩu
    dungMa(await la.get('/de-tai'), 401);
  });

  test('TC-03 Gọi chức năng không đúng vai trò', async () => {
    const id = await taoDaGui();
    dungMa(await duyet(nguoi.minhAnh, id), 403);
    assert.equal(await trangThaiGiay(id), 'CHO_GVHD');
  });

  test('TC-04 Lưu nháp khi thiếu mục', async () => {
    const { deTai } = dungMa(await nguoi.minhAnh.post('/de-tai', { khoaHoc: 'Cao học K32', coSoDaoTao: 'Trường Đại học Y mẫu A', mucTieu: 'Mới có mục tiêu.' }), 201);
    assert.equal(deTai.giayDeNghi.trangThai, 'NHAP');
    assert.equal(deTai.giayDeNghi.lanGui, 0);
    // Lỗi của bản demo: nháp thiếu tên thì dòng tiêu đề trống. Nay có chữ thay thế.
    const { deTai: danhSach } = dungMa(await nguoi.minhAnh.get('/de-tai'), 200);
    assert.equal(danhSach.find((dt) => dt.maDeTai === deTai.maDeTai).tenDeTai, '(Chưa đặt tên đề tài)');
  });

  test('TC-05 Gửi giấy thiếu mục bắt buộc', async () => {
    const id = await taoNhap({ tenDeTai: '', doiTuong: '  ', maGvhd: '', maDonVi: '' });
    const { truongLoi } = dungMa(await nguoi.minhAnh.post(`/de-tai/${id}/gui`), 400);
    assert.deepEqual(Object.keys(truongLoi).sort(), ['doiTuong', 'maDonVi', 'maGvhd', 'tenDeTai']);
    assert.equal(await trangThaiGiay(id), 'NHAP');
  });

  test('TC-06 Ngày kết thúc trước ngày bắt đầu', async () => {
    for (const ngayKetThuc of ['2027-01-09', '2027-01-10']) { // sớm hơn và trùng ngày bắt đầu
      const id = await taoNhap({ ngayKetThuc });
      const { truongLoi } = dungMa(await nguoi.minhAnh.post(`/de-tai/${id}/gui`), 400);
      assert.deepEqual(truongLoi, { ngayKetThuc: 'Ngày kết thúc phải sau ngày bắt đầu.' });
      assert.equal(await trangThaiGiay(id), 'NHAP');
    }
  });

  test('TC-07 Gửi giấy hợp lệ', async () => {
    const id = await taoDaGui();
    const { deTai, lichSu } = await chiTiet(nguoi.minhAnh, id);
    assert.equal(deTai.giayDeNghi.trangThai, 'CHO_GVHD');
    assert.equal(deTai.giayDeNghi.lanGui, 1);
    assert.equal(lichSu[0].hanhDong, 'Gửi giấy đề nghị');
    dungMa(await nguoi.minhAnh.put(`/de-tai/${id}`, giayDuMuc()), 409); // đang chờ duyệt thì không sửa được
  });

  test('TC-08 Chấp thuận đủ ba cấp', async () => {
    const id = await taoDaGui();
    const trangThai = [];
    for (const ai of [nguoi.gvhd, nguoi.truongKhoa, nguoi.bgd]) trangThai.push(dungMa(await duyet(ai, id), 200).deTai.giayDeNghi.trangThai);
    assert.deepEqual(trangThai, ['CHO_DON_VI', 'CHO_BAN_GIAM_DOC', 'CHO_TIEP_NHAN']);
    dungMa(await duyet(nguoi.gvhd, id), 409); // giấy đã qua cấp GVHD
  });

  test('TC-09 Trả lại không có lý do', async () => {
    const id = await taoDaGui();
    const { truongLoi } = dungMa(await duyet(nguoi.gvhd, id, 'TRA_LAI', '   '), 400);
    assert.ok(truongLoi.lyDo);
    assert.equal(await trangThaiGiay(id), 'CHO_GVHD');
  });

  test('TC-10 Gửi lại sau khi bị trả lại ở cấp đơn vị', async () => {
    const id = await taoDaGui();
    dungMa(await duyet(nguoi.gvhd, id), 200);
    dungMa(await duyet(nguoi.truongKhoa, id, 'TRA_LAI', 'Cần nêu rõ cỡ mẫu.'), 200);
    dungMa(await nguoi.minhAnh.put(`/de-tai/${id}`, giayDuMuc({ phuongPhap: 'Mô tả cắt ngang, cỡ mẫu 120.' })), 200);
    const { deTai } = dungMa(await nguoi.minhAnh.post(`/de-tai/${id}/gui`), 200);
    assert.equal(deTai.giayDeNghi.trangThai, 'CHO_GVHD');
    assert.equal(deTai.giayDeNghi.lanGui, 2);
    const { lichSu } = await chiTiet(nguoi.minhAnh, id);
    assert.equal(lichSu.find((ls) => ls.trangThaiSau === 'TRA_LAI').yKien, 'Cần nêu rõ cỡ mẫu.');
  });

  test('TC-11 Tiếp nhận giấy đề nghị', async () => {
    const id = await taoChoTiepNhan();
    const { deTai } = dungMa(await nguoi.qldt.post(`/de-tai/${id}/tiep-nhan`), 200);
    assert.match(deTai.maHoSo, /^HS-\d{4}-\d{3}$/);
    dungMa(await nguoi.minhAnh.put(`/de-tai/${id}`, giayDuMuc({ tenDeTai: 'Tên khác' })), 409);
    assert.equal((await chiTiet(nguoi.minhAnh, id)).deTai.tenDeTai, giayDuMuc().tenDeTai);
  });

  test('TC-12 Xem đề tài của người khác', async () => {
    const id = await taoDaGui();
    const kq = await nguoi.haiLong.get(`/de-tai/${id}`);
    dungMa(kq, 403);
    assert.deepEqual(Object.keys(kq.duLieu), ['loi']); // chỉ có câu báo lỗi, không lộ nội dung
  });
});

describe('Đợt 2. Hội đồng Đạo đức', () => {
  test('TC-13 Xuất giấy đề nghị PDF', async () => {
    const id = await taoDaGui();
    const kq = await nguoi.minhAnh.get(`/de-tai/${id}/giay-de-nghi`);
    assert.equal(kq.ma, 200);
    assert.equal(kq.duLieu.toString('latin1', 0, 5), '%PDF-');
    // Nội dung từng mục được kiểm tra ở kiem-thu/don-vi/tai-lieu.test.js
  });

  test('TC-14 Nộp hồ sơ khi giấy chưa được tiếp nhận', async () => {
    const id = await taoChoTiepNhan();
    const { loi } = dungMa(await nguoi.minhAnh.taiLen(`/ho-so-dao-duc/${id}/nop`, tepDaoDuc()), 409);
    assert.match(loi, /giấy đề nghị chưa được Phòng QLĐT tiếp nhận/);
  });

  test('TC-15 Nộp sai định dạng tệp', async () => {
    const id = await taoDaTiepNhan();
    const saiDuoi = { ...tepDaoDuc(), deCuong: ['chỉ là chữ', 'de-cuong.txt'] };
    const giaPdf = { ...tepDaoDuc(), deCuong: ['chỉ là chữ', 'de-cuong.pdf'] }; // đổi đuôi nhưng không phải PDF
    for (const tep of [saiDuoi, giaPdf]) {
      const { truongLoi } = dungMa(await nguoi.minhAnh.taiLen(`/ho-so-dao-duc/${id}/nop`, tep), 400);
      assert.match(truongLoi.deCuong, /chỉ nhận tệp PDF/);
    }
    const { hoSo, tep } = dungMa(await nguoi.minhAnh.get(`/ho-so-dao-duc/${id}`), 200);
    assert.equal(hoSo.trangThai, 'CHUA_NOP');
    assert.equal(tep.length, 0);
  });

  test('TC-16 Thư ký yêu cầu bổ sung', async () => {
    const id = await taoChoThuKy();
    dungMa(await nguoi.thuKy.post(`/ho-so-dao-duc/${id}/kiem-tra`, { ketQua: 'CAN_BO_SUNG', lyDo: '' }), 400);
    dungMa(await nguoi.thuKy.post(`/ho-so-dao-duc/${id}/kiem-tra`, { ketQua: 'CAN_BO_SUNG', lyDo: 'Thiếu trang ký tên.' }), 200);
    const { hoSo, duocNop } = dungMa(await nguoi.minhAnh.get(`/ho-so-dao-duc/${id}`), 200);
    assert.equal(hoSo.trangThai, 'CAN_BO_SUNG');
    assert.equal(duocNop, true);
    const { thongBao } = dungMa(await nguoi.minhAnh.get('/thong-bao'), 200);
    assert.match(thongBao[0].noiDung, /Thiếu trang ký tên/);
    const nopLai = dungMa(await nguoi.minhAnh.taiLen(`/ho-so-dao-duc/${id}/nop`, tepDaoDuc()), 200);
    assert.equal(nopLai.hoSo.trangThai, 'CHO_THU_KY');
  });

  test('TC-17 Hội đồng chấp thuận', async () => {
    const id = await taoDaChapThuan();
    const { deTai, hanhDong } = await chiTiet(nguoi.minhAnh, id);
    assert.equal(deTai.hoSoDaoDuc.ketQua, 'CHAP_THUAN');
    assert.equal(deTai.hoSoDaoDuc.ngayQuyetDinh, '2026-12-25');
    assert.deepEqual(hanhDong, ['NOP_LUAN_VAN']);
  });

  test('TC-18 Từ chối không có lý do', async () => {
    const id = await taoChoQuyetDinh();
    for (const ketQua of ['TU_CHOI', 'CAN_SUA']) {
      const { truongLoi } = dungMa(await quyetDinh(id, ketQua), 400);
      assert.ok(truongLoi.lyDo);
    }
    assert.equal((await chiTiet(nguoi.minhAnh, id)).deTai.hoSoDaoDuc.trangThai, 'CHO_QUYET_DINH');
  });

  test('TC-19 Thông báo cho người duyệt tiếp theo', async () => {
    const id = await taoDaGui();
    const truoc = dungMa(await nguoi.truongKhoa.get('/thong-bao'), 200).soChuaDoc;
    dungMa(await duyet(nguoi.gvhd, id), 200);
    const { soChuaDoc, thongBao } = dungMa(await nguoi.truongKhoa.get('/thong-bao'), 200);
    assert.equal(soChuaDoc, truoc + 1);
    dungMa(await nguoi.truongKhoa.post(`/thong-bao/${thongBao[0].maThongBao}/da-doc`), 200);
    assert.equal(dungMa(await nguoi.truongKhoa.get('/thong-bao'), 200).soChuaDoc, truoc);
  });
});

describe('Đợt 3. Luận văn và lưu trữ', () => {
  test('TC-20 Nộp luận văn khi đề tài bị từ chối', async () => {
    const id = await taoChoQuyetDinh();
    dungMa(await quyetDinh(id, 'TU_CHOI', 'Chưa bảo đảm an toàn cho trẻ.'), 200);
    const { loi } = dungMa(await nguoi.minhAnh.taiLen(`/luan-van/${id}/nop`, tepLuanVan()), 409);
    assert.match(loi, /đã từ chối/);
    assert.equal((await chiTiet(nguoi.minhAnh, id)).deTai.luanVan.trangThai, 'CHUA_NOP');
  });

  test('TC-21 Nộp luận văn hợp lệ', async () => {
    const id = await taoLuanVanChoNhan();
    const { luanVan, tep } = dungMa(await nguoi.minhAnh.get(`/luan-van/${id}`), 200);
    assert.equal(luanVan.trangThai, 'CHO_TIEP_NHAN');
    assert.deepEqual(tep.map((t) => t.tenTep).sort(), ['Luận văn.pdf', 'Minh chứng bản sửa.pdf']);
  });

  test('TC-22 Tiếp nhận khi chưa đủ tệp và bản in', async () => {
    const id = await taoLuanVanChoNhan();
    for (const danhDau of [{}, { daNhanTep: true }, { daNhanBanIn: true }]) {
      const { loi } = dungMa(await nguoi.qldt.post(`/luan-van/${id}/tiep-nhan`, danhDau), 409);
      assert.match(loi, /Chưa đủ hồ sơ/);
    }
    assert.equal((await chiTiet(nguoi.minhAnh, id)).deTai.luanVan.trangThai, 'CHO_TIEP_NHAN');
  });

  test('TC-23 Tiếp nhận và lập giấy biên nhận', async () => {
    const id = await taoLuanVanChoNhan();
    const { giayBienNhan } = dungMa(await nguoi.qldt.post(`/luan-van/${id}/tiep-nhan`, { daNhanTep: true, daNhanBanIn: true }), 200);
    assert.match(giayBienNhan.soBienNhan, /^\d{3,}\/GBN-TTHL$/);
    for (const ai of [nguoi.minhAnh, nguoi.qldt]) {
      const kq = await ai.get(`/luan-van/${id}/bien-nhan`);
      assert.equal(kq.ma, 200);
      assert.equal(kq.duLieu.toString('latin1', 0, 5), '%PDF-');
    }
    dungMa(await nguoi.gvhd.get(`/luan-van/${id}/bien-nhan`), 403); // Bảng B.1 chỉ cho học viên và Phòng QLĐT
  });

  test('TC-24 Tính hạn lưu', async () => {
    const id = await taoLuanVanChoNhan();
    cauHinh.ngayGiaLap = '2027-03-15';
    try {
      dungMa(await nguoi.qldt.post(`/luan-van/${id}/tiep-nhan`, { daNhanTep: true, daNhanBanIn: true }), 200);
    } finally {
      cauHinh.ngayGiaLap = '';
    }
    const { hoSo } = dungMa(await nguoi.qldt.get('/luu-tru?nam=2027'), 200);
    const dong = hoSo.find((hs) => hs.maDeTai === id);
    assert.equal(dong.ngayTiepNhan, '2027-03-15');
    assert.equal(dong.hanLuu, '2032-03-15');
  });

  test('TC-25 Lọc hồ sơ hết hạn', async () => {
    const truoc = dungMa(await nguoi.qldt.get('/luu-tru'), 200).hoSo;
    const hetHan = dungMa(await nguoi.qldt.get('/luu-tru?hetHan=true'), 200).hoSo;
    assert.deepEqual(hetHan.map((hs) => hs.maHoSo), ['HS-2020-042']);
    assert.ok(truoc.some((hs) => !hs.daHetHan));
    assert.deepEqual(dungMa(await nguoi.qldt.get('/luu-tru'), 200).hoSo, truoc); // không hồ sơ nào bị xóa
    const [[{ so }]] = await nhomKetNoi.query("SELECT COUNT(*) AS so FROM de_tai WHERE ma_ho_so = 'HS-2020-042'");
    assert.equal(so, 1);
  });
});
