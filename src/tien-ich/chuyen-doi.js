// Cầu nối giữa tên cột snake_case trong MySQL và tên thuộc tính camelCase trong JavaScript (mục 8.4).

const sangCamel = (ten) => ten.replace(/_([a-z])/g, (_, chu) => chu.toUpperCase());

/** { ma_de_tai: 1 } thành { maDeTai: 1 }. */
export function tuDong(dong) {
  if (!dong) return null;
  return Object.fromEntries(Object.entries(dong).map(([cot, giaTri]) => [sangCamel(cot), giaTri]));
}

/** Lấy chuỗi đã bỏ khoảng trắng hai đầu. Trống hoặc không phải chuỗi thì trả về null. */
export function chuoiHoacNull(giaTri) {
  if (typeof giaTri !== 'string') return null;
  return giaTri.trim() || null;
}

/** Lấy số nguyên dương. Trống hoặc sai kiểu thì trả về null. */
export function maHoacNull(giaTri) {
  const so = Number(giaTri);
  return Number.isInteger(so) && so > 0 && so <= 2147483647 ? so : null;
}
