// Bảo mật và tin cậy (Bảng 8.4): truy cập chéo, tải tệp bằng đường dẫn trực tiếp,
// nhiều người cùng xử lý và lỗi giữa chừng.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import mysql from 'mysql2/promise';
import { NguoiGoi, batMayChu, cauHinh, giayDuMuc, khoTep, nhomKetNoi, tepDaoDuc, tepLuanVan } from '../ho-tro.js';

let he;
const nguoi = {};
// Mã đề tài trong dữ liệu mẫu, theo thứ tự ở scripts/du-lieu-mau.js.
const MAU = { choThuKy: 3, luanVanChoNhan: 4, biTuChoi: 5, daChapThuan: 6, choQuyetDinh: 7, choTiepNhan: 8, choGvhd: 9, biTraLai: 10, nhap: 11 };

before(async () => {
  he = await batMayChu();
  for (const ten of ['hv.minhanh', 'hv.hailong', 'hv.thuylinh', 'gvhd.hung', 'gvhd.mai', 'tk.ha', 'tk.khoa', 'tk.yen', 'bgd.dat', 'qldt.thao', 'tky.huong', 'hddd.bao']) {
    nguoi[ten] = await he.dangNhap(`${ten}@demo.vn`);
  }
});
after(() => he.tat());

const demLichSu = async (id) => (await nhomKetNoi.query('SELECT COUNT(*) AS so FROM lich_su_xu_ly WHERE ma_de_tai = ?', [id]))[0][0].so;
const trangThaiGiay = async (id) => (await nhomKetNoi.query('SELECT trang_thai FROM giay_de_nghi WHERE ma_de_tai = ?', [id]))[0][0].trang_thai;

// Toàn bộ Bảng B.1 trừ đăng nhập, kèm các vai trò được phép.
const HOC_VIEN = ['hv.minhanh'];
const DIEM_CUOI = [
  ['GET', '/de-tai'], ['GET', '/de-tai/1'], ['POST', '/de-tai', HOC_VIEN], ['PUT', '/de-tai/9', HOC_VIEN], ['POST', '/de-tai/9/gui', HOC_VIEN],
  ['POST', '/de-tai/9/xet-duyet', ['gvhd.hung']], ['POST', '/de-tai/8/tiep-nhan', ['qldt.thao']], ['GET', '/de-tai/9/giay-de-nghi'],
  ['GET', '/ho-so-dao-duc/6'], ['POST', '/ho-so-dao-duc/6/nop', HOC_VIEN], ['POST', '/ho-so-dao-duc/3/kiem-tra', ['tky.huong']], ['POST', '/ho-so-dao-duc/7/quyet-dinh', ['hddd.bao']],
  ['GET', '/luan-van/6'], ['POST', '/luan-van/6/nop', HOC_VIEN], ['POST', '/luan-van/4/tiep-nhan', ['qldt.thao']], ['POST', '/luan-van/4/tra-lai', ['qldt.thao']],
  ['GET', '/luan-van/1/bien-nhan', ['hv.thuylinh', 'qldt.thao']], ['GET', '/luu-tru?hetHan=true', ['qldt.thao']], ['GET', '/thong-bao'], ['POST', '/thong-bao/1/da-doc'],
];

describe('Phân quyền', () => {
  test('Chưa đăng nhập thì mọi điểm cuối đều trả 401', async () => {
    const la = new NguoiGoi(he.diaChi);
    assert.equal(DIEM_CUOI.length, 20); // Bảng B.1 có 21 điểm cuối, kể cả đăng nhập
    for (const [phuongThuc, duongDan] of [...DIEM_CUOI, ['GET', '/toi'], ['GET', '/danh-muc'], ['GET', '/tep/1'], ['POST', '/dang-xuat']]) {
      assert.equal((await la.goi(phuongThuc, duongDan)).ma, 401, `${phuongThuc} ${duongDan}`);
    }
    la.cookie = `${nguoi['hv.minhanh'].cookie}x`; // phiên bị sửa chữ ký
    assert.equal((await la.get('/de-tai')).ma, 401);
  });

  test('Bảy vai trò gọi chức năng không thuộc quyền đều nhận 403 và dữ liệu không đổi', async () => {
    const chup = async () => JSON.stringify((await nhomKetNoi.query(
      `SELECT gn.*, hs.trang_thai AS dd, lv.trang_thai AS lv FROM giay_de_nghi gn
       LEFT JOIN ho_so_dao_duc hs USING (ma_de_tai) LEFT JOIN luan_van lv USING (ma_de_tai)`))[0]);
    const truoc = await chup();
    const bayVaiTro = ['hv.minhanh', 'gvhd.hung', 'tk.ha', 'bgd.dat', 'qldt.thao', 'tky.huong', 'hddd.bao'];
    let soLan = 0;
    for (const [phuongThuc, duongDan, duocPhep] of DIEM_CUOI) {
      if (!duocPhep) continue;
      for (const ten of bayVaiTro.filter((t) => !duocPhep.includes(t))) {
        assert.equal((await nguoi[ten].goi(phuongThuc, duongDan, phuongThuc === 'GET' ? {} : { json: { ketQua: 'CHAP_THUAN' } })).ma, 403, `${ten} ${phuongThuc} ${duongDan}`);
        soLan += 1;
      }
    }
    assert.ok(soLan >= 70);
    assert.equal(await chup(), truoc);
  });

  test('Truy cập chéo: mỗi người chỉ mở được đề tài trong danh sách của mình', async () => {
    for (const [ten, ai] of Object.entries(nguoi)) {
      const trongDanhSach = new Set((await ai.get('/de-tai')).duLieu.deTai.map((dt) => dt.maDeTai));
      for (let id = 1; id <= 11; id += 1) {
        const mongDoi = trongDanhSach.has(id) ? 200 : 403;
        for (const duongDan of [`/de-tai/${id}`, `/ho-so-dao-duc/${id}`, `/luan-van/${id}`, `/de-tai/${id}/giay-de-nghi`]) {
          assert.equal((await ai.get(duongDan)).ma, mongDoi, `${ten} ${duongDan}`);
        }
      }
    }
  });

  test('Phạm vi xem đúng trách nhiệm của từng vai trò', async () => {
    const xem = async (ten) => (await nguoi[ten].get('/de-tai')).duLieu.deTai.map((dt) => dt.maDeTai).sort((a, b) => a - b);
    assert.deepEqual(await xem('hv.minhanh'), [5, 6, 9]);
    assert.deepEqual(await xem('gvhd.mai'), [2, 3, 7, 10]); // không có đề tài của gvhd.hung
    assert.deepEqual(await xem('tk.khoa'), [2, 7, 10]); // chỉ Khoa Tim mạch, kể cả giấy mình đã trả lại
    assert.deepEqual(await xem('tk.yen'), [3]);
    assert.ok(!(await xem('bgd.dat')).some((id) => [9, 10, 11].includes(id))); // giấy chưa qua hai cấp trước
    assert.ok(!(await xem('qldt.thao')).some((id) => [9, 10, 11].includes(id)));
    assert.deepEqual(await xem('tky.huong'), [1, 2, 3, 4, 5, 6, 7]);
    assert.ok(!(await xem('hddd.bao')).includes(MAU.choThuKy)); // thư ký chưa chuyển sang
  });

  test('Không sửa hoặc xử lý được hồ sơ của người khác cùng vai trò', async () => {
    assert.equal((await nguoi['hv.minhanh'].put(`/de-tai/${MAU.nhap}`, giayDuMuc())).ma, 403);
    assert.equal((await nguoi['hv.minhanh'].post(`/de-tai/${MAU.biTraLai}/gui`)).ma, 403);
    assert.equal((await nguoi['gvhd.mai'].post(`/de-tai/${MAU.choGvhd}/xet-duyet`, { ketQua: 'CHAP_THUAN' })).ma, 403);
    assert.equal((await nguoi['hv.hailong'].taiLen(`/luan-van/${MAU.daChapThuan}/nop`, tepLuanVan())).ma, 403);
    assert.equal((await nguoi['hv.minhanh'].post('/thong-bao/1/da-doc')).ma, 403);
  });

  test('Tài khoản bị khóa mất quyền ngay, kể cả khi đang đăng nhập', async () => {
    const ai = await he.dangNhap('gvhd.mai@demo.vn');
    await nhomKetNoi.query("UPDATE nguoi_dung SET trang_thai = 0 WHERE email = 'gvhd.mai@demo.vn'");
    assert.equal((await ai.get('/de-tai')).ma, 401);
    await assert.rejects(he.dangNhap('gvhd.mai@demo.vn'), /401/);
    await nhomKetNoi.query("UPDATE nguoi_dung SET trang_thai = 1 WHERE email = 'gvhd.mai@demo.vn'");
  });

  test('Không trả về mật khẩu đã băm ở bất kỳ câu trả lời nào', async () => {
    const cacTraLoi = await Promise.all(['/toi', '/de-tai', '/de-tai/6', '/danh-muc', '/luan-van/6'].map((d) => nguoi['hv.minhanh'].get(d)));
    const taoMoi = await nguoi['hv.minhanh'].post('/de-tai', giayDuMuc());
    assert.doesNotMatch(JSON.stringify([...cacTraLoi, taoMoi].map((kq) => kq.duLieu)), /matKhau|\$2[aby]\$/);
  });
});

describe('Kho tệp', () => {
  test('Chỉ người xem được đề tài mới mở được tệp, đường dẫn trực tiếp không dùng được', async () => {
    const [[tep]] = await nhomKetNoi.query('SELECT * FROM tep_dinh_kem WHERE ma_de_tai = ? LIMIT 1', [MAU.daChapThuan]);
    assert.equal((await nguoi['hv.minhanh'].get(`/tep/${tep.ma_tep}`)).ma, 200);
    assert.equal((await nguoi['hv.hailong'].get(`/tep/${tep.ma_tep}`)).ma, 403);
    await fs.access(`${khoTep}/${tep.duong_dan}`); // tệp có thật trong kho
    for (const duongDan of [`/kho-tep/${tep.duong_dan}`, `/${tep.duong_dan}`, `/../kho-tep/${tep.duong_dan}`, `/%2e%2e/kho-tep/${tep.duong_dan}`, '/.env', '/../.env', '/src/server.js']) {
      const kq = await fetch(`${he.diaChi}${duongDan}`, { headers: { cookie: nguoi['hv.minhanh'].cookie } });
      assert.equal(kq.status, 404, duongDan);
    }
  });

  test('Tệp lớn hơn 50 MB bị từ chối, đúng 50 MB thì nhận', async () => {
    const id = MAU.daChapThuan;
    const pdf = (soByte) => { const b = Buffer.alloc(soByte, 32); b.write('%PDF-1.7\n'); return b; };
    const toiDa = 50 * 1024 * 1024;
    const quaLon = await nguoi['hv.minhanh'].taiLen(`/luan-van/${id}/nop`, { ...tepLuanVan(), luanVan: [pdf(toiDa + 1), 'to.pdf'] });
    assert.equal(quaLon.ma, 400);
    assert.match(quaLon.duLieu.truongLoi.luanVan, /50 MB/);
    const vuaDu = await nguoi['hv.minhanh'].taiLen(`/luan-van/${id}/nop`, { ...tepLuanVan(), luanVan: [pdf(toiDa), 'to.pdf'] });
    assert.equal(vuaDu.ma, 200, JSON.stringify(vuaDu.duLieu));
  });

  test('Tên tệp tiếng Việt được giữ nguyên, thư mục tạm luôn được dọn', async () => {
    const [[tep]] = await nhomKetNoi.query("SELECT * FROM tep_dinh_kem WHERE ma_de_tai = ? AND loai_tep = 'MINH_CHUNG_LUAN_VAN'", [MAU.daChapThuan]);
    assert.equal(tep.ten_tep, 'Minh chứng bản sửa.pdf');
    assert.deepEqual(await fs.readdir(`${khoTep}/tam`), []);
  });
});

describe('Tin cậy', () => {
  test('Hai người cùng duyệt một giấy: chỉ một lần được ghi nhận', async () => {
    const truoc = await demLichSu(MAU.choGvhd);
    const kq = await Promise.all(Array.from({ length: 8 }, () => nguoi['gvhd.hung'].post(`/de-tai/${MAU.choGvhd}/xet-duyet`, { ketQua: 'CHAP_THUAN' })));
    assert.deepEqual(kq.map((k) => k.ma).sort(), [200, 409, 409, 409, 409, 409, 409, 409]);
    assert.equal(await trangThaiGiay(MAU.choGvhd), 'CHO_DON_VI');
    assert.equal(await demLichSu(MAU.choGvhd), truoc + 1);
  });

  test('Tiếp nhận 10 giấy cùng lúc: mã hồ sơ không trùng và liên tiếp', async () => {
    const cacMa = [];
    for (let i = 0; i < 10; i += 1) {
      const { deTai } = (await nguoi['hv.minhanh'].post('/de-tai', giayDuMuc())).duLieu;
      cacMa.push(deTai.maDeTai);
    }
    await nhomKetNoi.query("UPDATE giay_de_nghi SET trang_thai = 'CHO_TIEP_NHAN', lan_gui = 1 WHERE ma_de_tai IN (?)", [cacMa]);
    const kq = await Promise.all(cacMa.map((id) => nguoi['qldt.thao'].post(`/de-tai/${id}/tiep-nhan`)));
    const cacSo = kq.map((k) => { assert.equal(k.ma, 200, JSON.stringify(k.duLieu)); return Number(k.duLieu.deTai.maHoSo.split('-')[2]); }).sort((a, b) => a - b);
    assert.deepEqual(cacSo, Array.from({ length: 10 }, (_, i) => cacSo[0] + i));
  });

  test('Lỗi giữa chừng khi tiếp nhận luận văn: không có gì được lưu dở', async () => {
    const id = MAU.luanVanChoNhan;
    const kho = he.ungDung.dichVu.thongBaoRepository;
    const goc = kho.them;
    const truoc = await demLichSu(id);
    // Ngắt kết nối MySQL ngay sau khi đã ghi luận văn, giấy biên nhận và lịch sử, trước khi hoàn tất giao dịch.
    kho.them = async (thongBao, ketNoi) => {
      const quanTri = await mysql.createConnection(cauHinh.mysql);
      await quanTri.query('KILL ?', [ketNoi.threadId]);
      await quanTri.end();
      return goc.call(kho, thongBao, ketNoi);
    };
    const ghiLoi = console.error;
    console.error = () => {};
    try {
      assert.equal((await nguoi['qldt.thao'].post(`/luan-van/${id}/tiep-nhan`, { daNhanTep: true, daNhanBanIn: true })).ma, 500);
    } finally {
      kho.them = goc;
      console.error = ghiLoi;
    }
    const { luanVan, giayBienNhan } = (await nguoi['qldt.thao'].get(`/luan-van/${id}`)).duLieu;
    assert.equal(luanVan.trangThai, 'CHO_TIEP_NHAN');
    assert.equal(giayBienNhan, null);
    assert.equal(await demLichSu(id), truoc);
    // Hệ thống vẫn dùng tiếp được sau sự cố.
    const lai = await nguoi['qldt.thao'].post(`/luan-van/${id}/tiep-nhan`, { daNhanTep: true, daNhanBanIn: true });
    assert.equal(lai.ma, 200);
    assert.equal(lai.duLieu.giayBienNhan.soBienNhan, '120/GBN-TTHL');
  });

  test('Lỗi cơ sở dữ liệu khi nộp hồ sơ: tệp đã chép vào kho cũng được xóa', async () => {
    const [id] = (await nguoi['hv.minhanh'].get('/de-tai')).duLieu.deTai.filter((dt) => dt.hanhDong.includes('NOP_DAO_DUC')).map((dt) => dt.maDeTai);
    const kho = he.ungDung.dichVu.tepDinhKemRepository;
    const goc = kho.them;
    kho.them = async () => { throw new Error('Lỗi giả để kiểm thử'); };
    const ghiLoi = console.error;
    console.error = () => {};
    try {
      assert.equal((await nguoi['hv.minhanh'].taiLen(`/ho-so-dao-duc/${id}/nop`, tepDaoDuc())).ma, 500);
    } finally {
      kho.them = goc;
      console.error = ghiLoi;
    }
    assert.deepEqual(await fs.readdir(`${khoTep}/${id}`), []);
    assert.equal((await nguoi['hv.minhanh'].get(`/ho-so-dao-duc/${id}`)).duLieu.hoSo.trangThai, 'CHUA_NOP');
  });

  test('Lịch sử chỉ được thêm, cơ sở dữ liệu chặn sửa và xóa', async () => {
    await assert.rejects(nhomKetNoi.query("UPDATE lich_su_xu_ly SET y_kien = 'sửa' WHERE ma_lich_su = 1"), /chi duoc them/);
    await assert.rejects(nhomKetNoi.query('DELETE FROM lich_su_xu_ly WHERE ma_lich_su = 1'), /chi duoc them/);
  });
});

describe('Quy tắc bổ sung', () => {
  test('Đã có giấy gửi đi thì không đổi được khóa học và trường', async () => {
    const kq = await nguoi['hv.minhanh'].post('/de-tai', giayDuMuc({ khoaHoc: 'Khóa khác' }));
    assert.equal(kq.ma, 409);
  });

  test('Dữ liệu sai dạng bị từ chối với mã 400, không gây lỗi 500', async () => {
    const hv = nguoi['hv.minhanh'];
    const sai = [{ ngayBatDau: '2027-02-30' }, { maDonVi: 999 }, { maGvhd: 1 }, { nhomDeTai: 'toString' }, { tenDeTai: 'a'.repeat(501) }];
    for (const thayDoi of sai) assert.equal((await hv.post('/de-tai', giayDuMuc(thayDoi))).ma, 400, JSON.stringify(thayDoi));
    assert.equal((await hv.post('/de-tai', giayDuMuc({ tenDeTai: { a: 1 }, maDonVi: [1, 2], bvChuTri: 'x' }))).ma, 201); // sai kiểu thì coi như để trống
    assert.equal((await hv.get('/de-tai/abc')).ma, 404);
    assert.equal((await hv.get('/de-tai/99999')).ma, 404);
    assert.equal((await nguoi['hddd.bao'].post(`/ho-so-dao-duc/${MAU.choQuyetDinh}/quyet-dinh`, { ketQua: 'CHAP_THUAN', ngayQuyetDinh: '2999-01-01' })).ma, 400);
    const la = new NguoiGoi(he.diaChi);
    for (const than of [{}, { email: { a: 1 }, matKhau: { b: 1 } }, []]) assert.equal((await la.post('/dang-nhap', than)).ma, 400);
  });

  test('Danh sách chia trang 20 dòng, không thiếu và không lặp đề tài', async () => {
    const hv = nguoi['hv.minhanh'];
    for (let i = 0; i < 25; i += 1) await hv.post('/de-tai', giayDuMuc());
    const dau = (await hv.get('/de-tai')).duLieu;
    assert.equal(dau.deTai.length, 20);
    const tatCa = [];
    for (let trang = 1; trang <= dau.soTrang; trang += 1) tatCa.push(...(await hv.get(`/de-tai?trang=${trang}`)).duLieu.deTai.map((dt) => dt.maDeTai));
    assert.equal(tatCa.length, dau.tongSo);
    assert.equal(new Set(tatCa).size, dau.tongSo);
    assert.deepEqual((await hv.get('/de-tai?trang=999')).duLieu.deTai, []);
  });

  test('Mỗi cách lọc trên menu trả về đúng hồ sơ', async () => {
    const loc = async (ten, cach) => (await nguoi[ten].get(`/de-tai?loc=${cach}`)).duLieu.deTai.map((dt) => dt.maDeTai).filter((id) => id <= 11).sort((a, b) => a - b);
    assert.deepEqual(await loc('hv.thuylinh', 'moBuoc3'), [1, 3, 4]);
    assert.deepEqual(await loc('hv.thuylinh', 'moBuoc6'), [1, 4]);
    assert.deepEqual(await loc('hv.thuylinh', 'choXuLy'), [10]); // giấy bị trả lại
    assert.deepEqual(await loc('qldt.thao', 'giayChoTiepNhan'), [8]);
    assert.deepEqual(await loc('tky.huong', 'choXuLy'), [3]);
    assert.deepEqual(await loc('tky.huong', 'daXuLy'), [1, 2, 4, 5, 6, 7]);
    assert.deepEqual(await loc('hddd.bao', 'choXuLy'), [7]);
    assert.deepEqual(await loc('hddd.bao', 'daXuLy'), [1, 2, 4, 5, 6]);
  });

  test('Ký tự % trong ô tìm kiếm là chữ bình thường, tìm được không dấu', async () => {
    const tim = async (tuKhoa) => (await nguoi['qldt.thao'].get(`/luu-tru?tuKhoa=${encodeURIComponent(tuKhoa)}`)).duLieu.hoSo.length;
    assert.equal(await tim('%'), 0);
    assert.equal(await tim('huyet ap'), 1);
  });
});
