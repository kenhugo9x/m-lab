import { ban, CAM, DEN, DO, XANH } from '../khoi-lenh/bai-mau';
import type { BanThietKe } from '../kieu';
import { ktMacDinh, timLoai } from './danh-muc';
import { DK_TRONG, dsKhop } from './dieu-khien';
import type { DieuKhien, Goc, Mon } from './kieu';
import { dungCanhTay, xeHaiBanh } from './mau';

/** Góc các khớp khi gắp hộp: eo, vai, khuỷu, cổ tay (độ) và độ mở của ngón (mm). Hai chỗ đặt hộp chỉ khác góc eo. */
const TREN = [125, 145, 180], DUOI = [130, 162, 158], A = 90, B = 50, MO = 36, KEP = 14;
const MA_TAY = `// Cánh tay gắp hộp ở chỗ A, đặt sang chỗ B, rồi gắp trả lại
#include <Servo.h>
Servo eo, vai, khuyu, coTay, kep;
float cu[5] = {90, 90, 90, 90, 90};   // góc đang đứng của 5 servo

// Đi từ từ tới góc mới trong ms mili giây, 5 servo tới nơi cùng lúc
void den(int a, int b, int c, int d, int e, int ms) {
  float moi[5] = {a, b, c, d, e};
  int n = ms / 20;
  for (int i = 1; i <= n; i++) {
    eo.write(cu[0] + (moi[0] - cu[0]) * i / n);
    vai.write(cu[1] + (moi[1] - cu[1]) * i / n);
    khuyu.write(cu[2] + (moi[2] - cu[2]) * i / n);
    coTay.write(cu[3] + (moi[3] - cu[3]) * i / n);
    kep.write(cu[4] + (moi[4] - cu[4]) * i / n);
    delay(20);
  }
  for (int i = 0; i < 5; i++) cu[i] = moi[i];
}

// Gắp ở góc eo thứ nhất, đặt ở góc eo thứ hai. Kẹp: 160 là mở, 62 là khép
void chuyen(int tu, int toi) {
  den(tu, 125, 145, 180, 160, 1200);   // tới phía trên hộp, mở ngón
  den(tu, 130, 162, 158, 160, 800);    // hạ xuống
  den(tu, 130, 162, 158, 62, 500);     // kẹp hộp
  den(tu, 125, 145, 180, 62, 800);     // nhấc lên
  den(toi, 125, 145, 180, 62, 1000);   // xoay sang chỗ mới
  den(toi, 130, 162, 158, 62, 800);    // hạ xuống
  den(toi, 130, 162, 158, 160, 500);   // thả hộp
  den(toi, 125, 145, 180, 160, 800);   // nhấc tay lên
}

void setup() {
  eo.attach(3);
  vai.attach(5);
  khuyu.attach(6);
  coTay.attach(9);
  kep.attach(10);
  den(90, 90, 90, 90, 90, 500);
}

void loop() {
  chuyen(${A}, ${B});
  den(90, 90, 90, 90, 90, 1200);       // về tư thế nghỉ
  delay(500);
  chuyen(${B}, ${A});
  den(90, 90, 90, 90, 90, 1200);
  delay(500);
}
`;
const MA_XE = `// Xe hai bánh: tiến, lùi, quay tại chỗ, dừng
const int ENA = 5, IN1 = 7, IN2 = 8;    // bánh trái
const int ENB = 6, IN3 = 9, IN4 = 10;   // bánh phải

// Tốc độ từ -255 (lùi hết mức) tới 255 (tiến hết mức)
void banh(int en, int a, int b, int tocDo) {
  digitalWrite(a, tocDo > 0);
  digitalWrite(b, tocDo < 0);
  analogWrite(en, abs(tocDo));
}
void xe(int trai, int phai) {
  banh(ENA, IN1, IN2, trai);
  banh(ENB, IN3, IN4, phai);
}

void setup() {
  pinMode(ENA, OUTPUT); pinMode(IN1, OUTPUT); pinMode(IN2, OUTPUT);
  pinMode(ENB, OUTPUT); pinMode(IN3, OUTPUT); pinMode(IN4, OUTPUT);
}

void loop() {
  xe(255, 255);    // tiến
  delay(2000);
  xe(0, 0);        // dừng
  delay(700);
  xe(-255, -255);  // lùi
  delay(2000);
  xe(0, 0);
  delay(700);
  xe(-200, 200);   // quay tại chỗ sang trái
  delay(1500);
  xe(0, 0);
  delay(700);
}
`;
export interface MauDu { ten: string; moTa: string; buoc: string[]; tao(): { mon: Mon[]; dk: DieuKhien; mach: { ten: string; ban: BanThietKe } } }
export const MAU_DU: MauDu[] = [
  {
    ten: 'Cánh tay gắp đồ', moTa: 'Cánh tay 4 khớp và tay gắp, 5 servo, Arduino Uno, nguồn 5 V riêng, một hộp nhỏ. Chương trình gắp hộp từ chỗ này đặt sang chỗ kia.',
    buoc: ['Bấm Mở. M-Lab tạo một bài robot và một bài mạch.', 'Mở bảng Khớp, bấm “Tới” ở từng tư thế để xem tay cử động.', 'Mở bảng Chạy, bấm “Chạy thử chuỗi”: tay gắp hộp, xoay sang bên rồi thả. Phần này chưa cần mạch.', 'Bấm “Đặt hộp về chỗ cũ”, rồi về tư thế Nghỉ.', 'Kéo xuống phần B, xem bảng ghép: mỗi servo trên robot đi với một servo trong mạch. Bấm vào tên để thấy servo đó sáng lên trên bàn.', 'Bấm “Chạy chương trình”. Lúc này chương trình trong Arduino ảo điều khiển robot.', 'Muốn sửa mạch hoặc chương trình thì qua phòng Điện tử, mở bài “Mạch: Cánh tay gắp đồ”.'],
    tao() {
      const { mon: tay, dk } = dungCanhTay(4), hop = timLoai('hop-gap')!, mon: Mon[] = [...tay, { id: 'hop-1', loai: 'hop-gap', ten: 'HG1', kt: ktMacDinh(hop), p: [143.8, 108.5, 0], q: [0, 0, 0, 1] }], khop = dsKhop(mon), xoay = khop.filter((k) => k.kieu === 'xoay'), kep = khop.find((k) => k.kieu === 'gap')!;
      const the = (id: string, ten: string, eo: number, g: number[], mo: number) => ({ id, ten, goc: { [xoay[0].id]: eo, [xoay[1].id]: g[0], [xoay[2].id]: g[1], [xoay[3].id]: g[2], [kep.id]: mo } as Goc });
      const them = [the('g1', 'Trên hộp', A, TREN, MO), the('g2', 'Hạ xuống hộp', A, DUOI, MO), the('g3', 'Kẹp hộp', A, DUOI, KEP), the('g4', 'Nhấc hộp', A, TREN, KEP), the('g5', 'Xoay sang bên', B, TREN, KEP), the('g6', 'Đặt hộp xuống', B, DUOI, KEP), the('g7', 'Thả hộp', B, DUOI, MO), the('g8', 'Nhấc tay lên', B, TREN, MO)];
      const S = ['SV1', 'SV2', 'SV3', 'SV4', 'SV5'], CHAN = ['D3', 'D5', 'D6', 'D9', 'D10'], MAU_CHAN = [CAM, XANH, '#2563b8', '#7a45b0', CAM], to = { loaiServo: 'mg996r', tocDo: 0.17 }, nho = { loaiServo: 'mg90s', tocDo: 0.1 };
      const m = ban([['U1', 'arduino-uno', 0, 330, {}, { dung: 'ma', ma: MA_TAY }], ['N1', 'nguon-5v', 60, 60, { dongMax: 5 }], ...S.map((s, i): [string, string, number, number, Record<string, string | number>] => [s, 'servo', 480 + (i % 2) * 260, i * 130, i < 2 ? to : i < 4 ? nho : { loaiServo: 'sg90', tocDo: 0.1 }])],
        ['n1', 'am', 'u1', 'GND2', DEN], ...S.flatMap((s, i): [string, string, string, string, string][] => [['n1', 'duong', s.toLowerCase(), 'vcc', DO], ['n1', 'am', s.toLowerCase(), 'gnd', DEN], ['u1', CHAN[i], s.toLowerCase(), 'lenh', MAU_CHAN[i]]]));
      return { mon, mach: { ten: 'Mạch: Cánh tay gắp đồ', ban: m }, dk: { ...dk, tuThe: [...dk.tuThe, ...them], chuoi: [...them.map((t, i) => ({ tuThe: t.id, giay: [1.2, 0.8, 0.5, 0.8, 1, 0.8, 0.5, 0.8][i] })), { tuThe: 'mau-1', giay: 1.2 }], ghep: { bai: '', tenBai: '', noi: Object.fromEntries([...xoay, kep].map((k, i) => [k.id, { lk: S[i].toLowerCase(), ten: S[i], loai: 'servo' }])) } } };
    },
  },
  {
    ten: 'Xe hai bánh', moTa: 'Xe có hai động cơ N20, mạch L298N, Arduino Uno. Chương trình cho xe tiến, lùi và quay tại chỗ.',
    buoc: ['Bấm Mở. M-Lab tạo một bài robot và một bài mạch.', 'Mở bảng Chạy. Ở phần A, bấm Tiến, Lùi, Quay tại chỗ để xem hai bánh quay ra sao. Kéo “Mức điện” để đổi tốc độ.', 'Để ý: muốn xe tiến, hai động cơ quay ngược chiều nhau, vì chúng được lắp quay lưng vào nhau.', 'Kéo xuống phần B, xem bảng ghép hai động cơ với DC1 và DC2 trong mạch.', 'Bấm “Chạy chương trình”. Dòng trạng thái ghi xe đang tiến, lùi hay quay tại chỗ và số vòng mỗi phút.', 'Xe đứng yên trên bàn, chỉ có bánh quay. Muốn đổi thứ tự chạy thì sửa chương trình ở phòng Điện tử, bài “Mạch: Xe hai bánh”.'],
    tao() {
      const mon = xeHaiBanh(), khop = dsKhop(mon).filter((k) => k.kieu === 'quay');
      const m = ban([['U1', 'arduino-uno', 0, 300, {}, { dung: 'ma', ma: MA_XE }], ['N1', 'nguon-dc', 60, 40, { dienAp: 8 }], ['DK1', 'l298n', 440, 120], ['DC1', 'dong-co-dc', 740, 60], ['DC2', 'dong-co-dc', 740, 260]],
        ['n1', 'duong', 'dk1', '12v', DO], ['n1', 'am', 'dk1', 'gnd', DEN], ['u1', 'GND2', 'dk1', 'gnd', DEN], ['u1', 'D5', 'dk1', 'ena', CAM], ['u1', 'D7', 'dk1', 'in1', XANH], ['u1', 'D8', 'dk1', 'in2', XANH], ['u1', 'D6', 'dk1', 'enb', CAM], ['u1', 'D9', 'dk1', 'in3', '#2563b8'], ['u1', 'D10', 'dk1', 'in4', '#2563b8'],
        ['dk1', 'out1', 'dc1', '1', DO], ['dk1', 'out2', 'dc1', '2', DEN], ['dk1', 'out3', 'dc2', '2', DO], ['dk1', 'out4', 'dc2', '1', DEN]);
      return { mon, mach: { ten: 'Mạch: Xe hai bánh', ban: m }, dk: { ...DK_TRONG, tenKhop: { [khop[0].id]: 'Bánh trái', [khop[1].id]: 'Bánh phải' }, ghep: { bai: '', tenBai: '', noi: Object.fromEntries(khop.map((k, i) => [k.id, { lk: `dc${i + 1}`, ten: `DC${i + 1}`, loai: 'dong-co-dc' }])) } } };
    },
  },
];
