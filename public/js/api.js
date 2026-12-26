// Gọi REST API. Giao diện không tự quyết định quy tắc nghiệp vụ, chỉ gửi yêu cầu và hiện câu trả lời.

export class LoiApi extends Error {
  constructor(maHttp, { loi, truongLoi } = {}) {
    super(loi || 'Không thực hiện được. Bạn thử lại sau ít phút.');
    this.maHttp = maHttp;
    this.truongLoi = truongLoi ?? {};
  }
}

async function gui(phuongThuc, duongDan, tuyChon = {}) {
  let traLoi;
  try {
    traLoi = await fetch(`/api${duongDan}`, { method: phuongThuc, ...tuyChon });
  } catch {
    throw new LoiApi(0, { loi: 'Không kết nối được máy chủ. Bạn kiểm tra mạng rồi thử lại.' });
  }
  const duLieu = await traLoi.json().catch(() => ({}));
  if (!traLoi.ok) {
    // Phiên hết hạn khi đang dùng: main.js nghe sự kiện này để đưa về trang đăng nhập.
    if (traLoi.status === 401 && duongDan !== '/dang-nhap') window.dispatchEvent(new Event('het-phien'));
    throw new LoiApi(traLoi.status, duLieu);
  }
  return duLieu;
}

const guiJson = (phuongThuc) => (duongDan, duLieu = {}) => gui(phuongThuc, duongDan, {
  headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(duLieu),
});

export const api = {
  get: (duongDan) => gui('GET', duongDan),
  post: guiJson('POST'),
  put: guiJson('PUT'),
  /** Gửi biểu mẫu có tệp. Trình duyệt tự đặt Content-Type cho FormData. */
  taiLen: (duongDan, bieuMau) => gui('POST', duongDan, { body: bieuMau }),
};
