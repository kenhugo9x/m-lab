import type { BanThietKe, ChuongTrinh, Khoi } from '../kieu';
import { thongSoMacDinh, timLinhKien } from '../linh-kien/danh-muc';

const so = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } });
const noi = (...ds: Khoi[]): { block: Khoi } => ({ block: ds.reduceRight((sau, k) => (sau ? { ...k, next: { block: sau } } : k), undefined as unknown as Khoi) });
const ghi = (CHAN: string, MUC: 'BAT' | 'TAT'): Khoi => ({ type: 'ml_ghi', fields: { CHAN, MUC } });
const cho = (s: number): Khoi => ({ type: 'ml_cho', inputs: { S: so(s) } });
const chuongTrinh = (...lap: Khoi[]): ChuongTrinh => ({ blocks: { languageVersion: 0, blocks: [{ type: 'ml_chinh', x: 20, y: 20, inputs: { LAP: noi(...lap) } }] } });

type LK = [ten: string, loai: string, x: number, y: number, thongSo?: Record<string, string | number>, ct?: ChuongTrinh];
const ban = (lk: LK[], ...day: [string, string, string, string, string][]): BanThietKe => ({
  phienBan: 2,
  linhKien: lk.map(([ten, loai, x, y, t, ct]) => ({ id: ten.toLowerCase(), loai, ten, x, y, xoay: 0, thongSo: { ...thongSoMacDinh(timLinhKien(loai)!), ...t }, ...(ct && { chuongTrinh: ct }) })),
  day: day.map(([a, b, c, d, mau], i) => ({ id: `day${i + 1}`, tu: [a, b], den: [c, d], mau })),
});
const [DO, DEN, XANH, CAM] = ['#c8372d', '#1f2a28', '#2f7d4f', '#d98a00'];

/** Bài làm sẵn để xem thử. Mở ra thành bài mới, không đụng tới bài đang làm. */
export const BAI_MAU: { ten: string; moTa: string; tao(): BanThietKe }[] = [
  {
    ten: 'Mẫu: Arduino làm LED nhấp nháy', moTa: 'LED sáng nửa giây rồi tắt nửa giây.',
    tao: () => ban([
      ['U1', 'arduino-uno', 0, 140, {}, chuongTrinh(ghi('D13', 'BAT'), cho(0.5), ghi('D13', 'TAT'), cho(0.5))],
      ['R1', 'dien-tro', 130, 40], ['LED1', 'led', 290, 10],
    ], ['u1', 'D13', 'r1', '1', CAM], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'u1', 'GND1', DEN]),
  },
  {
    ten: 'Mẫu: Đèn sáng khi có vật lại gần', moTa: 'Cảm biến khoảng cách bật LED khi vật cản gần hơn 20 cm.',
    tao: () => ban([
      ['U1', 'arduino-uno', 0, 180, {}, chuongTrinh(
        { type: 'ml_in_so', fields: { CHU: 'Khoảng cách (cm):' }, inputs: { V: { block: { type: 'ml_cach', fields: { TRIG: 'D9', ECHO: 'D10' } } } } },
        { type: 'controls_ifelse', inputs: { IF0: { block: { type: 'logic_compare', fields: { OP: 'LT' }, inputs: { A: { block: { type: 'ml_cach', fields: { TRIG: 'D9', ECHO: 'D10' } } }, B: { block: { type: 'math_number', fields: { NUM: 20 } } } } } }, DO0: noi(ghi('D13', 'BAT')), ELSE: noi(ghi('D13', 'TAT')) } },
        cho(0.2),
      )],
      ['R1', 'dien-tro', 60, 90], ['LED1', 'led', 190, 40], ['HC1', 'cam-bien-khoang-cach', 330, 20],
    ], ['u1', 'D13', 'r1', '1', CAM], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'u1', 'GND1', DEN], ['hc1', 'vcc', 'u1', '5V', DO], ['hc1', 'gnd', 'u1', 'GND2', DEN], ['hc1', 'trig', 'u1', 'D9', XANH], ['hc1', 'echo', 'u1', 'D10', CAM]),
  },
];
