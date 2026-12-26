// Danh sách điểm cuối API. Phần đầu là đúng 21 điểm cuối ở Bảng B.1 của báo cáo,
// phần cuối là các điểm cuối phụ mà giao diện cần thêm.
import { Router } from 'express';
import { batBuocDangNhap } from './middlewares/xac-thuc.js';

export function taoTuyen({ xacThuc, giayDeNghi, hoSoDaoDuc, luanVan, luuTru, thongBao, tep }, xacThucService) {
  const tuyen = Router();

  // Không cần đăng nhập
  tuyen.post('/dang-nhap', xacThuc.dangNhap);
  tuyen.get('/tai-khoan-mau', xacThuc.taiKhoanMau); // bổ sung

  // Từ đây trở xuống phải đăng nhập
  tuyen.use(batBuocDangNhap(xacThucService));

  // Bước 1. Giấy đề nghị
  tuyen.get('/de-tai', giayDeNghi.danhSach);
  tuyen.get('/de-tai/:id', giayDeNghi.xemChiTiet);
  tuyen.post('/de-tai', giayDeNghi.taoNhap);
  tuyen.put('/de-tai/:id', giayDeNghi.luuNhap);
  tuyen.post('/de-tai/:id/gui', giayDeNghi.gui);
  tuyen.post('/de-tai/:id/xet-duyet', giayDeNghi.xetDuyet);
  tuyen.post('/de-tai/:id/tiep-nhan', giayDeNghi.tiepNhan);
  tuyen.get('/de-tai/:id/giay-de-nghi', giayDeNghi.taiGiayDeNghi);

  // Bước 3. Hồ sơ đạo đức
  tuyen.get('/ho-so-dao-duc/:id', hoSoDaoDuc.xem);
  tuyen.post('/ho-so-dao-duc/:id/nop', hoSoDaoDuc.nop);
  tuyen.post('/ho-so-dao-duc/:id/kiem-tra', hoSoDaoDuc.kiemTra);
  tuyen.post('/ho-so-dao-duc/:id/quyet-dinh', hoSoDaoDuc.quyetDinh);

  // Bước 6. Luận văn và lưu trữ
  tuyen.get('/luan-van/:id', luanVan.xem);
  tuyen.post('/luan-van/:id/nop', luanVan.nop);
  tuyen.post('/luan-van/:id/tiep-nhan', luanVan.tiepNhan);
  tuyen.post('/luan-van/:id/tra-lai', luanVan.traLai);
  tuyen.get('/luan-van/:id/bien-nhan', luanVan.taiBienNhan);
  tuyen.get('/luu-tru', luuTru.timKiem);

  // Thông báo
  tuyen.get('/thong-bao', thongBao.danhSach);
  tuyen.post('/thong-bao/:maThongBao/da-doc', thongBao.danhDauDaDoc);

  // Bổ sung ngoài Bảng B.1
  tuyen.post('/dang-xuat', xacThuc.dangXuat);
  tuyen.get('/toi', xacThuc.toi); // người đang đăng nhập, dùng khi tải lại trang
  tuyen.get('/danh-muc', giayDeNghi.danhMuc); // Khoa/Phòng, GVHD, nhóm đề tài cho biểu mẫu
  tuyen.get('/tep/:maTep', tep.xem); // mở tệp đã nộp, có kiểm tra quyền

  return tuyen;
}
