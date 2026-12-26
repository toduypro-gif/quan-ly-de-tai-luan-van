import { LichSuXuLyRepository } from './LichSuXuLyRepository.js';
import { DeTaiRepository } from './DeTaiRepository.js';

export class HoSoDaoDucRepository {
  constructor(deTaiRepository = new DeTaiRepository(), lichSuXuLyRepository = new LichSuXuLyRepository()) {
    this.deTaiRepository = deTaiRepository;
    this.lichSuXuLyRepository = lichSuXuLyRepository;
  }

  async timTheoDeTai(maDeTai, ketNoi) {
    return (await this.deTaiRepository.timTheoMa(maDeTai, ketNoi))?.hoSoDaoDuc ?? null;
  }

  async luu(maDeTai, hoSo, lichSu, ketNoi) {
    const dong = {
      trang_thai: hoSo.trangThai,
      ngay_nop: hoSo.ngayNop,
      ket_qua: hoSo.ketQua,
      ly_do: hoSo.lyDo,
      ngay_quyet_dinh: hoSo.ngayQuyetDinh,
    };
    if (hoSo.maHoSoDd) {
      await ketNoi.query('UPDATE ho_so_dao_duc SET ? WHERE ma_ho_so_dd = ?', [dong, hoSo.maHoSoDd]);
    } else {
      const [ketQua] = await ketNoi.query('INSERT INTO ho_so_dao_duc SET ?', { ma_de_tai: maDeTai, ...dong });
      hoSo.maHoSoDd = ketQua.insertId;
    }
    await this.lichSuXuLyRepository.them(lichSu, ketNoi);
  }
}
