// Kiểm thử lớp service với repository giả, không cần MySQL (mức "Kiểm thử đơn vị" ở Bảng 8.2).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DeTai } from '../../src/entities/DeTai.js';
import { GiayDeNghi } from '../../src/entities/GiayDeNghi.js';
import { GiayDeNghiService } from '../../src/services/GiayDeNghiService.js';
import { LuanVanService } from '../../src/services/LuanVanService.js';
import { XacThucService } from '../../src/services/XacThucService.js';
import { laNgayHopLe } from '../../src/tien-ich/dong-ho.js';

function dung({ trangThai, trongPhamVi = true }) {
  const nhatKy = { lichSu: [], thongBao: [] };
  const deTai = new DeTai({
    maDeTai: 1, tenDeTai: 'Đề tài thử', hocVien: { maNguoiDung: 10, hoTen: 'A' }, gvhd: { maNguoiDung: 20 }, donVi: { maDonVi: 5 }, giayDeNghi: new GiayDeNghi({ trangThai }),
  });
  const deTaiRepository = {
    timVaKhoa: async () => deTai,
    trongPhamViXem: async () => trongPhamVi,
    soHoSoLonNhat: async () => 14,
    luu: async (dt, lichSu) => { nhatKy.lichSu.push(lichSu); },
  };
  const thongBaoService = Object.fromEntries(['gui', 'guiCapDangCho', 'guiHocVienVaGvhd'].map((ten) => [ten, async (ai, noiDung) => { nhatKy.thongBao.push([ten, noiDung]); }]));
  const service = new GiayDeNghiService({
    deTaiRepository, thongBaoService, xacThucService: new XacThucService({ deTaiRepository }), giaoDich: (congViec) => congViec({}),
  });
  return { service, deTai, nhatKy };
}

const gvhd = { maNguoiDung: 20, vaiTro: 'GVHD' };

test('xetDuyet: chấp thuận thì chuyển cấp, ghi một dòng lịch sử và báo cấp tiếp theo', async () => {
  const { service, deTai, nhatKy } = dung({ trangThai: 'CHO_GVHD' });
  await service.xetDuyet(gvhd, 1, 'CHAP_THUAN', ' Đồng ý ');
  assert.equal(deTai.giayDeNghi.trangThai, 'CHO_DON_VI');
  assert.equal(nhatKy.lichSu.length, 1);
  assert.deepEqual([nhatKy.lichSu[0].trangThaiTruoc, nhatKy.lichSu[0].trangThaiSau, nhatKy.lichSu[0].yKien], ['CHO_GVHD', 'CHO_DON_VI', 'Đồng ý']);
  assert.equal(nhatKy.thongBao[0][0], 'guiCapDangCho');
});

test('xetDuyet: trả lại không lý do, sai cấp, sai vai trò hoặc ngoài phạm vi đều không lưu gì', async () => {
  const thu = async (nguoiDung, tuyChon, ketQua, maHttp) => {
    const { service, nhatKy } = dung(tuyChon);
    await assert.rejects(service.xetDuyet(nguoiDung, 1, ketQua, ''), { maHttp });
    assert.deepEqual(nhatKy, { lichSu: [], thongBao: [] });
  };
  await thu(gvhd, { trangThai: 'CHO_GVHD' }, 'TRA_LAI', 400);
  await thu(gvhd, { trangThai: 'CHO_GVHD' }, 'LINH_TINH', 400);
  await thu(gvhd, { trangThai: 'CHO_BAN_GIAM_DOC' }, 'CHAP_THUAN', 409);
  await thu({ maNguoiDung: 10, vaiTro: 'HOC_VIEN' }, { trangThai: 'CHO_GVHD' }, 'CHAP_THUAN', 403);
  await thu(gvhd, { trangThai: 'CHO_GVHD', trongPhamVi: false }, 'CHAP_THUAN', 403);
});

test('tiepNhan: cấp mã hồ sơ tiếp theo trong năm', async () => {
  const { service, deTai } = dung({ trangThai: 'CHO_TIEP_NHAN' });
  await service.tiepNhan({ maNguoiDung: 30, vaiTro: 'PHONG_QLDT' }, 1);
  assert.match(deTai.maHoSo, /^HS-\d{4}-015$/);
});

test('tinhHanLuu: cộng 5 năm, kể cả ngày 29/02', () => {
  const service = new LuanVanService({});
  assert.equal(service.tinhHanLuu('2027-03-15'), '2032-03-15');
  assert.equal(service.tinhHanLuu('2026-12-31'), '2031-12-31');
  assert.equal(service.tinhHanLuu('2028-02-29'), '2033-02-28');
});

test('laNgayHopLe: chỉ nhận ngày có thật', () => {
  assert.ok(laNgayHopLe('2028-02-29'));
  for (const sai of ['2027-02-29', '15/03/2027', '', null, 20270315]) assert.equal(laNgayHopLe(sai), false);
});
