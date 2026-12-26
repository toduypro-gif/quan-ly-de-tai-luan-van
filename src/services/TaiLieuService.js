import path from 'node:path';
import PDFDocument from 'pdfkit';
import { THU_MUC_GOC } from '../cau-hinh.js';
import { NHOM_DE_TAI } from '../hang-so.js';
import { ngayViet } from '../tien-ich/dong-ho.js';

const THU_MUC_PHONG = path.join(THU_MUC_GOC, 'src/tai-nguyen/fonts');
// Liberation Serif có đủ chữ tiếng Việt, cùng cỡ chữ với Times New Roman và được phép phát hành kèm.
const PHONG = {
  thuong: 'LiberationSerif-Regular.ttf',
  dam: 'LiberationSerif-Bold.ttf',
  nghieng: 'LiberationSerif-Italic.ttf',
  damNghieng: 'LiberationSerif-BoldItalic.ttf',
};
const LE = { top: 50, bottom: 60, left: 70, right: 60 };
const CO_CHU = 13;
const DAU_CHAM = '……………………………';

/**
 * Tạo tệp PDF khổ A4 theo hai mẫu BM1 và BM2 kèm Chỉ thị 78/CT-BVNTW.
 * Các mục và thứ tự giữ nguyên như mẫu gốc (RB-01). Mục chưa có dữ liệu thì để dấu chấm như mẫu trống.
 * Phần chữ ký để trống vì chấp thuận trên hệ thống chưa thay cho chữ ký tay (GĐ-05).
 */
export class TaiLieuService {
  // ---------- BM1. Giấy đề nghị thực hiện nghiên cứu ----------

  taoGiayDeNghi(deTai) {
    const { hocVien } = deTai;
    const tenDonVi = deTai.donVi?.tenDonVi ?? DAU_CHAM;
    const truong = hocVien.coSoDaoTao ?? DAU_CHAM;
    const khoaHoc = hocVien.khoaHoc ?? DAU_CHAM;

    return taoPdf('BM1/QTQL.NC.2.3.1', `Giấy đề nghị thực hiện nghiên cứu - ${deTai.tenHienThi()}`, (pdf) => {
      veTieuDe(pdf, {
        trai: [['BỘ Y TẾ', 'dam'], ['BỆNH VIỆN NHI TRUNG ƯƠNG', 'thuong']],
        phai: [['CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'dam'], ['Độc lập – Tự do – Hạnh phúc', 'dam']],
      });
      vietCotPhai(pdf, `Hà Nội, ${dongNgay(deTai.giayDeNghi.ngayGui)}`);

      pdf.moveDown(0.8);
      vietGiua(pdf, 'GIẤY ĐỀ NGHỊ THỰC HIỆN\nNGHIÊN CỨU', 'dam');
      pdf.moveDown(0.8);
      vietGiua(pdf, [['Kính gửi: Trưởng Khoa/Trung tâm: ', 'dam'], [tenDonVi, 'dam']]);
      vietGiua(pdf, 'Ban Giám đốc Bệnh viện Nhi Trung ương', 'dam');
      pdf.moveDown(0.8);

      viet(pdf, [['TÊN HỌC VIÊN: ', 'dam'], [hocVien.hoTen]]);
      viet(pdf, [['Học viên khóa: ', 'dam'], [khoaHoc], ['    Trường/Viện nghiên cứu: '], [truong]]);
      pdf.moveDown(0.5);
      viet(pdf, [['Tôi làm giấy này kính mong '], ['Trưởng đơn vị khoa/phòng ', 'nghieng'], [tenDonVi], [' cho phép tôi được tiến hành nghiên cứu:']]);
      viet(pdf, [['Tên đề tài dự kiến: ', 'dam'], [deTai.tenDeTai ?? DAU_CHAM.repeat(3)]]);
      viet(pdf, [['Mục tiêu dự kiến:', 'dam']]);
      for (const dong of tachDong(deTai.mucTieu)) vietGachDau(pdf, dong);
      viet(pdf, [['Phương pháp nghiên cứu: ', 'dam'], [deTai.phuongPhap ?? DAU_CHAM]]);
      viet(pdf, [
        ['Thời gian nghiên cứu dự kiến: ', 'dam'],
        [`từ ${ngayViet(deTai.ngayBatDau) || '…/…/……'} đến ${ngayViet(deTai.ngayKetThuc) || '…/…/……'}`],
      ]);
      viet(pdf, [['Đối tượng: ', 'dam'], [deTai.doiTuong ?? DAU_CHAM.repeat(2)]]);
      viet(pdf, `tại Khoa/Phòng: ${tenDonVi}, Bệnh viện Nhi Trung ương cho đề án/luận văn tốt nghiệp ${khoaHoc} của tôi tại Trường: ${truong}`);

      giuCungTrang(pdf, 150);
      viet(pdf, [
        ['Nghiên cứu này thuộc nhóm đề tài sau đây ('],
        ['Chỉ điền khi mà đề tài không do Bệnh viện Nhi Trung ương chủ trì hoặc phối hợp thực hiện', 'nghieng'],
        [')'],
      ]);
      for (const [ma, ten] of Object.entries(NHOM_DE_TAI)) veODanhDau(pdf, ten, deTai.nhomDeTai === ma);
      giuCungTrang(pdf, 40);
      viet(pdf, 'Tôi xin cam kết sẽ chấp hành đầy đủ các quy định, nội quy của Bệnh viện liên quan đến thực hiện hoạt động khoa học và công nghệ.');

      // Mẫu gốc đặt phần chữ ký ở trang sau.
      pdf.addPage();
      viet(pdf, 'Trân trọng cảm ơn./.');
      pdf.moveDown(0.5);
      veHaiCotChuKy(pdf,
        [['GIÁO VIÊN HƯỚNG DẪN', 'dam'], ['(Ký và ghi rõ họ tên)', 'nghieng']],
        [['HỌC VIÊN', 'dam'], ['(Ký và ghi rõ họ tên)', 'nghieng']]);
      veHaiCotChuKy(pdf,
        [['XÁC NHẬN CỦA', 'dam'], [`TRƯỞNG KHOA/TRUNG TÂM: ${tenDonVi}`, 'dam'], ['(đồng ý duyệt)', 'nghieng']],
        [['XÁC NHẬN CỦA', 'dam'], ['PHÒNG QUẢN LÝ ĐÀO TẠO', 'dam']]);
      vietGiua(pdf, 'PHÊ DUYỆT CỦA BAN GIÁM ĐỐC', 'dam');
    });
  }

  // ---------- BM2. Giấy biên nhận hồ sơ ----------

  taoGiayBienNhan(deTai) {
    const { giayBienNhan } = deTai;
    const { nguoiTiepNhan } = giayBienNhan;

    return taoPdf('BM2/QTQL.NC.2.3.1', `Giấy biên nhận hồ sơ ${giayBienNhan.soBienNhan}`, (pdf) => {
      veTieuDe(pdf, {
        trai: [['VIỆN ĐÀO TẠO VÀ NGHIÊN CỨU SKTE', 'thuong'], ['TRUNG TÂM HỌC LIỆU', 'dam'], ['', 'thuong'], [`Số: ${giayBienNhan.soBienNhan}`, 'thuong']],
        phai: [['CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM', 'dam'], ['Độc lập - Tự do - Hạnh phúc', 'dam']],
      });
      vietCotPhai(pdf, `Hà Nội, ${dongNgay(giayBienNhan.ngayLap)}`);

      pdf.moveDown(2);
      vietGiua(pdf, 'GIẤY BIÊN NHẬN HỒ SƠ', 'dam');
      pdf.moveDown(1.5);
      const cachDong = { lineGap: 6 };
      viet(pdf, `Họ và tên: ${nguoiTiepNhan.hoTen}`, cachDong);
      viet(pdf, `Chức vụ, đơn vị công tác: ${nguoiTiepNhan.chucVu ?? 'Phòng Quản lý đào tạo'}`, cachDong);
      viet(pdf, 'Đã tiếp nhận luận văn của:', cachDong);
      viet(pdf, `Ông (bà): ${deTai.hocVien.hoTen}`, cachDong);
      viet(pdf, `Đề tài: ${deTai.tenDeTai}`, cachDong);
      pdf.moveDown(2);
      giuCungTrang(pdf, 110);
      vietCotPhai(pdf, 'NGƯỜI TIẾP NHẬN', 'dam');
    });
  }
}

// ---------- Hàm vẽ dùng chung cho hai mẫu ----------

/** Mở tài liệu A4, vẽ nội dung, thêm chân trang rồi trả về Buffer. */
function taoPdf(maBieuMau, tieuDe, veNoiDung) {
  return new Promise((xong, hong) => {
    const pdf = new PDFDocument({ size: 'A4', margins: LE, bufferPages: true, info: { Title: tieuDe }, lang: 'vi' });
    const cacManh = [];
    pdf.on('data', (manh) => cacManh.push(manh));
    pdf.on('end', () => xong(Buffer.concat(cacManh)));
    pdf.on('error', hong);
    for (const [ten, tep] of Object.entries(PHONG)) pdf.registerFont(ten, path.join(THU_MUC_PHONG, tep));
    pdf.font('thuong').fontSize(CO_CHU);
    veNoiDung(pdf);
    veChanTrang(pdf, maBieuMau);
    pdf.end();
  });
}

const beRong = (pdf) => pdf.page.width - LE.left - LE.right;

/** Viết một đoạn. noiDung là chuỗi, hoặc danh sách [chữ, phông] khi trong đoạn có chữ đậm, nghiêng. */
function viet(pdf, noiDung, tuyChon = {}) {
  const cacPhan = typeof noiDung === 'string' ? [[noiDung]] : noiDung;
  cacPhan.forEach(([chu, phong = 'thuong'], i) => {
    const cuoi = i === cacPhan.length - 1;
    const boCuc = { lineGap: 3, ...tuyChon, continued: !cuoi };
    if (i === 0) pdf.font(phong).text(chu, LE.left, pdf.y, { width: beRong(pdf), ...boCuc });
    else pdf.font(phong).text(chu, boCuc);
  });
  pdf.font('thuong');
}

function vietGiua(pdf, noiDung, phong = 'thuong') {
  const chu = typeof noiDung === 'string' ? noiDung : noiDung.map(([phan]) => phan).join('');
  const phongChu = typeof noiDung === 'string' ? phong : noiDung[0][1];
  pdf.font(phongChu).text(chu, LE.left, pdf.y, { width: beRong(pdf), align: 'center', lineGap: 3 }).font('thuong');
}

function vietCotPhai(pdf, chu, phong = 'nghieng') {
  const rong = beRong(pdf) / 2;
  pdf.font(phong).text(chu, LE.left + rong, pdf.y, { width: rong, align: 'center' }).font('thuong');
}

function vietGachDau(pdf, chu) {
  const y = pdf.y;
  pdf.text('-', LE.left + 18, y, { lineBreak: false });
  pdf.text(chu, LE.left + 36, y, { width: beRong(pdf) - 36, lineGap: 3 });
}

/** Tên cơ quan bên trái, quốc hiệu bên phải, có gạch chân dưới dòng thứ hai của mỗi bên. */
function veTieuDe(pdf, { trai, phai }) {
  const yDau = pdf.y;
  const rongTrai = beRong(pdf) * 0.47;
  const rongPhai = beRong(pdf) - rongTrai;
  const veCot = (cacDong, x, rong) => {
    pdf.y = yDau;
    cacDong.forEach(([chu, phong], i) => {
      pdf.font(phong).fontSize(11).text(chu || ' ', x, pdf.y, { width: rong, align: 'center' });
      if (i === 1) {
        const dai = Math.min(pdf.widthOfString(chu), rong) * 0.7;
        pdf.moveTo(x + (rong - dai) / 2, pdf.y + 1).lineTo(x + (rong + dai) / 2, pdf.y + 1).lineWidth(0.6).stroke();
        pdf.y += 4;
      }
    });
    return pdf.y;
  };
  const yTrai = veCot(trai, LE.left, rongTrai);
  const yPhai = veCot(phai, LE.left + rongTrai, rongPhai);
  pdf.font('thuong').fontSize(CO_CHU);
  pdf.y = Math.max(yTrai, yPhai) + 6;
}

function veODanhDau(pdf, chu, daChon) {
  const x = LE.left + 30;
  const y = pdf.y;
  pdf.rect(x, y + 3, 9, 9).lineWidth(0.8).stroke();
  if (daChon) pdf.moveTo(x + 1.5, y + 7.5).lineTo(x + 4, y + 10.5).lineTo(x + 8, y + 4.5).lineWidth(1.4).stroke();
  pdf.lineWidth(1).text(chu, x + 16, y, { width: beRong(pdf) - 46, lineGap: 3 });
}

/** Hai khối chữ ký cạnh nhau, chừa khoảng trống phía dưới để ký tay. */
function veHaiCotChuKy(pdf, trai, phai) {
  const yDau = pdf.y;
  const rong = beRong(pdf) / 2 - 10;
  const veCot = (cacDong, x) => {
    pdf.y = yDau;
    for (const [chu, phong] of cacDong) pdf.font(phong).text(chu, x, pdf.y, { width: rong, align: 'center', lineGap: 3 });
    return pdf.y;
  };
  const yCuoi = Math.max(veCot(trai, LE.left), veCot(phai, LE.left + rong + 20));
  pdf.font('thuong');
  pdf.y = yCuoi + 110;
}

/** Sang trang mới nếu phần còn lại của trang không đủ chiều cao cần thiết. */
function giuCungTrang(pdf, chieuCao) {
  if (pdf.y + chieuCao > pdf.page.height - LE.bottom) pdf.addPage();
}

/** Mã biểu mẫu, số trang và ngày hiệu lực ở cuối mỗi trang như mẫu gốc. */
function veChanTrang(pdf, maBieuMau) {
  const { count } = pdf.bufferedPageRange();
  for (let i = 0; i < count; i += 1) {
    pdf.switchToPage(i);
    pdf.page.margins.bottom = 0; // cho phép viết trong phần lề dưới mà không bị sang trang mới
    const y = pdf.page.height - 40;
    pdf.font('damNghieng').fontSize(9);
    pdf.text(maBieuMau, LE.left, y, { width: beRong(pdf), align: 'left', lineBreak: false });
    pdf.text(`Trang ${i + 1} trên ${count}`, LE.left, y, { width: beRong(pdf), align: 'center', lineBreak: false });
    pdf.text('14/09/2024', LE.left, y, { width: beRong(pdf), align: 'right', lineBreak: false });
  }
}

/** Mỗi mục tiêu một dòng. Bỏ số thứ tự hoặc gạch đầu dòng học viên đã gõ vì mẫu đã có sẵn dấu gạch. */
function tachDong(chuoi) {
  const cacDong = (chuoi ?? '').split(/\r?\n/)
    .map((dong) => dong.replace(/^\s*(?:[-•+]|\d{1,2}[.)])\s+/, '').trim())
    .filter(Boolean);
  return cacDong.length > 0 ? cacDong : [DAU_CHAM.repeat(2), DAU_CHAM.repeat(2)];
}

function dongNgay(chuoi) {
  if (!chuoi) return 'ngày …… tháng …… năm 20……';
  const [ngay, thang, nam] = ngayViet(chuoi).split('/');
  return `ngày ${ngay} tháng ${thang} năm ${nam}`;
}
