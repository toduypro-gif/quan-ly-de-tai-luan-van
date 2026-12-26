-- Lịch sử xử lý chỉ được thêm (Bảng 2.3 và Bảng 7.2).
-- Mã nguồn không có hàm sửa hay xóa lịch sử, hai trigger này chặn thêm ở mức cơ sở dữ liệu,
-- kể cả khi có người gõ lệnh SQL trực tiếp.
-- Mỗi trigger là một câu lệnh đơn nên không cần đổi DELIMITER.

CREATE TRIGGER lich_su_khong_sua BEFORE UPDATE ON lich_su_xu_ly
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lich su xu ly chi duoc them, khong duoc sua';

CREATE TRIGGER lich_su_khong_xoa BEFORE DELETE ON lich_su_xu_ly
FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Lich su xu ly chi duoc them, khong duoc xoa';
