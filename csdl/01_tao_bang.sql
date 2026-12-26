-- Cơ sở dữ liệu của hệ thống Quản lý đề tài luận văn (MySQL 8).
-- 12 bảng theo Bảng 7.2 và 15 khóa ngoại theo Bảng 7.1 của báo cáo.
-- Số trong ngoặc ở mỗi khóa ngoại là số thứ tự liên kết trong Bảng 7.1.
-- Các mục ghi "Khi gửi" trong báo cáo được phép NULL ở đây, lớp service kiểm tra lúc gửi giấy.

CREATE TABLE don_vi (
  ma_don_vi   INT AUTO_INCREMENT PRIMARY KEY,
  ten_don_vi  VARCHAR(150) NOT NULL UNIQUE
) COMMENT 'Khoa, Phòng, Trung tâm của bệnh viện';

CREATE TABLE nguoi_dung (
  ma_nguoi_dung  INT AUTO_INCREMENT PRIMARY KEY,
  ho_ten         VARCHAR(100) NOT NULL,
  email          VARCHAR(120) NOT NULL UNIQUE,
  mat_khau_bam   VARCHAR(255) NOT NULL COMMENT 'Mật khẩu đã băm, không lưu bản gốc',
  trang_thai     TINYINT NOT NULL DEFAULT 1 COMMENT '1 đang dùng, 0 đã khóa'
) COMMENT 'Tài khoản và thông tin chung';

CREATE TABLE hoc_vien (
  ma_nguoi_dung  INT PRIMARY KEY,
  khoa_hoc       VARCHAR(50) NULL,
  co_so_dao_tao  VARCHAR(150) NULL,
  CONSTRAINT fk_hoc_vien_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung (ma_nguoi_dung)       -- (1)
) COMMENT 'Thông tin riêng của học viên';

CREATE TABLE can_bo (
  ma_nguoi_dung  INT PRIMARY KEY,
  ma_don_vi      INT NULL COMMENT 'Để trống với GVHD ngoài bệnh viện',
  vai_tro        VARCHAR(30) NOT NULL COMMENT 'Một trong sáu vai trò của cán bộ',
  chuc_vu        VARCHAR(100) NULL COMMENT 'In trên BM2',
  CONSTRAINT fk_can_bo_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung (ma_nguoi_dung),        -- (2)
  CONSTRAINT fk_can_bo_don_vi FOREIGN KEY (ma_don_vi) REFERENCES don_vi (ma_don_vi)                         -- (3)
) COMMENT 'Vai trò và đơn vị của cán bộ';

CREATE TABLE de_tai (
  ma_de_tai      INT AUTO_INCREMENT PRIMARY KEY,
  ma_hoc_vien    INT NOT NULL,
  ma_gvhd        INT NULL,
  ma_don_vi      INT NULL,
  ma_ho_so       VARCHAR(20) NULL UNIQUE COMMENT 'Chỉ có sau khi tiếp nhận, ví dụ HS-2026-015',
  ten_de_tai     VARCHAR(500) NULL,
  muc_tieu       TEXT NULL,
  phuong_phap    TEXT NULL,
  doi_tuong      TEXT NULL,
  ngay_bat_dau   DATE NULL,
  ngay_ket_thuc  DATE NULL,
  bv_chu_tri     TINYINT NOT NULL DEFAULT 0 COMMENT '1 nếu bệnh viện chủ trì hoặc phối hợp',
  nhom_de_tai    VARCHAR(50) NULL COMMENT 'Chỉ dùng khi bv_chu_tri bằng 0',
  CONSTRAINT fk_de_tai_hoc_vien FOREIGN KEY (ma_hoc_vien) REFERENCES hoc_vien (ma_nguoi_dung),              -- (4)
  CONSTRAINT fk_de_tai_gvhd FOREIGN KEY (ma_gvhd) REFERENCES can_bo (ma_nguoi_dung),                        -- (5)
  CONSTRAINT fk_de_tai_don_vi FOREIGN KEY (ma_don_vi) REFERENCES don_vi (ma_don_vi)                         -- (6)
) COMMENT 'Nội dung đề tài theo BM1';

CREATE TABLE giay_de_nghi (
  ma_giay         INT AUTO_INCREMENT PRIMARY KEY,
  ma_de_tai       INT NOT NULL UNIQUE,
  trang_thai      VARCHAR(30) NOT NULL COMMENT 'Theo Bảng 7.3',
  lan_gui         INT NOT NULL DEFAULT 0 COMMENT 'Bản nháp là 0',
  ngay_gui        DATETIME NULL,
  ngay_tiep_nhan  DATETIME NULL,
  CONSTRAINT fk_giay_de_nghi_de_tai FOREIGN KEY (ma_de_tai) REFERENCES de_tai (ma_de_tai)                   -- (7)
) COMMENT 'Trạng thái xét duyệt của giấy đề nghị';

CREATE TABLE ho_so_dao_duc (
  ma_ho_so_dd      INT AUTO_INCREMENT PRIMARY KEY,
  ma_de_tai        INT NOT NULL UNIQUE,
  trang_thai       VARCHAR(30) NOT NULL COMMENT 'Theo Bảng 7.3',
  ngay_nop         DATETIME NOT NULL,
  ket_qua          VARCHAR(30) NULL COMMENT 'Chấp thuận, cần sửa hoặc từ chối',
  ly_do            TEXT NULL COMMENT 'Bắt buộc khi không chấp thuận',
  ngay_quyet_dinh  DATE NULL COMMENT 'Bắt buộc khi có kết quả',
  CONSTRAINT fk_ho_so_dao_duc_de_tai FOREIGN KEY (ma_de_tai) REFERENCES de_tai (ma_de_tai)                  -- (8)
) COMMENT 'Hồ sơ và quyết định của Hội đồng Đạo đức';

CREATE TABLE luan_van (
  ma_luan_van     INT AUTO_INCREMENT PRIMARY KEY,
  ma_de_tai       INT NOT NULL UNIQUE,
  trang_thai      VARCHAR(30) NOT NULL COMMENT 'Theo Bảng 7.3',
  ngay_nop        DATETIME NOT NULL,
  da_nhan_ban_in  TINYINT NOT NULL DEFAULT 0 COMMENT '1 khi đã nhận 01 cuốn bản in',
  ngay_tiep_nhan  DATE NULL,
  han_luu         DATE NULL COMMENT 'Bằng ngay_tiep_nhan cộng 5 năm',
  CONSTRAINT fk_luan_van_de_tai FOREIGN KEY (ma_de_tai) REFERENCES de_tai (ma_de_tai)                       -- (9)
) COMMENT 'Tình trạng nộp và hạn lưu luận văn';

CREATE TABLE tep_dinh_kem (
  ma_tep      INT AUTO_INCREMENT PRIMARY KEY,
  ma_de_tai   INT NOT NULL,
  loai_tep    VARCHAR(30) NOT NULL COMMENT 'Đề cương, minh chứng hoặc luận văn',
  ten_tep     VARCHAR(255) NOT NULL COMMENT 'Tên tệp gốc',
  duong_dan   VARCHAR(255) NOT NULL COMMENT 'Vị trí trong kho tệp, không công khai',
  dung_luong  INT NOT NULL COMMENT 'Tính bằng byte, không quá 50 MB',
  ngay_tai    DATETIME NOT NULL,
  CONSTRAINT fk_tep_dinh_kem_de_tai FOREIGN KEY (ma_de_tai) REFERENCES de_tai (ma_de_tai)                   -- (10)
) COMMENT 'Thông tin tệp tải lên';

CREATE TABLE lich_su_xu_ly (
  ma_lich_su       INT AUTO_INCREMENT PRIMARY KEY,
  ma_de_tai        INT NOT NULL,
  ma_nguoi_dung    INT NOT NULL,
  hanh_dong        VARCHAR(50) NOT NULL,
  trang_thai_truoc VARCHAR(30) NULL COMMENT 'Trống ở lần tạo đầu tiên',
  trang_thai_sau   VARCHAR(30) NOT NULL,
  y_kien           TEXT NULL COMMENT 'Bắt buộc khi trả lại',
  thoi_gian        DATETIME NOT NULL,
  CONSTRAINT fk_lich_su_de_tai FOREIGN KEY (ma_de_tai) REFERENCES de_tai (ma_de_tai),                       -- (11)
  CONSTRAINT fk_lich_su_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung (ma_nguoi_dung)        -- (12)
) COMMENT 'Các lần xử lý hồ sơ, chỉ được thêm';

CREATE TABLE thong_bao (
  ma_thong_bao   INT AUTO_INCREMENT PRIMARY KEY,
  ma_nguoi_dung  INT NOT NULL,
  noi_dung       VARCHAR(500) NOT NULL,
  thoi_gian      DATETIME NOT NULL,
  da_doc         TINYINT NOT NULL DEFAULT 0,
  CONSTRAINT fk_thong_bao_nguoi_dung FOREIGN KEY (ma_nguoi_dung) REFERENCES nguoi_dung (ma_nguoi_dung)      -- (13)
) COMMENT 'Thông báo của từng người dùng';

CREATE TABLE giay_bien_nhan (
  ma_bien_nhan     INT AUTO_INCREMENT PRIMARY KEY,
  ma_luan_van      INT NOT NULL UNIQUE,
  nguoi_tiep_nhan  INT NOT NULL,
  so_bien_nhan     VARCHAR(30) NOT NULL UNIQUE COMMENT 'Ví dụ 120/GBN-TTHL',
  ngay_lap         DATE NOT NULL,
  CONSTRAINT fk_bien_nhan_luan_van FOREIGN KEY (ma_luan_van) REFERENCES luan_van (ma_luan_van),             -- (14)
  CONSTRAINT fk_bien_nhan_can_bo FOREIGN KEY (nguoi_tiep_nhan) REFERENCES can_bo (ma_nguoi_dung)            -- (15)
) COMMENT 'Giấy biên nhận theo BM2';
