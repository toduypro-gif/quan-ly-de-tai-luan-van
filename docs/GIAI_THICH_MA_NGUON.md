# Giải thích mã nguồn

Tài liệu này giúp các bạn trong nhóm tìm nhanh phần mã ứng với từng phần của báo cáo.

## Một yêu cầu đi qua những đâu

Ví dụ GVHD bấm **Gửi kết quả** để chấp thuận (UC-02, Hình 6.4):

1. `public/js/trang/TrangXetDuyet.js` gọi `POST /api/de-tai/9/xet-duyet` với `{ ketQua, lyDo }`.
2. `src/tuyen.js` cho yêu cầu qua `batBuocDangNhap`. Chưa đăng nhập thì trả 401 ngay.
3. `GiayDeNghiController.xetDuyet` đọc dữ liệu rồi gọi service. Controller không có quy tắc nào.
4. `GiayDeNghiService.xetDuyet` mở một giao dịch, sau đó lần lượt:
   - khóa đề tài bằng `SELECT ... FOR UPDATE` để hai người không xử lý cùng lúc,
   - kiểm tra người này có được xem đề tài và có phải người duyệt không, sai thì 403,
   - gọi `GiayDeNghi.chapThuan()`, giấy không ở đúng cấp thì 409,
   - lưu trạng thái, lịch sử và thông báo.
5. Mọi bước đều xong thì `commit`. Có lỗi ở bất kỳ bước nào thì `rollback`, dữ liệu trở về như cũ.

## Báo cáo và mã nguồn

| Trong báo cáo | Trong mã nguồn |
| --- | --- |
| Bảng 7.2, 12 bảng và Bảng 7.1, 15 liên kết | `csdl/01_tao_bang.sql`, số liên kết ghi ở cuối mỗi khóa ngoại |
| Bảng 7.3, chuyển trạng thái | `entities/GiayDeNghi.js`, `HoSoDaoDuc.js`, `LuanVan.js` |
| Thứ tự ba cấp duyệt (RB-01) | `CAP_DUYET` trong `src/hang-so.js` |
| Hình 6.9, 6.15, 6.22, các lớp xử lý | `controllers/`, `services/`, `repositories/` cùng tên lớp |
| Bảng B.1, 21 điểm cuối | `src/tuyen.js` |
| US-13, đăng nhập và phân quyền | `services/XacThucService.js` |
| TT-04, phạm vi xem của từng vai trò | hàm `phamViXem` trong `repositories/DeTaiRepository.js` |
| US-14, thông báo | `services/ThongBaoService.js` |
| US-06 và US-11, BM1 và BM2 | `services/TaiLieuService.js` |
| GĐ-07, hạn lưu 5 năm | `congNamLuu` trong `src/tien-ich/dong-ho.js` |
| Hình 7.3, các trang | `public/js/trang/` |

## Câu hỏi hay gặp khi bảo vệ

**Vì sao không gọi thẳng API để bỏ qua một cấp được?** Giao diện chỉ hiện nút, còn quyền và trạng thái được kiểm tra lại ở service trong mỗi lần gọi. Ca TC-03 và `phan-quyen-va-tin-cay.test.js` kiểm tra việc này.

**Quy tắc ở service, vậy sao lớp thực thể cũng kiểm tra?** Lớp thực thể giữ các lần chuyển trạng thái của chính nó, đúng với các phương thức vẽ ở Hình 7.1. Service quyết định ai được làm, khi nào lưu và báo cho ai. Controller và giao diện không có quy tắc nào.

**401, 403, 409 khác nhau thế nào?** 401 là chưa đăng nhập. 403 là đã đăng nhập nhưng không có quyền. 409 là đúng quyền nhưng hồ sơ không ở trạng thái cho phép. 400 là dữ liệu gửi lên thiếu hoặc sai.

**Mật khẩu lưu ở đâu?** Bảng `nguoi_dung` chỉ có mật khẩu đã băm bằng bcrypt. Mật khẩu MySQL và khóa ký phiên nằm trong `.env`, không nằm trong mã nguồn.

**Vì sao không mở được tệp PDF bằng đường dẫn trực tiếp?** Thư mục `kho-tep` nằm ngoài `public`. Chỉ `GET /api/tep/{maTep}` đọc được tệp, và API này kiểm tra quyền xem đề tài trước.

**Hai nhân viên tiếp nhận cùng lúc có bị trùng mã không?** Không. Việc lấy số được khóa bằng `GET_LOCK` của MySQL nên người sau phải chờ, thêm vào đó cột `ma_ho_so` và `so_bien_nhan` là UNIQUE.

## Những điểm nhóm tự quyết định thêm

Các điểm này báo cáo chưa nêu rõ, nhóm nên biết để trả lời khi được hỏi.

- **Năm điểm cuối phụ** ngoài Bảng B.1: `/api/dang-xuat`, `/api/toi`, `/api/danh-muc`, `/api/tep/{maTep}` và `/api/tai-khoan-mau`.
- **Danh sách chia trang 20 dòng**, có tham số `trang` và `loc`. Khi đo tải với 1.000 đề tài, bản chưa chia trang không đạt TT-06.
- **Người đã xử lý vẫn xem lại được** hồ sơ mình từng xử lý, kể cả khi hồ sơ đã bị trả về.
- **Khóa học và trường** nằm ở bảng `hoc_vien`, dùng chung cho mọi giấy của học viên. Khi đã có giấy khác được gửi thì không cho đổi, để giấy đã khóa không bị thay đổi theo.
- **Nộp lại hồ sơ** thì các tệp cũ được giữ, màn hình hiện bản mới nhất.
- **Ngày quyết định** của Hội đồng không được ở tương lai.
- **Hết hạn lưu** nghĩa là hạn lưu đã qua trước hôm nay. Tiếp nhận ngày 29/02 thì hạn lưu là 28/02 nếu năm đích không nhuận.
- **BM1** có chỗ trống "cho đề án/luận văn tốt nghiệp ... của tôi", hệ thống điền khóa học của học viên vào đó.
