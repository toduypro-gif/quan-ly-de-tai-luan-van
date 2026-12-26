# Hệ thống Quản lý đề tài luận văn

Ứng dụng web hỗ trợ bước 1, bước 3 và bước 6 của Quy trình QTQL.NC2.3.1, kèm Chỉ thị 78/CT-BVNTW của Bệnh viện Nhi Trung ương. Đây là bài của Nhóm 2, mã lớp 176028, môn Phân tích và Thiết kế Hệ thống Phần mềm.

Dữ liệu trong mã nguồn đều là dữ liệu giả. Hệ thống này không phải của bệnh viện.

| Tầng | Công nghệ |
| --- | --- |
| Giao diện | HTML, Bootstrap 5, JavaScript |
| Xử lý nghiệp vụ | Node.js, Express |
| Dữ liệu | MySQL 8, tệp PDF lưu trong thư mục `kho-tep` không công khai |

## Cài đặt trên Windows

### Bước 1. Cài hai phần mềm

1. **Node.js**: tải bản **LTS** (bản 24 trở lên) ở nodejs.org, bấm Next đến hết.
2. **MySQL 8**: tải MySQL Community Server ở dev.mysql.com. Lúc cài, giữ cổng 3306 và **ghi lại mật khẩu của tài khoản root**.

Mở **Command Prompt** (bấm phím Windows, gõ `cmd`) rồi kiểm tra Node đã cài xong:

```
node -v
```

### Bước 2. Cài thư viện

Giải nén tệp zip, ví dụ vào `D:\quan-ly-de-tai-luan-van`, rồi gõ:

```
cd /d D:\quan-ly-de-tai-luan-van
npm install
```

### Bước 3. Tạo tệp cấu hình

```
copy .env.example .env
notepad .env
```

Điền ba dòng rồi lưu lại:

- `MYSQL_MAT_KHAU`: mật khẩu root ở bước 1. Nếu mật khẩu có dấu `#` thì đặt trong dấu nháy, ví dụ `MYSQL_MAT_KHAU="abc#123"`.
- `KHOA_BI_MAT`: một chuỗi bất kỳ từ 32 ký tự. Lệnh sau in ra một chuỗi ngẫu nhiên để chép vào:
  ```
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- `MAT_KHAU_MAU`: mật khẩu bạn tự đặt cho các tài khoản mẫu, từ 8 ký tự.

### Bước 4. Tạo cơ sở dữ liệu và chạy

```
npm run khoi-tao
npm start
```

Mở http://localhost:3000. Muốn dừng thì bấm `Ctrl + C` trong cửa sổ Command Prompt.

Những lần sau chỉ cần `npm start`. Muốn xóa hết dữ liệu và trở về dữ liệu mẫu ban đầu:

```
npm run khoi-tao -- --lam-lai
```

## Tài khoản mẫu

Tất cả dùng chung mật khẩu `MAT_KHAU_MAU` bạn đã đặt. Trang đăng nhập có ô chọn nhanh để điền sẵn email.

| Vai trò | Email |
| --- | --- |
| Học viên | hv.minhanh@demo.vn, hv.hailong@demo.vn, hv.thuylinh@demo.vn |
| Giáo viên hướng dẫn | gvhd.hung@demo.vn, gvhd.mai@demo.vn (ngoài bệnh viện) |
| Trưởng Khoa/giám đốc Trung tâm | tk.ha@demo.vn (Hồi sức tích cực), tk.khoa@demo.vn (Tim mạch), tk.yen@demo.vn (Sơ sinh) |
| Ban Giám đốc | bgd.dat@demo.vn |
| Phòng QLĐT | qldt.thao@demo.vn |
| Thư ký Hội đồng | tky.huong@demo.vn |
| Hội đồng Đạo đức | hddd.bao@demo.vn |

Dữ liệu mẫu có 11 đề tài, mỗi đề tài dừng ở một trạng thái khác nhau để thử ngay từng ca kiểm thử. Khi cần tệp để tải lên thì dùng các tệp trong thư mục `tep-mau`.

## Chạy trọn một đề tài (phụ lục A.2)

Có thể mở một cửa sổ ẩn danh cho mỗi vai trò để khỏi đăng xuất nhiều lần.

1. **hv.minhanh**: Lập giấy đề nghị, Lưu nháp, điền đủ mục (chọn Khoa Hồi sức tích cực và GVHD Lê Văn Hùng), Gửi giấy đề nghị.
2. **gvhd.hung**, **tk.ha**, **bgd.dat**: lần lượt mở đề tài, Xét duyệt, Gửi kết quả.
3. **hv.minhanh**: Tải giấy đề nghị (PDF). **qldt.thao**: Tiếp nhận giấy đề nghị, đề tài được cấp mã hồ sơ.
4. **hv.minhanh**: Nộp hồ sơ đạo đức với hai tệp trong `tep-mau`.
5. **tky.huong**: Kiểm tra hồ sơ. **hddd.bao**: Ghi quyết định, chọn Chấp thuận.
6. **hv.minhanh**: Nộp luận văn với hai tệp trong `tep-mau`.
7. **qldt.thao**: Tiếp nhận luận văn, đánh dấu cả hai ô. Học viên tải được giấy biên nhận.
8. **qldt.thao**: Tra cứu lưu trữ, xem hạn lưu.

Riêng TC-24 cần ngày tiếp nhận 15/03/2027: đặt `NGAY_GIA_LAP=2027-03-15` trong `.env`, chạy lại `npm start` rồi tiếp nhận luận văn. Thử xong nhớ để trống lại.

## Kiểm thử

```
npm run kiem-thu           toàn bộ kiểm thử tự động
npm run kiem-thu:don-vi    chỉ kiểm thử đơn vị, không cần MySQL
npm run do-tai             đo TT-06 với 50 người dùng cùng lúc
```

Kiểm thử tự tạo một cơ sở dữ liệu riêng rồi xóa khi xong, không đụng đến dữ liệu đang dùng. Tài khoản MySQL trong `.env` cần có quyền tạo cơ sở dữ liệu (root có sẵn quyền này). Kết quả đã chạy nằm trong `docs/KET_QUA_KIEM_THU.md`.

Với Postman: chọn Import, mở tệp `postman/Quan_ly_de_tai.postman_collection.json`, điền biến `matKhau` bằng `MAT_KHAU_MAU`, rồi trong Settings đặt Working directory là thư mục dự án để Postman tìm được các tệp trong `tep-mau`. Khi máy chủ đang chạy, chọn Run collection để chạy cả bộ theo thứ tự.

## Cấu trúc mã nguồn

```
csdl/                 lệnh tạo 12 bảng (Bảng 7.2) và khóa lịch sử
src/
  tuyen.js            danh sách điểm cuối API (Bảng B.1)
  controllers/        nhận yêu cầu, trả JSON
  services/           quy tắc nghiệp vụ, quyền, giao dịch
  repositories/       câu lệnh SQL
  entities/           12 lớp thực thể (Hình 7.1), các lần chuyển trạng thái (Bảng 7.3)
  middlewares/        kiểm tra đăng nhập, nhận tệp, đổi lỗi thành mã HTTP
public/js/trang/      mỗi màn hình một tệp, ví dụ TrangXetDuyet.js
scripts/              tạo cơ sở dữ liệu và dữ liệu mẫu
kiem-thu/             kiểm thử đơn vị, API, giao diện và đo tải
postman/              bộ yêu cầu Postman
docs/                 giải thích mã nguồn, kết quả kiểm thử
```

Nên đọc `docs/GIAI_THICH_MA_NGUON.md` trước khi bảo vệ.

## Lỗi thường gặp

| Thông báo | Cách xử lý |
| --- | --- |
| Không kết nối được MySQL | Bấm phím Windows, gõ `services`, tìm MySQL80 hoặc MySQL84 rồi chọn Start |
| MySQL từ chối đăng nhập | Kiểm tra lại `MYSQL_MAT_KHAU` trong `.env` |
| Cổng 3000 đang được chương trình khác dùng | Đổi `CONG=3001` trong `.env` rồi mở http://localhost:3001 |
| `npm` bị chặn trong PowerShell | Dùng Command Prompt thay cho PowerShell |

## Khi đưa lên GitHub hoặc máy chủ

- Không đưa tệp `.env` và thư mục `kho-tep` lên GitHub. Tệp `.gitignore` đã chặn sẵn.
- Chạy qua HTTPS thì đặt `DUNG_HTTPS=true`. Khi không còn chạy thử thì đặt `HIEN_TAI_KHOAN_MAU=false`.
- Sao lưu phải gồm cả cơ sở dữ liệu lẫn thư mục `kho-tep` cùng lúc, ví dụ `mysqldump -u root -p quan_ly_de_tai > sao-luu.sql` rồi chép `kho-tep`. Hệ thống chưa tự sao lưu hằng ngày.

Phông chữ Liberation Serif trong `src/tai-nguyen/fonts` dùng để tạo PDF, giấy phép kèm trong cùng thư mục.
