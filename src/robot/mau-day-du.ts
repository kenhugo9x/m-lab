import { ban, CAM, DEN, DO, XANH } from '../khoi-lenh/bai-mau';
import type { BanThietKe } from '../kieu';
import { ktMacDinh, timLoai } from './danh-muc';
import { DK_TRONG, dsKhop } from './dieu-khien';
import type { DieuKhien, Goc, LoaiMon, Mon, TuThe, V3 } from './kieu';
import { doiMon, theGioi } from './lap-rap';
import { Vector3 } from 'three';
import { DongHoc, het } from './dong-hoc';
import { dungCanhTay, xeHaiBanh } from './mau';
import { XetDong } from './xet-dong';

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
export interface MauDu { ten: string; moTa: string; buoc: string[]; tao(): { mon: Mon[]; dk: DieuKhien; /** Bài chỉ để tập tính sức thì không có mạch */ mach?: { ten: string; ban: BanThietKe } } }
/** Hộp 50 g và 100 g nằm cùng tầm với hộp 20 g, chỉ khác góc eo 135 và 180 độ, để đổi góc eo là gắp được. */
function hopThem(tay: Mon[], hop: LoaiMon): Mon[] {
  const eo = dsKhop(tay).find((k) => k.kieu === 'xoay')!, t = theGioi(tay).get(eo.con)!.elements;
  return [[50, 45], [100, 90]].map(([g, do_], i) => { const a = (do_ * Math.PI) / 180, x = 143.8 - t[12], y = 108.5 - t[13], n = (v: number) => Math.round(v * 100) / 100; return { id: `hop-${i + 2}`, loai: 'hop-gap', ten: `HG${i + 2}`, kt: { ...ktMacDinh(hop), mau: ['#3f74b5', '#c4573a'][i] }, nang: g, p: [n(t[12] + x * Math.cos(a) - y * Math.sin(a)), n(t[13] + x * Math.sin(a) + y * Math.cos(a)), 0], q: [0, 0, Math.sin(a / 2), Math.cos(a / 2)] }; });
}
export const MAU_DU: MauDu[] = [
  {
    ten: 'Cánh tay gắp đồ', moTa: 'Cánh tay 4 khớp và tay gắp, 5 servo, Arduino Uno, nguồn 5 V riêng, ba hộp nặng 20, 50 và 100 g. Chương trình gắp hộp 20 g từ chỗ này đặt sang chỗ kia.',
    buoc: ['Bấm Mở. M-Lab tạo một bài robot và một bài mạch.', 'Mở bảng Khớp, bấm “Tới” ở từng tư thế để xem tay cử động. Dưới mỗi khớp có thanh màu cho biết servo đang gánh nặng bao nhiêu.', 'Mở bảng Chạy, bấm “Chạy thử chuỗi”: tay gắp hộp, xoay sang bên rồi thả. Phần này chưa cần mạch.', 'Hai hộp 50 g và 100 g nằm ở góc eo 135 và 180 độ. Cách nhanh nhất để so sánh là đổi số gam của hộp HG1 thành 50 rồi 100, chạy lại và xem thanh màu ở bảng Khớp.', 'Bấm “Đặt hộp về chỗ cũ”, rồi về tư thế Nghỉ.', 'Kéo xuống phần B, xem bảng ghép: mỗi servo trên robot đi với một servo trong mạch. Bấm vào tên để thấy servo đó sáng lên trên bàn.', 'Bấm “Chạy chương trình”. Lúc này chương trình trong Arduino ảo điều khiển robot.', 'Muốn sửa mạch hoặc chương trình thì qua phòng Điện tử, mở bài “Mạch: Cánh tay gắp đồ”.'],
    tao() {
      const { mon: tay, dk } = dungCanhTay(4), hop = timLoai('hop-gap')!, mon: Mon[] = [...tay, { id: 'hop-1', loai: 'hop-gap', ten: 'HG1', kt: ktMacDinh(hop), nang: 20, p: [143.8, 108.5, 0], q: [0, 0, 0, 1] }, ...hopThem(tay, hop)], khop = dsKhop(mon), xoay = khop.filter((k) => k.kieu === 'xoay'), kep = khop.find((k) => k.kieu === 'gap')!;
      const the = (id: string, ten: string, eo: number, g: number[], mo: number) => ({ id, ten, goc: { [xoay[0].id]: eo, [xoay[1].id]: g[0], [xoay[2].id]: g[1], [xoay[3].id]: g[2], [kep.id]: mo } as Goc });
      const them = [the('g1', 'Trên hộp', A, TREN, MO), the('g2', 'Hạ xuống hộp', A, DUOI, MO), the('g3', 'Kẹp hộp', A, DUOI, KEP), the('g4', 'Nhấc hộp', A, TREN, KEP), the('g5', 'Xoay sang bên', B, TREN, KEP), the('g6', 'Đặt hộp xuống', B, DUOI, KEP), the('g7', 'Thả hộp', B, DUOI, MO), the('g8', 'Nhấc tay lên', B, TREN, MO)];
      const S = ['SV1', 'SV2', 'SV3', 'SV4', 'SV5'], CHAN = ['D3', 'D5', 'D6', 'D9', 'D10'], MAU_CHAN = [CAM, XANH, '#2563b8', '#7a45b0', CAM], to = { loaiServo: 'mg996r', tocDo: 0.17 }, nho = { loaiServo: 'mg90s', tocDo: 0.1 };
      const m = ban([['U1', 'arduino-uno', 0, 330, {}, { dung: 'ma', ma: MA_TAY }], ['N1', 'nguon-5v', 60, 60, { dongMax: 5 }], ...S.map((s, i): [string, string, number, number, Record<string, string | number>] => [s, 'servo', 480 + (i % 2) * 260, i * 130, i < 2 ? to : i < 4 ? nho : { loaiServo: 'sg90', tocDo: 0.1 }])],
        ['n1', 'am', 'u1', 'GND2', DEN], ...S.flatMap((s, i): [string, string, string, string, string][] => [['n1', 'duong', s.toLowerCase(), 'vcc', DO], ['n1', 'am', s.toLowerCase(), 'gnd', DEN], ['u1', CHAN[i], s.toLowerCase(), 'lenh', MAU_CHAN[i]]]));
      return { mon, mach: { ten: 'Mạch: Cánh tay gắp đồ', ban: m }, dk: { ...dk, batChat: true, tuThe: [...dk.tuThe, ...them], chuoi: [...them.map((t, i) => ({ tuThe: t.id, giay: [1.2, 0.8, 0.5, 0.8, 1, 0.8, 0.5, 0.8][i] })), { tuThe: 'mau-1', giay: 1.2 }], ghep: { bai: '', tenBai: '', noi: Object.fromEntries([...xoay, kep].map((k, i) => [k.id, { lk: S[i].toLowerCase(), ten: S[i], loai: 'servo' }])) } } };
    },
  },
  {
    ten: 'Xe hai bánh', moTa: 'Xe có hai động cơ N20, mạch L298N, Arduino Uno và một hộp làm vật cản. Chương trình cho xe tiến, lùi và quay tại chỗ.',
    buoc: ['Bấm Mở. M-Lab tạo một bài robot và một bài mạch.', 'Mở bảng Chạy. Ở phần A, bấm Tiến, Lùi, Quay tại chỗ để xe chạy trên mặt bàn. Kéo “Mức điện” để đổi tốc độ. Bấm “Đặt xe về chỗ cũ” để xe quay lại.', 'Kéo hộp HG1 tới trước đầu xe rồi cho xe tiến: xe dừng lại trước hộp và báo.', 'Bỏ hộp ra, cho xe tiến mãi: tới mép bàn thì xe dừng.', 'Để ý: muốn xe tiến, hai động cơ quay ngược chiều nhau, vì chúng được lắp quay lưng vào nhau.', 'Kéo xuống phần B, xem bảng ghép hai động cơ với DC1 và DC2 trong mạch.', 'Bấm “Chạy chương trình”. Dòng trạng thái ghi xe đang tiến, lùi hay quay tại chỗ và số vòng mỗi phút.', 'Muốn đổi thứ tự chạy thì sửa chương trình ở phòng Điện tử, bài “Mạch: Xe hai bánh”.'],
    tao() {
      const mon: Mon[] = [...xeHaiBanh(), { id: 'hop-1', loai: 'hop-gap', ten: 'HG1', kt: { ...ktMacDinh(timLoai('hop-gap')!), dai: 40, rong: 40, cao: 40 }, nang: 50, p: [260, 220, 0], q: [0, 0, 0, 1] }], khop = dsKhop(mon).filter((k) => k.kieu === 'quay');
      const m = ban([['U1', 'arduino-uno', 0, 300, {}, { dung: 'ma', ma: MA_XE }], ['N1', 'nguon-dc', 60, 40, { dienAp: 8 }], ['DK1', 'l298n', 440, 120], ['DC1', 'dong-co-dc', 740, 60], ['DC2', 'dong-co-dc', 740, 260]],
        ['n1', 'duong', 'dk1', '12v', DO], ['n1', 'am', 'dk1', 'gnd', DEN], ['u1', 'GND2', 'dk1', 'gnd', DEN], ['u1', 'D5', 'dk1', 'ena', CAM], ['u1', 'D7', 'dk1', 'in1', XANH], ['u1', 'D8', 'dk1', 'in2', XANH], ['u1', 'D6', 'dk1', 'enb', CAM], ['u1', 'D9', 'dk1', 'in3', '#2563b8'], ['u1', 'D10', 'dk1', 'in4', '#2563b8'],
        ['dk1', 'out1', 'dc1', '1', DO], ['dk1', 'out2', 'dc1', '2', DEN], ['dk1', 'out3', 'dc2', '2', DO], ['dk1', 'out4', 'dc2', '1', DEN]);
      return { mon, mach: { ten: 'Mạch: Xe hai bánh', ban: m }, dk: { ...DK_TRONG, tenKhop: { [khop[0].id]: 'Bánh trái', [khop[1].id]: 'Bánh phải' }, ghep: { bai: '', tenBai: '', noi: Object.fromEntries(khop.map((k, i) => [k.id, { lk: `dc${i + 1}`, ten: `DC${i + 1}`, loai: 'dong-co-dc' }])) } } };
    },
  },
  {
    ten: 'Cánh tay quá dài', moTa: 'Bài cố ý làm sai để tập sửa: cánh tay 3 khớp dùng thanh nhôm dày và dài, khuỷu lại lắp servo SG90 yếu. Không cần mạch điện.',
    buoc: ['Bấm Mở, rồi mở bảng Chạy và bấm “Chạy thử chuỗi”. Robot dừng giữa chừng và báo servo khuỷu quá tải.', 'Mở bảng Khớp, bấm “Trả về góc đã lưu” rồi “Tìm tư thế nặng nhất” để thấy lúc nào khuỷu nặng nhất.', 'Bấm “Kết luận trước khi mua”: dòng đỏ nói khớp nào thiếu sức và robot có đổ không.', 'Sửa lần 1: bấm vào thanh TN2 màu cam, trong Thông số đổi vật liệu từ Nhôm sang Nhựa in 3D. Làm tương tự với tay gắp TG1. Tải giảm nhưng vẫn còn cao.', 'Sửa lần 2: bấm vào servo SV3, thay bằng Servo MG90S. Cùng cỡ nên lắp vừa ngay.', 'Vì tay vẫn dài nên robot còn dễ đổ. Bật “Đế bắt chặt vào bàn”, hoặc làm đế rộng và nặng hơn.', 'Chạy lại chuỗi. Lần này robot đi hết ba tư thế.'],
    tao() {
      const { mon, dk } = dungCanhTay(3, { canh: 150, thanh: 184, kt: { day: 8, rong: 16 } }), khuyu = mon.find((m) => m.loai === 'servo-mg90s')!;
      return { mon: doiMon(mon, khuyu.id, { loai: 'servo-sg90', kt: ktMacDinh(timLoai('servo-sg90')!) }).ds.map((m) => (m.loai === 'thanh-noi' || m.loai === 'tay-gap' ? { ...m, vl: 'nhom' as const } : m)), dk };
    },
  },
  {
    ten: 'Gắp theo điểm', moTa: 'Cánh tay 4 khớp gắp hộp mà không ai phải chỉnh từng khớp: mỗi tư thế là một điểm trên bàn, M-Lab tự tính góc. Không cần mạch điện.',
    buoc: ['Bấm Mở, rồi mở bảng Chạy và bấm “Chạy thử chuỗi”. Tay gắp tới trên hộp, đi thẳng xuống, kẹp, nhấc lên rồi đặt sang chỗ khác.', 'Mở bảng Khớp. Dưới tên các tư thế có ghi điểm: X, Y và độ cao.', 'Bấm “Chỉ điểm trên bàn”, chạm vào một chỗ trên bàn. Robot mờ cho thấy tay sẽ đứng thế nào khi tới đó.', 'Kéo ba mũi tên để chỉnh điểm, rồi bấm “Đi tới”.', 'Thử một điểm thật xa để xem M-Lab báo xa hơn tầm với bao nhiêu, rồi bấm “Dời về chỗ gần nhất”.', 'Tự làm một chuyến gắp: chạm vào hộp, bấm “Đi tới” rồi “Kẹp”. Chạm chỗ muốn đặt, bấm “Đi tới” rồi “Thả”.', 'Muốn robot nhớ để làm lại: sau mỗi việc ở trên, mở bảng Khớp và bấm “Thêm vào chuỗi”. Xong thì mở bảng Chạy, bấm “Chạy thử chuỗi”.'],
    tao() {
      const { mon: tay, dk } = dungCanhTay(4), mon: Mon[] = [...tay, { id: 'hop-1', loai: 'hop-gap', ten: 'HG1', kt: ktMacDinh(timLoai('hop-gap')!), nang: 20, p: [144, 108, 0], q: [0, 0, 0, 1] }], dh = DongHoc.tao(new XetDong(mon)), kep = dsKhop(mon).find((k) => k.kieu === 'gap')!; if ('loi' in dh) throw new Error(dh.loi);
      const the = (id: string, ten: string, p: V3, mo: number): TuThe => ({ id, ten, goc: { ...Object.fromEntries(Object.entries(dh.goc(het(dh.moiCach(new Vector3(...p), [A, ...DUOI], 'xuong')).ds[0])).map(([k, v]) => [k, Math.round(v * 100) / 100])), [kep.id]: mo }, diem: { p, huong: 'xuong' } });
      const them = [the('d1', 'Trên hộp', [144, 108, 50], MO), the('d2', 'Xuống hộp', [144, 108, 25], MO), the('d3', 'Kẹp hộp', [144, 108, 25], KEP), the('d4', 'Nhấc hộp', [144, 108, 50], KEP), the('d5', 'Trên chỗ mới', [45, 167, 50], KEP), the('d6', 'Đặt xuống', [45, 167, 25], KEP), the('d7', 'Thả hộp', [45, 167, 25], MO), the('d8', 'Nhấc tay lên', [45, 167, 50], MO)], thang = ['d2', 'd4', 'd6', 'd8'];
      return { mon, dk: { ...dk, batChat: true, tuThe: [...dk.tuThe, ...them], chuoi: [...them.map((t) => ({ tuThe: t.id, giay: t.id === 'd1' ? 1.5 : 1, ...(thang.includes(t.id) && { thang: true as const }) })), { tuThe: 'mau-1', giay: 1.5 }] } };
    },
  },
];
