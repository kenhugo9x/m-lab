import type { BanThietKe, ChuongTrinh, Khoi, NutLK } from '../kieu';
import { camVao, viTriLo } from '../linh-kien/cam-bang';
import { ROUTER } from '../tinh-toan/song';
import { thongSoMacDinh, timLinhKien, viTriChan } from '../linh-kien/danh-muc';

const so = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } });
const noi = (...ds: Khoi[]): { block: Khoi } => ({ block: ds.reduceRight((sau, k) => (sau ? { ...k, next: { block: sau } } : k), undefined as unknown as Khoi) });
const ghi = (CHAN: string, MUC: 'BAT' | 'TAT'): Khoi => ({ type: 'ml_ghi', fields: { CHAN, MUC } });
const cho = (s: number): Khoi => ({ type: 'ml_cho', inputs: { S: so(s) } });
const not = (CHAN: string, hz: number, s: number): Khoi => ({ type: 'ml_coi_not', fields: { CHAN, NOT: String(hz) }, inputs: { S: so(s) } });
const servo = (CHAN: string, v: number): Khoi => ({ type: 'ml_servo', fields: { CHAN }, inputs: { V: so(v) } });
const chuongTrinh = (...lap: Khoi[]): ChuongTrinh => ({ blocks: { languageVersion: 0, blocks: [{ type: 'ml_chinh', x: 20, y: 20, inputs: { LAP: noi(...lap) } }] } });
const chuongTrinhDau = (dau: Khoi[], ...lap: Khoi[]): ChuongTrinh => { const c = chuongTrinh(...lap); c.blocks!.blocks![0].inputs!.DAU = noi(...dau); return c; };

type LK = [ten: string, loai: string, x: number, y: number, thongSo?: Record<string, string | number>, ct?: ChuongTrinh];
/** Cắm sẵn vào bảng: [mã linh kiện, lỗ của chân thứ nhất] */
const camSan = (b: BanThietKe, bang: string, ds: [string, string][]): BanThietKe => {
  let nut = b.linhKien.map(({ id, x, y, ...data }): NutLK => ({ id, type: 'lk', position: { x, y }, data }));
  for (const [id, lo] of ds) {
    const p = viTriLo(nut.find((n) => n.id === bang)!, lo);
    nut = nut.map((n) => { if (n.id !== id) return n; const l = timLinhKien(n.data.loai)!, c = viTriChan(l, l.chan[0], n.data.xoay); return { ...n, position: { x: p.x - c.x, y: p.y - c.y } }; });
    nut = camVao(nut, new Set([id])).nut;
  }
  return { ...b, linhKien: nut.map((n) => ({ id: n.id, ...n.data, x: n.position.x, y: n.position.y })) };
};
export const ban = (lk: LK[], ...day: [string, string, string, string, string][]): BanThietKe => ({
  phienBan: 3,
  linhKien: lk.map(([ten, loai, x, y, t, ct]) => ({ id: ten.toLowerCase(), loai, ten, x, y, xoay: 0, thongSo: { ...thongSoMacDinh(timLinhKien(loai)!), ...t }, ...(ct && { chuongTrinh: ct }) })),
  day: day.map(([a, b, c, d, mau], i) => ({ id: `day${i + 1}`, tu: [a, b], den: [c, d], mau })),
});
export const [DO, DEN, XANH, CAM] = ['#c8372d', '#1f2a28', '#2f7d4f', '#d98a00'];

/** Bài làm sẵn để xem thử. Mở ra thành bài mới, không đụng tới bài đang làm. */
export const BAI_MAU: { ten: string; moTa: string; tao(): BanThietKe }[] = [
  {
    ten: 'Mẫu: Pin và LED, thiếu điện trở', moTa: 'Nối thẳng LED vào pin 9 V để xem vì sao LED cháy.',
    tao: () => ban([['P1', 'pin-9v', 0, 40], ['LED1', 'led', 170, 20]], ['p1', 'duong', 'led1', 'duong', DO], ['led1', 'am', 'p1', 'am', DEN]),
  },
  {
    ten: 'Mẫu: Ba LED nối tiếp', moTa: 'Cùng một dòng điện đi qua cả ba LED. Điện áp của pin chia cho ba LED và điện trở.',
    tao: () => ban([['P1', 'pin-9v', 0, 150], ['R1', 'dien-tro', 50, 40, { giaTri: 220 }], ['LED1', 'led', 180, 0], ['LED2', 'led', 270, 90], ['LED3', 'led', 180, 180]],
      ['p1', 'duong', 'r1', '1', DO], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'led2', 'duong', CAM], ['led2', 'am', 'led3', 'duong', CAM], ['led3', 'am', 'p1', 'am', DEN]),
  },
  {
    ten: 'Mẫu: Hai LED song song', moTa: 'Mỗi LED có điện trở riêng. Bỏ một LED ra thì LED kia vẫn sáng.',
    tao: () => ban([['P1', 'pin-9v', 0, 90], ['R1', 'dien-tro', 120, 30, { giaTri: 470 }], ['LED1', 'led', 250, 0], ['R2', 'dien-tro', 120, 170, { giaTri: 470 }], ['LED2', 'led', 250, 140, { mau: 'green' }]],
      ['p1', 'duong', 'r1', '1', DO], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'p1', 'am', DEN], ['p1', 'duong', 'r2', '1', DO], ['r2', '2', 'led2', 'duong', XANH], ['led2', 'am', 'p1', 'am', DEN]),
  },
  {
    ten: 'Mẫu: Công tắc bật tắt LED', moTa: 'Bấm Chạy rồi chạm vào công tắc để bật, chạm lần nữa để tắt.',
    tao: () => ban([['P1', 'pin-9v', 0, 110], ['CT1', 'cong-tac', 60, 0], ['R1', 'dien-tro', 190, 30, { giaTri: 470 }], ['LED1', 'led', 210, 110]],
      ['p1', 'duong', 'ct1', '1', DO], ['ct1', '2', 'r1', '1', DO], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'p1', 'am', DEN]),
  },
  {
    ten: 'Mẫu: Nút nhấn bật đèn', moTa: 'Bấm Chạy rồi giữ nút: đèn sáng khi giữ, tắt khi thả.',
    tao: () => ban([['P1', 'pin-9v', 0, 120], ['NN1', 'nut-nhan', 50, 0], ['R1', 'dien-tro', 190, 30, { giaTri: 470 }], ['LED1', 'led', 210, 110]],
      ['p1', 'duong', 'nn1', '1t', DO], ['nn1', '2p', 'r1', '1', DO], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'p1', 'am', DEN]),
  },
  {
    ten: 'Mẫu: LED cắm trên breadboard', moTa: 'Chân điện trở và LED cắm thẳng vào lỗ. Kéo thử LED sang cột khác để xem mạch hở.',
    tao: () => camSan(ban([['BB1', 'breadboard', 0, 0], ['P1', 'pin-9v', 20, 230], ['R1', 'dien-tro', 0, 0, { giaTri: 470 }], ['LED1', 'led', 0, 0]],
      ['p1', 'duong', 'bb1', 'd3', DO], ['p1', 'am', 'bb1', 'c8', DEN]), 'bb1', [['r1', 'e3'], ['led1', 'b8']]),
  },
  {
    ten: 'Mẫu: Tụ điện nạp từ từ', moTa: 'Bấm Chạy, mở Kết quả để xem điện áp tụ tăng nhanh lúc đầu rồi chậm dần.',
    tao: () => ban([['P1', 'pin-9v', 0, 110], ['R1', 'dien-tro', 60, 20, { giaTri: 10_000 }], ['C1', 'tu-dien', 200, 60, { giaTri: 220 }], ['V1', 'von-ke', 290, 50]],
      ['p1', 'duong', 'r1', '1', DO], ['r1', '2', 'c1', 'duong', CAM], ['c1', 'am', 'p1', 'am', DEN], ['c1', 'duong', 'v1', 'duong', DO], ['c1', 'am', 'v1', 'am', DEN]),
  },
  {
    ten: 'Mẫu: Đèn tắt từ từ nhờ tụ', moTa: 'Bấm Chạy, giữ nút để nạp tụ. Thả nút ra, đèn vẫn sáng thêm rồi mờ dần.',
    tao: () => ban([['P1', 'pin-9v', 0, 140], ['NN1', 'nut-nhan', 50, 10], ['R1', 'dien-tro', 170, 30, { giaTri: 47, congSuat: '1' }], ['C1', 'tu-dien', 180, 120, { giaTri: 2200 }], ['R2', 'dien-tro', 280, 60, { giaTri: 470 }], ['LED1', 'led', 310, 130]],
      ['p1', 'duong', 'nn1', '1t', DO], ['nn1', '2p', 'r1', '1', DO], ['r1', '2', 'c1', 'duong', CAM], ['c1', 'am', 'p1', 'am', DEN], ['c1', 'duong', 'r2', '1', CAM], ['r2', '2', 'led1', 'duong', CAM], ['led1', 'am', 'c1', 'am', DEN]),
  },
  {
    ten: 'Mẫu: Đo LED bằng vôn kế, ampe kế', moTa: 'Vôn kế mắc song song với LED, ampe kế mắc nối tiếp trong mạch.',
    tao: () => ban([['P1', 'pin-9v', 0, 120], ['R1', 'dien-tro', 60, 30, { giaTri: 470 }], ['LED1', 'led', 210, 0], ['V1', 'von-ke', 300, 60], ['A1', 'ampe-ke', 150, 160]],
      ['p1', 'duong', 'r1', '1', DO], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'a1', 'duong', CAM], ['a1', 'am', 'p1', 'am', DEN], ['led1', 'duong', 'v1', 'duong', DO], ['led1', 'am', 'v1', 'am', DEN]),
  },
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
  {
    ten: 'Mẫu: Servo quay qua lại', moTa: 'Servo quay tới 0, 90 rồi 180 độ, mỗi góc dừng một giây. Kéo dây lệnh sang chân khác thì servo không quay nữa.',
    tao: () => ban([
      ['U1', 'arduino-uno', 0, 180, {}, chuongTrinh(servo('D9', 0), cho(1), servo('D9', 90), cho(1), servo('D9', 180), cho(1))],
      ['SV1', 'servo', 230, 0],
    ], ['sv1', 'gnd', 'u1', 'GND1', DEN], ['sv1', 'vcc', 'u1', '5V', DO], ['sv1', 'lenh', 'u1', 'D9', CAM]),
  },
  {
    ten: 'Mẫu: Màn hình LCD hiện nhiệt độ', moTa: 'Cảm biến DHT22 đo, màn hình LCD hiện nhiệt độ và độ ẩm. Bấm Chạy, chọn cảm biến rồi kéo thanh để xem số đổi theo.',
    tao: () => ban([
      ['U1', 'arduino-uno', 0, 0, {}, chuongTrinh(
        { type: 'ml_lcd_so', fields: { DONG: '0', CHU: 'Nhiet do:' }, inputs: { V: { block: { type: 'ml_nhiet', fields: { LOAI: 'NHIET', CHAN: 'D4' } } } } },
        { type: 'ml_lcd_so', fields: { DONG: '1', CHU: 'Do am %:' }, inputs: { V: { block: { type: 'ml_nhiet', fields: { LOAI: 'AM', CHAN: 'D4' } } } } },
        cho(1))],
      ['LCD1', 'man-hinh-lcd', 60, 290], ['DHT1', 'cam-bien-nhiet', 320, 90],
    ], ['lcd1', 'gnd', 'u1', 'GND2', DEN], ['lcd1', 'vcc', 'u1', '5V', DO], ['lcd1', 'sda', 'u1', 'A4', XANH], ['lcd1', 'scl', 'u1', 'A5', CAM],
    ['dht1', 'vcc', 'u1', '3V3', DO], ['dht1', 'gnd', 'u1', 'GND3', DEN], ['dht1', 'sda', 'u1', 'D4', XANH]),
  },
  {
    ten: 'Mẫu: Còi phát bản nhạc', moTa: 'Arduino phát bài “Kìa con bướm vàng” ra loa của máy. Bấm vào còi để tắt tiếng.',
    tao: () => ban([
      ['U1', 'arduino-uno', 0, 180, {}, chuongTrinh(...[[262, 294, 330, 262], [262, 294, 330, 262], [330, 349, 392], [330, 349, 392]].flatMap((cau) => cau.map((n, i) => not('D8', n, cau.length === 3 && i === 2 ? 0.8 : 0.4))), cho(1))],
      ['BZ1', 'coi', 130, 10],
    ], ['bz1', 'duong', 'u1', 'D8', CAM], ['bz1', 'am', 'u1', 'GND1', DEN]),
  },
  {
    ten: 'Mẫu: Nút nhấn bằng ngắt', moTa: 'Đèn đỏ nháy, mỗi lần chờ 2 giây. Nhấn nút thì đèn xanh đổi ngay, không phải đợi hết 2 giây.',
    tao: () => {
      const v = { VAR: { id: 'bat' } }, doc = { block: { type: 'variables_get', fields: v } }, so1 = (NUM: number) => ({ block: { type: 'math_number', fields: { NUM } } });
      return ban([
        ['U1', 'arduino-uno', 0, 190, {}, { ...chuongTrinhDau([{ type: 'ml_ngat', fields: { CHAN: 'D2', KIEU: 'NHAN' }, inputs: { DO: noi(
          { type: 'variables_set', fields: v, inputs: { VALUE: { block: { type: 'math_arithmetic', fields: { OP: 'MINUS' }, inputs: { A: so1(1), B: doc } } } } },
          { type: 'controls_ifelse', inputs: { IF0: { block: { type: 'logic_compare', fields: { OP: 'EQ' }, inputs: { A: doc, B: so1(1) } } }, DO0: noi(ghi('D8', 'BAT')), ELSE: noi(ghi('D8', 'TAT')) } }) } }],
        ghi('D13', 'BAT'), cho(2), ghi('D13', 'TAT'), cho(2)), variables: [{ name: 'bat', id: 'bat' }] }],
        ['R1', 'dien-tro', -40, 100], ['LED1', 'led', 60, 0], ['R2', 'dien-tro', 150, 100], ['LED2', 'led', 240, 0, { mau: 'green' }], ['NN1', 'nut-nhan', 320, 80],
      ], ['u1', 'D13', 'r1', '1', CAM], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'u1', 'GND1', DEN], ['u1', 'D8', 'r2', '1', XANH], ['r2', '2', 'led2', 'duong', XANH], ['led2', 'am', 'u1', 'GND1', DEN], ['u1', 'D2', 'nn1', '1t', CAM], ['nn1', '2t', 'u1', 'GND1', DEN]);
    },
  },
  {
    ten: 'Mẫu: Bật đèn bằng điện thoại qua WiFi', moTa: 'ESP32 nối WiFi ảo và mở một trang web có hai nút. Bấm Chạy rồi mở bảng Kết quả để dùng điện thoại ảo.',
    tao: () => ban([
      ['U1', 'esp32', 0, 0, {}, chuongTrinhDau([{ type: 'ml_wifi_noi', fields: { TEN: ROUTER.ten, MK: ROUTER.matKhau } }],
        { type: 'controls_if', inputs: { IF0: { block: { type: 'ml_web_nut', fields: { CHU: 'Bật đèn' } } }, DO0: noi(ghi('D4', 'BAT')) } },
        { type: 'controls_if', inputs: { IF0: { block: { type: 'ml_web_nut', fields: { CHU: 'Tắt đèn' } } }, DO0: noi(ghi('D4', 'TAT')) } },
        { type: 'ml_web_so', fields: { CHU: 'Nhiệt độ' }, inputs: { V: { block: { type: 'ml_nhiet', fields: { LOAI: 'NHIET', CHAN: 'D15' } } } } })],
      ['R1', 'dien-tro', 170, 130], ['LED1', 'led', 330, 60], ['DHT1', 'cam-bien-nhiet', 180, 200],
    ], ['u1', 'D4', 'r1', '1', CAM], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'u1', 'GND1', DEN], ['u1', '3V3', 'dht1', 'vcc', DO], ['u1', 'GND1', 'dht1', 'gnd', DEN], ['dht1', 'sda', 'u1', 'D15', XANH]),
  },
  {
    ten: 'Mẫu: Điều khiển đèn qua Bluetooth', moTa: 'Điện thoại ảo gửi chữ “bat” hoặc “tat” cho ESP32. Bấm Chạy rồi mở bảng Kết quả để kết nối.',
    tao: () => ban([
      ['U1', 'esp32', 0, 0, {}, chuongTrinhDau([{ type: 'ml_bt_mo', fields: { TEN: 'Den cua toi' } }],
        { type: 'controls_if', inputs: { IF0: { block: { type: 'ml_bt_nhan', fields: { CHU: 'bat' } } }, DO0: noi(ghi('D4', 'BAT'), { type: 'ml_bt_gui', fields: { CHU: 'Đã bật đèn' } }) } },
        { type: 'controls_if', inputs: { IF0: { block: { type: 'ml_bt_nhan', fields: { CHU: 'tat' } } }, DO0: noi(ghi('D4', 'TAT'), { type: 'ml_bt_gui', fields: { CHU: 'Đã tắt đèn' } }) } })],
      ['R1', 'dien-tro', 170, 130], ['LED1', 'led', 330, 60],
    ], ['u1', 'D4', 'r1', '1', CAM], ['r1', '2', 'led1', 'duong', CAM], ['led1', 'am', 'u1', 'GND1', DEN]),
  },
];
