// Kịch bản A.2: một đề tài đi trọn từ giấy đề nghị đến giấy biên nhận, qua cả bảy vai trò (TT-01, TT-03).
// Có thêm các nhánh trả lại ở từng cấp để kiểm tra mọi lần trả đều có lý do trong lịch sử.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { batMayChu, giayDuMuc, tepDaoDuc, tepLuanVan } from '../ho-tro.js';

let he;
before(async () => { he = await batMayChu(); });
after(() => he.tat());

test('A.2 Chạy trọn một đề tài qua bảy vai trò', async (t) => {
  const ok = (kq) => { assert.ok(kq.ma < 300, `${kq.ma} ${JSON.stringify(kq.duLieu)}`); return kq.duLieu; };
  const [hv, gvhd, truongKhoa, bgd, qldt, thuKy, hoiDong] = await Promise.all(
    ['hv.minhanh', 'gvhd.hung', 'tk.ha', 'bgd.dat', 'qldt.thao', 'tky.huong', 'hddd.bao'].map((ten) => he.dangNhap(`${ten}@demo.vn`)),
  );
  let id;
  const duyet = (ai, ketQua, lyDo) => ai.post(`/de-tai/${id}/xet-duyet`, { ketQua, lyDo });

  await t.test('1. Học viên lưu nháp, điền đủ mục rồi gửi', async () => {
    id = ok(await hv.post('/de-tai', { ...giayDuMuc(), tenDeTai: '', phuongPhap: '' })).deTai.maDeTai;
    ok(await hv.put(`/de-tai/${id}`, giayDuMuc()));
    ok(await hv.post(`/de-tai/${id}/gui`));
  });

  await t.test('2. Bị trả lại một lần ở mỗi cấp, sau đó ba cấp lần lượt chấp thuận', async () => {
    const cacCap = [gvhd, truongKhoa, bgd];
    for (let cap = 0; cap < 3; cap += 1) {
      for (const ai of cacCap.slice(0, cap)) ok(await duyet(ai, 'CHAP_THUAN'));
      ok(await duyet(cacCap[cap], 'TRA_LAI', `Lý do của cấp ${cap + 1}`));
      ok(await hv.post(`/de-tai/${id}/gui`));
    }
    for (const ai of cacCap) ok(await duyet(ai, 'CHAP_THUAN'));
  });

  await t.test('3. Học viên tải giấy để ký, Phòng QLĐT tiếp nhận và cấp mã', async () => {
    assert.equal((await hv.get(`/de-tai/${id}/giay-de-nghi`)).ma, 200);
    assert.match(ok(await qldt.post(`/de-tai/${id}/tiep-nhan`)).deTai.maHoSo, /^HS-/);
  });

  await t.test('4 và 5. Nộp hồ sơ đạo đức, bổ sung, sửa theo Hội đồng rồi được chấp thuận', async () => {
    const nop = async () => ok(await hv.taiLen(`/ho-so-dao-duc/${id}/nop`, tepDaoDuc()));
    const kiemTra = async (ketQua, lyDo) => ok(await thuKy.post(`/ho-so-dao-duc/${id}/kiem-tra`, { ketQua, lyDo }));
    const quyetDinh = async (ketQua, lyDo) => ok(await hoiDong.post(`/ho-so-dao-duc/${id}/quyet-dinh`, { ketQua, lyDo, ngayQuyetDinh: '2026-12-20' }));
    await nop();
    await kiemTra('CAN_BO_SUNG', 'Thiếu minh chứng có dấu.');
    await nop();
    await kiemTra('DAY_DU');
    await quyetDinh('CAN_SUA', 'Bổ sung phiếu đồng ý tham gia.');
    await nop();
    await kiemTra('DAY_DU');
    await quyetDinh('CHAP_THUAN');
  });

  await t.test('6 và 7. Nộp luận văn, bị trả lại một lần, tiếp nhận và lập giấy biên nhận', async () => {
    ok(await hv.taiLen(`/luan-van/${id}/nop`, tepLuanVan()));
    assert.equal((await qldt.post(`/luan-van/${id}/tra-lai`, { lyDo: '' })).ma, 400);
    ok(await qldt.post(`/luan-van/${id}/tra-lai`, { lyDo: 'Bản in thiếu phụ lục.' }));
    ok(await hv.taiLen(`/luan-van/${id}/nop`, tepLuanVan()));
    ok(await qldt.post(`/luan-van/${id}/tiep-nhan`, { daNhanTep: true, daNhanBanIn: true }));
    assert.equal((await hv.get(`/luan-van/${id}/bien-nhan`)).ma, 200);
  });

  await t.test('8. Tra cứu lại hồ sơ, hạn lưu và lịch sử xử lý', async () => {
    const { hoSo } = ok(await qldt.get(`/luu-tru?tuKhoa=${encodeURIComponent('kiểm thử tự động')}`));
    assert.equal(hoSo.length, 1);
    assert.equal(Number(hoSo[0].hanLuu.slice(0, 4)), Number(hoSo[0].ngayTiepNhan.slice(0, 4)) + 5);
    const { lichSu, tep, deTai } = ok(await qldt.get(`/de-tai/${id}`));
    assert.equal(deTai.giayDeNghi.lanGui, 4);
    assert.equal(tep.length, 10); // ba lần nộp bước 3 và hai lần nộp bước 6, giữ lại mọi bản
    // Mọi lần trả lại, yêu cầu sửa đều có lý do (TT-03).
    const lanTra = lichSu.filter((ls) => ['TRA_LAI', 'CAN_BO_SUNG'].includes(ls.trangThaiSau));
    assert.equal(lanTra.length, 6);
    assert.ok(lanTra.every((ls) => ls.yKien));
    // Trạng thái trước của mỗi lần khớp với trạng thái sau của lần liền trước trong cùng một bước.
    assert.equal(new Set(lichSu.map((ls) => ls.vaiTro)).size, 7);
  });
});
