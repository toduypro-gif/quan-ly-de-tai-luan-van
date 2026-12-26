export class LuuTruController {
  constructor({ luuTruService }) {
    this.luuTruService = luuTruService;
  }

  timKiem = async (req, res) => {
    const { tuKhoa, maDonVi, nam, hetHan, trang } = req.query;
    res.json(await this.luuTruService.timKiem(req.nguoiDung, { tuKhoa, maDonVi, nam, hetHan, trang }));
  };
}
