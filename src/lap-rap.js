// Tạo các lớp và nối chúng với nhau: repository -> service -> controller (Hình 7.3).
// Mỗi lớp nhận các lớp nó cần qua hàm tạo, nhờ đó kiểm thử đơn vị thay được bằng lớp giả.
import { giaoDich } from './co-so-du-lieu.js';
import { DeTaiRepository } from './repositories/DeTaiRepository.js';
import { DonViRepository } from './repositories/DonViRepository.js';
import { HoSoDaoDucRepository } from './repositories/HoSoDaoDucRepository.js';
import { LichSuXuLyRepository } from './repositories/LichSuXuLyRepository.js';
import { LuanVanRepository } from './repositories/LuanVanRepository.js';
import { NguoiDungRepository } from './repositories/NguoiDungRepository.js';
import { TepDinhKemRepository } from './repositories/TepDinhKemRepository.js';
import { ThongBaoRepository } from './repositories/ThongBaoRepository.js';
import { GiayDeNghiService } from './services/GiayDeNghiService.js';
import { HoSoDaoDucService } from './services/HoSoDaoDucService.js';
import { KhoTepService } from './services/KhoTepService.js';
import { LuanVanService } from './services/LuanVanService.js';
import { LuuTruService } from './services/LuuTruService.js';
import { TaiLieuService } from './services/TaiLieuService.js';
import { ThongBaoService } from './services/ThongBaoService.js';
import { XacThucService } from './services/XacThucService.js';
import { GiayDeNghiController } from './controllers/GiayDeNghiController.js';
import { HoSoDaoDucController } from './controllers/HoSoDaoDucController.js';
import { LuanVanController } from './controllers/LuanVanController.js';
import { LuuTruController } from './controllers/LuuTruController.js';
import { TepController } from './controllers/TepController.js';
import { ThongBaoController } from './controllers/ThongBaoController.js';
import { XacThucController } from './controllers/XacThucController.js';

export function lapRap() {
  // Tầng dữ liệu
  const lichSuXuLyRepository = new LichSuXuLyRepository();
  const deTaiRepository = new DeTaiRepository(lichSuXuLyRepository);
  const kho = {
    lichSuXuLyRepository,
    deTaiRepository,
    hoSoDaoDucRepository: new HoSoDaoDucRepository(deTaiRepository, lichSuXuLyRepository),
    luanVanRepository: new LuanVanRepository(deTaiRepository, lichSuXuLyRepository),
    nguoiDungRepository: new NguoiDungRepository(),
    donViRepository: new DonViRepository(),
    tepDinhKemRepository: new TepDinhKemRepository(),
    thongBaoRepository: new ThongBaoRepository(),
    giaoDich,
  };

  // Service dùng chung
  const xacThucService = new XacThucService(kho);
  const chung = {
    ...kho,
    xacThucService,
    thongBaoService: new ThongBaoService(kho),
    taiLieuService: new TaiLieuService(),
    khoTepService: new KhoTepService({ ...kho, xacThucService }),
  };

  // Bốn phần nghiệp vụ
  const dichVu = {
    ...chung,
    giayDeNghiService: new GiayDeNghiService(chung),
    hoSoDaoDucService: new HoSoDaoDucService(chung),
    luanVanService: new LuanVanService(chung),
    luuTruService: new LuuTruService(chung),
  };

  const controllers = {
    xacThuc: new XacThucController(dichVu),
    giayDeNghi: new GiayDeNghiController(dichVu),
    hoSoDaoDuc: new HoSoDaoDucController(dichVu),
    luanVan: new LuanVanController(dichVu),
    luuTru: new LuuTruController(dichVu),
    thongBao: new ThongBaoController(dichVu),
    tep: new TepController(dichVu),
  };

  return { dichVu, controllers };
}
