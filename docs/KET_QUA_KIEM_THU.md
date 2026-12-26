# Kết quả kiểm thử

Chạy ngày 26/12/2026 với Node.js 22.24 (chạy lại toàn bộ kiểm thử tự động với Node.js 24.24), MySQL 8.0.46 trên Linux. Chạy lại bằng `npm run kiem-thu` và `npm run do-tai`.

| Nhóm | Số kiểm thử | Đạt | Tệp |
| --- | --- | --- | --- |
| 25 ca của phụ lục A, qua API | 25 | 25 | `kiem-thu/api/25-ca-kiem-thu.test.js` |
| Kịch bản A.2, trọn một đề tài qua bảy vai trò | 1 (6 phần) | 1 | `kiem-thu/api/kich-ban-tron-de-tai.test.js` |
| Phân quyền, kho tệp, tin cậy | 20 | 20 | `kiem-thu/api/phan-quyen-va-tin-cay.test.js` |
| Kiểm thử đơn vị, gồm nội dung BM1 và BM2 | 17 | 17 | `kiem-thu/don-vi/` |
| Thao tác giao diện của bảy vai trò | 6 | 6 | `kiem-thu/giao-dien/thao-tac.test.js` |
| Bộ Postman, 65 yêu cầu và 83 lần kiểm tra | 83 | 83 | `postman/`, chạy bằng newman |

## 25 ca kiểm thử

| Mã | Kết quả thực tế | Đạt |
| --- | --- | --- |
| TC-01 | Vào danh sách, chỉ có đề tài của học viên đăng nhập | Đạt |
| TC-02 | Mã 401, sai email và sai mật khẩu nhận cùng một câu báo | Đạt |
| TC-03 | Mã 403, trạng thái vẫn là Chờ GVHD | Đạt |
| TC-04 | Lưu ở trạng thái Bản nháp, số lần gửi bằng 0, thiếu tên thì hiện "(Chưa đặt tên đề tài)" | Đạt |
| TC-05 | Mã 400, báo đúng từng mục còn thiếu, giấy vẫn là bản nháp | Đạt |
| TC-06 | Mã 400, báo ở mục ngày kết thúc. Thử cả trường hợp hai ngày trùng nhau | Đạt |
| TC-07 | Chờ GVHD, số lần gửi bằng 1, có lịch sử. Sửa lúc này nhận mã 409 | Đạt |
| TC-08 | Lần lượt Chờ đơn vị, Chờ Ban Giám đốc, Chờ tiếp nhận | Đạt |
| TC-09 | Mã 400, trạng thái không đổi | Đạt |
| TC-10 | Về Chờ GVHD, số lần gửi bằng 2, lý do còn trong lịch sử | Đạt |
| TC-11 | Có mã dạng HS-2026-015, sửa nội dung nhận mã 409 | Đạt |
| TC-12 | Mã 403, câu trả lời không có nội dung đề tài | Đạt |
| TC-13 | Tệp PDF đủ mục, đúng thứ tự BM1, chữ tiếng Việt đọc lại đúng | Đạt |
| TC-14 | Mã 409, nêu rõ giấy đề nghị chưa được tiếp nhận | Đạt |
| TC-15 | Mã 400 với tệp .txt và cả tệp giả đuôi .pdf, hồ sơ không được tạo | Đạt |
| TC-16 | Cần bổ sung, học viên có thông báo kèm nội dung, nộp lại được | Đạt |
| TC-17 | Lưu kết quả và ngày, học viên được nộp luận văn | Đạt |
| TC-18 | Mã 400 khi từ chối hoặc cần sửa mà thiếu lý do, trạng thái không đổi | Đạt |
| TC-19 | Trưởng Khoa có thêm một thông báo chưa đọc | Đạt |
| TC-20 | Mã 409 với đúng đề tài đã bị từ chối | Đạt |
| TC-21 | Chờ tiếp nhận, tải lên tệp PDF thật, giữ đúng tên tiếng Việt | Đạt |
| TC-22 | Mã 409 khi thiếu một trong hai ô, trạng thái không đổi | Đạt |
| TC-23 | Có số dạng 120/GBN-TTHL, PDF đúng tên học viên và tên đề tài | Đạt |
| TC-24 | Tiếp nhận 15/03/2027 thì hạn lưu 15/03/2032. Ngày tiếp nhận được giả lập bằng cấu hình | Đạt |
| TC-25 | Chỉ hiện HS-2020-042, bỏ lọc thì danh sách như cũ | Đạt |

## Tiêu chí thành công

| Mã | Kết quả | Căn cứ |
| --- | --- | --- |
| TT-01 | Đạt | Kịch bản A.2 chạy trọn trên cùng một đề tài, có thêm nhánh trả lại ở từng cấp |
| TT-02 | Đạt | Thử mọi trạng thái với mọi thao tác, chỉ các dòng của Bảng 7.3 được chấp nhận |
| TT-03 | Đạt | Trả lại, yêu cầu bổ sung, cần sửa và từ chối đều bị chặn khi thiếu lý do |
| TT-04 | Đạt | 12 tài khoản mở chéo 11 đề tài qua bốn điểm cuối, ngoài phạm vi đều nhận 403 |
| TT-05 | Đạt | Chữ trong PDF được đọc lại và so thứ tự với mẫu gốc, đã xem hình từng trang |
| TT-06 | Đạt trên máy kiểm thử | Xem bên dưới |

## Đo tải (TT-06)

50 người dùng cùng lúc trong 20 giây, 1.011 đề tài, mỗi lần mở trang gồm 23 yêu cầu như lần đầu vào trang. Mỗi người mở hết trang này đến trang khác, không nghỉ.

| Lần đo | Trang | Số lần mở | Ở giữa | 95% dưới | Lâu nhất |
| --- | --- | --- | --- | --- | --- |
| 1 | Danh sách | 950 | 0,50 s | 0,73 s | 2,76 s |
| 1 | Chi tiết | 950 | 0,52 s | 0,71 s | 1,14 s |
| 2 | Danh sách | 1.058 | 0,44 s | 0,73 s | 0,99 s |
| 2 | Chi tiết | 1.058 | 0,47 s | 0,64 s | 0,77 s |
| 3 | Danh sách | 1.083 | 0,44 s | 0,69 s | 1,52 s |
| 3 | Chi tiết | 1.083 | 0,45 s | 0,59 s | 0,73 s |

Các lần đo trước đó:

- Khi danh sách chưa chia trang và máy chủ chạy chung tiến trình với phần đo thì **không đạt**, lần mở lâu nhất là 10,54 giây. Vì vậy danh sách được chia trang 20 dòng.
- Khi mỗi người gửi cùng lúc 22 yêu cầu thì có hai lần đo, lâu nhất là 1,57 giây và 3,13 giây. Trình duyệt chỉ mở tối đa 6 kết nối đến một máy chủ, nên phần đo được sửa lại theo mức này.

Lần mở lâu nhất rơi vào lúc 50 người vào trang cùng một thời điểm và còn khá sát mốc 3 giây, nên khi trình bày không nên nói là dư nhiều.

Số đo không gồm thời gian trình duyệt vẽ trang và độ trễ mạng, vì máy chủ và phần đo ở cùng một máy (4 nhân, 2,1 GHz). Khi đặt lên máy chủ thật thì cần đo lại.

## Tin cậy và bảo mật (Bảng 8.4)

- Ngắt kết nối MySQL giữa lúc tiếp nhận luận văn: trạng thái, giấy biên nhận và lịch sử đều giữ như trước khi bấm. Làm lại thì thành công.
- 8 yêu cầu duyệt cùng một giấy cùng lúc: một lần thành công, bảy lần nhận mã 409.
- 10 giấy tiếp nhận cùng lúc: mã hồ sơ liên tiếp, không trùng.
- Mở tệp bằng đường dẫn trực tiếp, kể cả dạng `/../kho-tep/...`: mã 404.
- Tệp đúng 50 MB được nhận, thêm 1 byte thì bị từ chối.

## Chưa kiểm thử

- **Xem bằng trình duyệt thật.** Thao tác giao diện được chạy tự động trên trang mô phỏng, chưa ai xem bố cục trên Chrome hoặc Edge.
- **Windows.** Mọi kết quả trên là chạy ở Linux.
- **Phục hồi bản sao lưu** và **người dùng thử** (Bảng 8.4).
- **Đo tải trên máy chủ thật.**
