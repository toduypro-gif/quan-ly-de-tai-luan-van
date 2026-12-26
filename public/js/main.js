// Điểm bắt đầu của giao diện: đọc địa chỉ sau dấu # rồi mở đúng trang (Hình 7.4).
import { api } from './api.js';
import { html } from './html.js';
import { Khung, cheDoDanhSach, coMuc, trangDau } from './khung.js';
import { TrangDangNhap } from './trang/TrangDangNhap.js';
import { TrangDanhSach } from './trang/TrangDanhSach.js';
import { TrangKiemTra } from './trang/TrangKiemTra.js';
import { TrangLapGiay } from './trang/TrangLapGiay.js';
import { TrangLuuTru } from './trang/TrangLuuTru.js';
import { TrangNopHoSo } from './trang/TrangNopHoSo.js';
import { TrangQuyetDinh } from './trang/TrangQuyetDinh.js';
import { TrangTheoDoi } from './trang/TrangTheoDoi.js';
import { TrangTiepNhan } from './trang/TrangTiepNhan.js';
import { TrangXetDuyet } from './trang/TrangXetDuyet.js';

const ungDung = document.getElementById('ung-dung');
let nguoiDung = null;
let khung = null;
let lanMo = 0; // bỏ kết quả của trang cũ nếu người dùng đã chuyển sang trang khác

// #/de-tai/{id}/{viec}
const TRANG_XU_LY = {
  sua: TrangLapGiay,
  'xet-duyet': TrangXetDuyet,
  'tiep-nhan-giay': TrangTiepNhan,
  'nop-ho-so': TrangNopHoSo,
  'kiem-tra': TrangKiemTra,
  'quyet-dinh': TrangQuyetDinh,
  'nop-luan-van': TrangNopHoSo,
  'tiep-nhan-luan-van': TrangTiepNhan,
};

function chonTrang(cacPhan) {
  const [muc, id, viec] = cacPhan;
  if (muc === 'de-tai' && id) {
    const Trang = viec ? TRANG_XU_LY[viec] : TrangTheoDoi;
    return Trang && new Trang({ id, viec, nguoiDung });
  }
  if (!coMuc(nguoiDung, muc)) return null;
  if (muc === 'lap-giay') return new TrangLapGiay({ nguoiDung });
  if (muc === 'luu-tru') return new TrangLuuTru();
  return new TrangDanhSach({ nguoiDung, cheDo: cheDoDanhSach(nguoiDung, muc) });
}

async function moTrang() {
  if (!nguoiDung) return;
  const lanNay = ++lanMo;
  const cacPhan = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (cacPhan.length === 0) cacPhan.push(trangDau(nguoiDung));
  khung.chonMuc(cacPhan.length === 1 ? cacPhan[0] : null);

  const o = khung.noiDung;
  const trang = chonTrang(cacPhan);
  try {
    khung.taiThongBao().catch(() => {});
    if (!trang) throw new Error('Không có trang này hoặc vai trò của bạn không dùng được.');
    await trang.taiDuLieu();
    if (lanNay !== lanMo || !nguoiDung) return;
    // Mỗi trang có một phần tử gốc riêng nên sự kiện của trang cũ mất theo.
    const goc = document.createElement('div');
    goc.innerHTML = trang.ve();
    o.replaceChildren(goc);
    trang.ganSuKien(goc);
    window.scrollTo(0, 0);
  } catch (loi) {
    if (lanNay !== lanMo || !nguoiDung) return;
    o.innerHTML = html`<div class="alert alert-danger">${loi.message}</div><a href="#/${trangDau(nguoiDung)}">Về danh sách</a>`;
  }
}

async function moDangNhap() {
  nguoiDung = null;
  lanMo += 1;
  const trang = new TrangDangNhap({
    khiDangNhap: (nd) => {
      window.history.replaceState(null, '', `#/${trangDau(nd)}`);
      vaoHeThong(nd);
    },
  });
  await trang.taiDuLieu();
  ungDung.innerHTML = trang.ve();
  trang.ganSuKien(ungDung);
}

function vaoHeThong(nd) {
  nguoiDung = nd;
  khung = new Khung({
    nguoiDung,
    khiDangXuat: async () => {
      await api.post('/dang-xuat').catch(() => {});
      window.history.replaceState(null, '', window.location.pathname);
      moDangNhap();
    },
  });
  khung.ve(ungDung);
  moTrang();
}

window.addEventListener('hashchange', moTrang);
window.addEventListener('het-phien', () => { if (nguoiDung) moDangNhap(); });

try {
  vaoHeThong((await api.get('/toi')).nguoiDung);
} catch {
  await moDangNhap();
}
