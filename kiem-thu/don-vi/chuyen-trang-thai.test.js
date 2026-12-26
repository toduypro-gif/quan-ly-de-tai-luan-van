// Quy tắc chuyển trạng thái theo Bảng 7.3. Không cần MySQL.
// Bảng dưới đây chép lại đúng các dòng hợp lệ, mọi cách kết hợp khác phải bị từ chối.
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { DeTai } from '../../src/entities/DeTai.js';
import { GiayDeNghi } from '../../src/entities/GiayDeNghi.js';
import { HoSoDaoDuc } from '../../src/entities/HoSoDaoDuc.js';
import { LuanVan } from '../../src/entities/LuanVan.js';
import { DAO_DUC, GIAY, LUAN_VAN } from '../../src/hang-so.js';

const LUC = '2026-12-26 09:00:00';
const canBo = (vaiTro) => ({ vaiTro });
const DU = { daNhanTep: true, daNhanBanIn: true };

/** Thử mọi trạng thái với mọi thao tác, so với danh sách các lần chuyển hợp lệ. */
function kiemTraBang(Lop, cacTrangThai, thaoTac, hopLe) {
  for (const tu of cacTrangThai) {
    for (const [ten, lam] of Object.entries(thaoTac)) {
      const hoSo = new Lop({ trangThai: tu });
      const den = hopLe[`${tu} ${ten}`];
      if (den) {
        lam(hoSo);
        assert.equal(hoSo.trangThai, den, `${tu} ${ten}`);
      } else {
        assert.throws(() => lam(hoSo), { maHttp: 409 }, `${tu} ${ten} phải bị từ chối`);
        assert.equal(hoSo.trangThai, tu); // trạng thái giữ nguyên
      }
    }
  }
}

describe('Bảng 7.3', () => {
  test('Giấy đề nghị', () => {
    kiemTraBang(GiayDeNghi, Object.values(GIAY), {
      gui: (g) => g.gui(LUC),
      'GVHD chấp thuận': (g) => g.chapThuan(canBo('GVHD')),
      'đơn vị chấp thuận': (g) => g.chapThuan(canBo('TRUONG_DON_VI')),
      'BGĐ chấp thuận': (g) => g.chapThuan(canBo('BAN_GIAM_DOC')),
      'GVHD trả lại': (g) => g.traLai(canBo('GVHD'), 'lý do'),
      'đơn vị trả lại': (g) => g.traLai(canBo('TRUONG_DON_VI'), 'lý do'),
      'BGĐ trả lại': (g) => g.traLai(canBo('BAN_GIAM_DOC'), 'lý do'),
      'tiếp nhận': (g) => g.tiepNhan(LUC),
    }, {
      'NHAP gui': GIAY.CHO_GVHD,
      'TRA_LAI gui': GIAY.CHO_GVHD,
      'CHO_GVHD GVHD chấp thuận': GIAY.CHO_DON_VI,
      'CHO_DON_VI đơn vị chấp thuận': GIAY.CHO_BAN_GIAM_DOC,
      'CHO_BAN_GIAM_DOC BGĐ chấp thuận': GIAY.CHO_TIEP_NHAN,
      'CHO_GVHD GVHD trả lại': GIAY.TRA_LAI,
      'CHO_DON_VI đơn vị trả lại': GIAY.TRA_LAI,
      'CHO_BAN_GIAM_DOC BGĐ trả lại': GIAY.TRA_LAI,
      'CHO_TIEP_NHAN tiếp nhận': GIAY.DA_TIEP_NHAN,
    });
  });

  test('Hồ sơ đạo đức', () => {
    kiemTraBang(HoSoDaoDuc, [null, ...Object.values(DAO_DUC)], {
      nop: (h) => h.nop(LUC),
      'đủ hồ sơ': (h) => h.xacNhanDayDu(),
      'bổ sung': (h) => h.yeuCauBoSung('thiếu'),
      'chấp thuận': (h) => h.ghiQuyetDinh('CHAP_THUAN', null, '2026-12-26'),
      'cần sửa': (h) => h.ghiQuyetDinh('CAN_SUA', 'lý do', '2026-12-26'),
      'từ chối': (h) => h.ghiQuyetDinh('TU_CHOI', 'lý do', '2026-12-26'),
    }, {
      'null nop': DAO_DUC.CHO_THU_KY,
      'CAN_BO_SUNG nop': DAO_DUC.CHO_THU_KY,
      'CHO_THU_KY đủ hồ sơ': DAO_DUC.CHO_QUYET_DINH,
      'CHO_THU_KY bổ sung': DAO_DUC.CAN_BO_SUNG,
      'CHO_QUYET_DINH chấp thuận': DAO_DUC.DA_CHAP_THUAN,
      'CHO_QUYET_DINH cần sửa': DAO_DUC.CAN_BO_SUNG,
      'CHO_QUYET_DINH từ chối': DAO_DUC.TU_CHOI,
    });
  });

  test('Luận văn', () => {
    kiemTraBang(LuanVan, [null, ...Object.values(LUAN_VAN)], {
      nop: (l) => l.nop(LUC),
      'tiếp nhận': (l) => l.tiepNhan(DU, '2026-12-26', '2031-12-26'),
      'trả lại': (l) => l.traLai('lý do'),
    }, {
      'null nop': LUAN_VAN.CHO_TIEP_NHAN,
      'TRA_LAI nop': LUAN_VAN.CHO_TIEP_NHAN,
      'CHO_TIEP_NHAN tiếp nhận': LUAN_VAN.DA_TIEP_NHAN,
      'CHO_TIEP_NHAN trả lại': LUAN_VAN.TRA_LAI,
    });
  });
});

test('Mỗi lần gửi lại thì số lần gửi tăng thêm 1', () => {
  const giay = new GiayDeNghi();
  giay.gui(LUC);
  giay.traLai(canBo('GVHD'), 'lý do');
  giay.gui(LUC);
  assert.equal(giay.lanGui, 2);
});

test('Không chấp thuận mà thiếu lý do thì báo lỗi 400 và không đổi trạng thái', () => {
  const giay = new GiayDeNghi({ trangThai: GIAY.CHO_GVHD });
  const hoSo = new HoSoDaoDuc({ trangThai: DAO_DUC.CHO_QUYET_DINH });
  const luanVan = new LuanVan({ trangThai: LUAN_VAN.CHO_TIEP_NHAN });
  assert.throws(() => giay.traLai(canBo('GVHD'), null), { maHttp: 400 });
  assert.throws(() => hoSo.ghiQuyetDinh('TU_CHOI', null, '2026-12-26'), { maHttp: 400 });
  assert.throws(() => luanVan.traLai(null), { maHttp: 400 });
  assert.deepEqual([giay.trangThai, hoSo.trangThai, luanVan.trangThai], [GIAY.CHO_GVHD, DAO_DUC.CHO_QUYET_DINH, LUAN_VAN.CHO_TIEP_NHAN]);
});

test('Điều kiện sang bước 3 và bước 6', () => {
  const deTai = (giay, daoDuc) => new DeTai({
    hocVien: {}, giayDeNghi: new GiayDeNghi({ trangThai: giay }), hoSoDaoDuc: daoDuc && new HoSoDaoDuc({ trangThai: daoDuc }),
  });
  for (const tt of Object.values(GIAY)) assert.equal(deTai(tt).duocNopHoSoDaoDuc(), tt === GIAY.DA_TIEP_NHAN);
  assert.equal(deTai(GIAY.DA_TIEP_NHAN).duocNopLuanVan(), false);
  for (const tt of Object.values(DAO_DUC)) assert.equal(deTai(GIAY.DA_TIEP_NHAN, tt).duocNopLuanVan(), tt === DAO_DUC.DA_CHAP_THUAN);
});
