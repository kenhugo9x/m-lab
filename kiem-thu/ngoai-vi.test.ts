import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { BanThietKe } from '../src/kieu';
import { BAI_MAU } from '../src/khoi-lenh/bai-mau';
import { bienDich } from '../src/khoi-lenh/cpp/chay-ma';
import { maArduino } from '../src/khoi-lenh/ma-arduino';
import { DANH_MUC, thongSoMacDinh } from '../src/linh-kien/danh-muc';
import { MayChay } from '../src/tinh-toan/chay';
import { moNgspice } from '../src/tinh-toan/dong-co-tinh';
import type { BoTinh } from '../src/tinh-toan/mach';

let tinh: BoTinh;
beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(await readFile('src/tinh-toan/ngspice/ngspice.wasm'), { headers: { 'content-type': 'application/wasm' } }));
  tinh = await moNgspice('http://m-lab/ngspice.wasm');
}, 30_000);

type LK = [id: string, loai: string, thongSo?: Record<string, string | number>, ma?: string];
const ban = (lk: LK[], ...day: string[]): BanThietKe => ({
  phienBan: 3,
  linhKien: lk.map(([id, loai, t, ma]) => ({ id, loai, ten: id, x: 0, y: 0, xoay: 0, thongSo: { ...thongSoMacDinh(DANH_MUC.find((l) => l.loai === loai)!), ...t }, ...(ma !== undefined && { chuongTrinh: { ma, dung: 'ma' as const } }) })),
  day: day.map((d, i) => { const [a, b] = d.split(' '); return { id: `d${i}`, tu: a.split('.') as [string, string], den: b.split('.') as [string, string], mau: '#c8372d' }; }),
});
const troi = async (m: MayChay, ms: number) => { for (let i = 0; i < ms; i += 20) await m.buoc(20); };
const chu = (m: MayChay) => m.manHinh.map((x) => x.chu);
const td = (m: MayChay) => m.bao.map((b) => b.tieuDe);
const loi = (ma: string, bo = 'arduino-uno') => bienDich(ma, bo).loi.map((l) => l.chu)[0] ?? '';
const mau = (ten: string) => BAI_MAU.find((x) => x.ten.includes(ten))!.tao();

describe('Servo', () => {
  const NOI = ['U.GND1 S.gnd', 'U.5V S.vcc', 'U.D9 S.lenh'];
  const sv = (setup: string, loop = '', noi = NOI, them: LK[] = []) => new MayChay(ban([['U', 'arduino-uno', {}, `#include <Servo.h>\nServo s;\nvoid setup() { Serial.begin(9600); ${setup} }\nvoid loop() { ${loop} }`], ['S', 'servo'], ...them], ...noi), tinh);
  it('attach quay tới 90 độ, write quay tới đúng góc, theo tốc độ thật rồi đứng yên', async () => {
    const m = sv('s.attach(9); delay(1000); s.write(180);'); await troi(m, 1000); expect(m.servo.S.goc).toBeCloseTo(92.7, 0); expect(m.servo.S.viec).toBe('giu');
    await troi(m, 100); expect(m.servo.S.viec).toBe('quay'); expect(m.servo.S.goc).toBeGreaterThan(110); expect(m.servo.S.goc).toBeLessThan(170);
    await troi(m, 300); expect(m.servo.S).toEqual({ goc: 180, viec: 'giu' }); expect(m.bao).toEqual([]);
  });
  it('mọi góc: sai không quá 1 độ; ngoài 0–180 thì dừng ở hai đầu', async () => {
    for (const [viet, dung] of [[0, 0], [45, 45], [90, 90], [135, 135], [180, 180], [300, 180], [-20, 0], [1500, 92.7]]) { const m = sv(`s.attach(9); s.write(${viet});`); await troi(m, 700); expect(Math.abs(m.servo.S.goc - dung), `${viet}`).toBeLessThan(1); }
  });
  it('dòng điện: đang quay lớn hơn lúc giữ yên, cộng vào dòng của bo', async () => {
    const m = sv('s.attach(9); s.write(0); delay(1000); s.write(180);'); await troi(m, 900); expect(m.kq.lk.S.i).toBeCloseTo(0.01, 3); const n = m.kq.lk.U.i;
    await troi(m, 260); expect(m.kq.lk.S.i).toBeCloseTo(0.15, 2); expect(m.kq.lk.U.i - n).toBeCloseTo(0.14, 2); await troi(m, 600); expect(m.kq.lk.S.i).toBeCloseTo(0.01, 3);
  });
  it('đọc lại góc, attached, detach thì servo đứng nguyên', async () => {
    const m = sv('Serial.println(s.attached()); s.attach(9); for (int g = 0; g <= 180; g += 30) { s.write(g); Serial.print(s.read()); Serial.print(" "); } Serial.println(s.readMicroseconds()); s.write(60); delay(500); s.detach(); s.write(170); Serial.println(s.attached());');
    await troi(m, 1200); expect(chu(m)).toEqual(['0', '0 30 60 90 120 150 180 2400', '0']); expect(m.servo.S.goc).toBeCloseTo(60, 0); expect(m.servo.S.viec).toBe('cho');
  });
  it('dây nối sai thì không quay và nói rõ vì sao', async () => {
    const L = 's.attach(9); s.write(120);';
    const a = sv(L, '', NOI.slice(0, 2)); await troi(a, 500); expect(a.servo.S.goc).toBe(0); expect(td(a)).toContain('S chưa nối dây lệnh');
    const b = sv(L, '', ['U.GND1 S.gnd', 'U.3V3 S.vcc', 'U.D9 S.lenh']); await troi(b, 500); expect(b.servo.S).toEqual({ goc: 0, viec: 'khong-dien' }); expect(td(b)).toContain('S chưa đủ điện để quay');
    const c = sv(L, '', ['U.D9 S.lenh', 'P.duong S.vcc', 'P.am S.gnd'], [['P', 'nguon-5v']]); await troi(c, 500); expect(c.servo.S.goc).toBe(0); expect(td(c)).toContain('S không nhận được lệnh'); expect(c.bao.find((x) => x.lk === 'S')!.chiTiet).toContain('GND');
    const d = sv(L, '', ['U.D9 S.lenh', 'P.duong S.vcc', 'P.am S.gnd', 'P.am U.GND1'], [['P', 'nguon-5v']]); await troi(d, 500); expect(d.servo.S.goc).toBeCloseTo(120, 0); expect(d.bao).toEqual([]);
    const e = sv(L, '', ['P.duong S.vcc', 'P.am S.gnd'], [['P', 'pin-9v']]); await troi(e, 100); expect(td(e)).toContain('S nhận điện áp quá cao');
    const f = sv(L, '', ['U.5V S.gnd', 'U.GND1 S.vcc']); await troi(f, 100); expect(td(f)).toContain('S bị nối ngược nguồn');
    const g = sv('pinMode(9, OUTPUT); analogWrite(9, 100);'); await troi(g, 300); expect(g.servo.S.goc).toBe(0); expect(td(g)).toContain('S nhận lệnh không đúng kiểu');
  });
  it('lệnh đi qua điện trở vẫn quay đúng', async () => { const m = sv('s.attach(9); s.write(150);', '', ['U.GND1 S.gnd', 'U.5V S.vcc', 'U.D9 R.1', 'R.2 S.lenh'], [['R', 'dien-tro', { giaTri: 1000 }]]); await troi(m, 600); expect(m.servo.S.goc).toBeCloseTo(150, 0); expect(m.bao).toEqual([]); });
  it('hai servo trong mảng quay hai góc khác nhau, có đèn PWM bên cạnh', async () => {
    const m = new MayChay(ban([['U', 'arduino-uno', {}, '#include <Servo.h>\nServo s[2];\nvoid setup() { s[0].attach(9); s[1].attach(6); s[0].write(30); s[1].write(140); analogWrite(3, 90); }\nvoid loop() {}'], ['A', 'servo'], ['B', 'servo'], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']],
      'U.GND1 A.gnd', 'U.5V A.vcc', 'U.D9 A.lenh', 'U.GND1 B.gnd', 'U.5V B.vcc', 'U.D6 B.lenh', 'U.D3 R.1', 'R.2 D.duong', 'D.am U.GND1'), tinh);
    await troi(m, 700); expect(m.servo.A.goc).toBeCloseTo(30, 0); expect(m.servo.B.goc).toBeCloseTo(140, 0); expect(m.bao).toEqual([]);
  });
  it('ESP32: thư viện ESP32Servo, và ledcWrite 50 Hz tự tính xung', async () => {
    const e = (ma: string) => new MayChay(ban([['U', 'esp32', {}, ma], ['S', 'servo']], 'U.GND1 S.gnd', 'U.VIN S.vcc', 'U.D13 S.lenh'), tinh);
    const m = e('#include <ESP32Servo.h>\nServo s;\nvoid setup() { s.setPeriodHertz(50); s.attach(13, 500, 2400); delay(400); s.write(70); }\nvoid loop() {}'); await troi(m, 300); expect(m.servo.S).toEqual({ goc: 0, viec: 'cho' }); await troi(m, 600); expect(Math.abs(m.servo.S.goc - 67)).toBeLessThan(3); expect(m.bao).toEqual([]);
    const l = e('void setup() { ledcAttach(13, 50, 16); ledcWrite(13, 4915); }\nvoid loop() {}'); await troi(l, 500); expect(Math.abs(l.servo.S.goc - 92.7)).toBeLessThan(1);
  });
  it('dùng sai trong mã thì báo rõ', async () => {
    expect(loi('Servo s;\nvoid setup() {}\nvoid loop() {}', 'esp32')).toContain('#include <ESP32Servo.h>'); expect(loi('#include <Servo.h>\nServo s;\nvoid setup() { s.quay(9); }\nvoid loop() {}')).toContain('Servo.quay');
    const m = sv('s.attach(5); analogWrite(9, 100);'); await troi(m, 100); expect(m.bao[0].chiTiet).toContain('chân 9 và 10');
  });
  it('bài mẫu khối lệnh quay 0, 90, 180; mã xuất ra dùng thư viện Servo', async () => {
    const b = mau('Servo'), m = new MayChay(b, tinh), ma = maArduino(b.linhKien[0].chuongTrinh, 'arduino-uno'); expect(ma).toContain('#include <Servo.h>\nServo servo9;'); expect(ma).toContain('servo9.attach(9);'); expect(ma).toContain('servo9.write(180);');
    await troi(m, 700); expect(m.servo.sv1.goc).toBeLessThan(1); await troi(m, 1000); expect(m.servo.sv1.goc).toBeCloseTo(90, 0); await troi(m, 1000); expect(m.servo.sv1.goc).toBeCloseTo(180, 0); expect(m.bao).toEqual([]);
  });
});

describe('Màn hình LCD I2C', () => {
  const NOI = ['U.GND1 L.gnd', 'U.5V L.vcc', 'U.A4 L.sda', 'U.A5 L.scl'];
  const may = (setup: string, loop = '', noi = NOI, ts = {}) => new MayChay(ban([['U', 'arduino-uno', {}, `#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nvoid setup() { Serial.begin(9600); ${setup} }\nvoid loop() { ${loop} }`], ['L', 'man-hinh-lcd', ts]], ...noi), tinh);
  const doc = (m: MayChay, id = 'L') => { const s = m.lcd[id].o.map((c) => String.fromCharCode(c)).join(''); return [s.slice(0, 16).trimEnd(), s.slice(16).trimEnd()]; };
  const D = 'lcd.init(); lcd.backlight(); ';
  it('in chữ, số, sang dòng, ghi đè, xóa', async () => {
    const m = may(`${D}lcd.print("Xin chao"); lcd.setCursor(3, 1); lcd.print(28.5, 1); lcd.write(223); lcd.print('C'); delay(500); lcd.setCursor(0, 0); lcd.print("Tam"); delay(500); lcd.clear(); lcd.print(7);`);
    await troi(m, 500); expect(m.lcd.L.viec).toBe('cho'); expect(m.lcd.L.o.slice(0, 16)).toEqual(Array(16).fill(255)); expect(m.lcd.L.den).toBe(true);
    await troi(m, 800); expect(doc(m)).toEqual(['Xin chao', '   28.5ßC']); expect(m.lcd.L).toMatchObject({ viec: 'chay', den: true, tro: null }); expect(m.bao).toEqual([]);
    await troi(m, 400); expect(doc(m)[0]).toBe('Tam chao'); await troi(m, 500); expect(doc(m)).toEqual(['7', '']);
  });
  it('dài quá 16 ô thì phần dư nằm ngoài màn hình, cuộn thì thấy; quá 40 ô thì xuống dòng 2', async () => {
    const m = may(`${D}lcd.print("0123456789ABCDEFGHIJ"); delay(500); for (int i = 0; i < 4; i++) lcd.scrollDisplayLeft(); delay(500); lcd.home(); for (int i = 0; i < 42; i++) lcd.print(i % 10);`);
    await troi(m, 1400); expect(doc(m)[0]).toBe('0123456789ABCDEF'); await troi(m, 500); expect(doc(m)[0]).toBe('456789ABCDEFGHIJ'); await troi(m, 600); expect(doc(m)).toEqual(['0123456789012345', '01']);
  });
  it('chữ tự vẽ, con trỏ, tắt hiện, tắt đèn nền và dòng điện', async () => {
    const m = may(`byte tim[8] = {0, 10, 31, 31, 14, 4, 0, 0}; ${D}lcd.createChar(0, tim); lcd.setCursor(5, 1); lcd.write(byte(0)); lcd.cursor(); lcd.blink(); delay(500); lcd.noDisplay(); lcd.noBacklight();`);
    await troi(m, 1400); expect(m.lcd.L.o[21]).toBe(0); expect(m.lcd.L.cg!.slice(0, 8)).toEqual([0, 10, 31, 31, 14, 4, 0, 0]); expect(m.lcd.L.tro).toEqual({ x: 6, y: 1, gach: true, nhay: true }); expect(m.kq.lk.L.i).toBeCloseTo(0.02, 3);
    await troi(m, 500); expect(doc(m)).toEqual(['', '']); expect(m.lcd.L.den).toBe(false); expect(m.kq.lk.L.i).toBeCloseTo(0.002, 4);
  });
  it('nối sai, sai địa chỉ, thiếu điện: không hiện chữ và nói rõ vì sao', async () => {
    const thu = async (noi: string[], ts = {}) => { const m = may(`${D}lcd.print("A");`, '', noi, ts); await troi(m, 1400); return { m, bao: m.bao.map((b) => `${b.tieuDe}. ${b.chiTiet}`).join('\n') }; };
    const a = await thu(['U.GND1 L.gnd', 'U.5V L.vcc', 'U.A5 L.sda', 'U.A4 L.scl']); expect(a.bao).toContain('đảo chỗ'); expect(a.m.lcd.L.viec).toBe('cho');
    expect((await thu(NOI, { diaChi: '0x3F' })).bao).toMatch(/địa chỉ 0x27.*địa chỉ 0x3F/); expect((await thu(NOI.slice(0, 2))).bao).toContain('SDA của màn hình vào chân A4');
    const b = await thu(['U.GND1 L.gnd', 'U.3V3 L.vcc', ...NOI.slice(2)]); expect(b.bao).toContain('L chưa đủ điện để hiện chữ'); expect(b.m.lcd.L).toMatchObject({ viec: 'khong-dien', o: [] });
    const c = await thu(['U.GND1 L.vcc', 'U.5V L.gnd']); expect(c.bao).toContain('nối ngược nguồn');
  });
  it('chữ có dấu: hiện ký tự lạ như màn hình thật và nhắc viết không dấu; ký hiệu độ thì không nhắc', async () => {
    const m = may(`${D}lcd.print("Độ");`); await troi(m, 1300); expect(td(m)).toEqual(['L hiện chữ lạ']); const k = may(`${D}lcd.print("28\\337C 29\\xDF");`); await troi(k, 1300); expect(doc(k)[0]).toBe('28ßC 29ß'); expect(k.bao).toEqual([]);
  });
  it('dò địa chỉ bằng Wire; quên init thì nhắc; println thì nhắc', async () => {
    const m = may('Wire.begin(); for (byte d = 1; d < 127; d++) { Wire.beginTransmission(d); if (Wire.endTransmission() == 0) Serial.println(d, HEX); }'); await troi(m, 300); expect(chu(m)).toEqual(['27']); expect(m.bao).toEqual([]);
    const ma = (s: string) => bienDich(`#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nvoid setup() { ${s} }\nvoid loop() {}`, 'esp32').nhac.map((x) => x.chu).join(); expect(ma('lcd.print(1);')).toContain('lcd.init()'); expect(ma('lcd.init(); lcd.println(1);')).toContain('setCursor'); expect(ma('lcd.init(); lcd.print(1);')).toBe('');
    expect(loi('#include <LiquidCrystal.h>\nvoid setup() {}\nvoid loop() {}')).toContain('LiquidCrystal_I2C');
  });
  it('ESP32: chân mặc định 21, 22 và chân tự chọn; nhắc chuyện 5 V và 3,3 V', async () => {
    for (const [w, a, b] of [['', 'D21', 'D22'], ['Wire.begin(25, 26);', 'D25', 'D26']]) {
      const m = new MayChay(ban([['U', 'esp32', {}, `#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nvoid setup() { ${w} ${D}lcd.print("ESP"); }\nvoid loop() {}`], ['L', 'man-hinh-lcd']], 'U.GND1 L.gnd', 'U.VIN L.vcc', `U.${a} L.sda`, `U.${b} L.scl`), tinh);
      await troi(m, 1300); expect(doc(m)[0]).toBe('ESP'); expect(m.bao.map((x) => x.muc)).toEqual(['goi-y']);
    }
  });
  it('bài mẫu khối lệnh: hiện nhiệt độ, độ ẩm, đổi theo cảm biến', async () => {
    const b = mau('LCD'), m = new MayChay(b, tinh); await troi(m, 1500); expect(doc(m, 'lcd1')).toEqual(['Nhiet do: 28', 'Do am %: 65']); expect(m.bao).toEqual([]);
    m.doiBan({ ...b, linhKien: b.linhKien.map((l) => (l.id === 'dht1' ? { ...l, thongSo: { nhietDo: 9.5, doAm: 70 } } : l)) }); await troi(m, 1300); expect(doc(m, 'lcd1')).toEqual(['Nhiet do: 9.5', 'Do am %: 70']);
    const ma = maArduino(b.linhKien[0].chuongTrinh, 'arduino-uno'); expect(ma).toContain('ghiLcd(0, String("Nhiet do: ") + soGon(dht4.readTemperature()));'); expect(ma).toContain('lcd.init();');
    const c = maArduino({ blocks: { blocks: [{ type: 'ml_chinh', inputs: { DAU: { block: { type: 'ml_lcd_chu', fields: { DONG: '1', CHU: 'Độ ẩm 28 °C' } } } } }] } }, 'arduino-uno'); expect(c).toContain('ghiLcd(1, "Do am 28 \\xDF" "C");');
  });
});

describe('Còi và tone', () => {
  const NOI = ['U.D8 B.duong', 'B.am U.GND1'];
  const may = (setup: string, loop = '', ts = {}, noi = NOI, bo = 'arduino-uno', them: LK[] = [], dau = '') => new MayChay(ban([['U', bo, {}, `${dau}\nvoid setup() { ${setup} }\nvoid loop() { ${loop} }`], ['B', 'coi', ts], ...them], ...noi), tinh);
  /** Ghi lại [tần số, số ms] của từng tiếng */
  const nghe = async (m: MayChay, ms: number, id = 'B') => { const ds: [number, number][] = []; for (let t = 0; t < ms; t += 10) { await m.buoc(10); const hz = m.coi[id]; if (ds.length && ds[ds.length - 1][0] === hz) ds[ds.length - 1][1] += 10; else ds.push([hz, 10]); } return ds; };
  it('tone, đổi nốt, hết giờ tự tắt, noTone', async () => {
    const m = may('tone(8, 440); delay(300); tone(8, 523); delay(200); noTone(8); delay(100); tone(8, 1000, 150);'); await troi(m, 60); const d = (await nghe(m, 1140)).filter(([, t]) => t > 20); d[0][1] += 60;
    expect(d.map(([hz]) => hz)).toEqual([440, 523, 0, 1000, 0]); [300, 200, 100, 150].forEach((t, i) => expect(Math.abs(d[i][1] - t), `${i}`).toBeLessThanOrEqual(50)); expect(m.bao).toEqual([]);
  });
  it('Uno: đang kêu ở chân này thì tone chân khác không có tác dụng, xong rồi mới được', async () => {
    const m = may('tone(8, 440, 200); tone(7, 900, 100); delay(300); tone(7, 600, 100);', '', {}, [...NOI, 'U.D7 C.duong', 'C.am U.GND1'], 'arduino-uno', [['C', 'coi']]); const c: number[] = []; for (let i = 0; i < 60; i++) { await m.buoc(10); if (m.coi.C && !c.includes(m.coi.C)) c.push(m.coi.C); } expect(c).toEqual([600]);
  });
  it('ESP32: các tiếng có thời gian xếp hàng, phát lần lượt; ledcWriteTone', async () => {
    const E = ['U.D25 B.duong', 'B.am U.GND1'], m = may('tone(25, 500, 200); tone(25, 700, 200);', '', {}, E, 'esp32'); const d = (await nghe(m, 700)).filter(([, t]) => t > 60); expect(d.map(([h]) => h)).toEqual([500, 700, 0]);
    const l = may('ledcAttach(25, 2000, 8); ledcWriteTone(25, 880);', '', {}, E, 'esp32'); await troi(l, 200); expect(l.coi.B).toBe(880);
  });
  it('còi thụ động: chỉ có điện thì không kêu và được nhắc; bật tắt nhanh bằng digitalWrite, analogWrite thì kêu', async () => {
    const m = may('pinMode(8, OUTPUT); digitalWrite(8, HIGH);'); await troi(m, 200); expect(m.coi.B).toBe(0); await troi(m, 500); expect(td(m)).toEqual(['B có điện mà không kêu']);
    const n = may('pinMode(8, OUTPUT);', 'digitalWrite(8, HIGH); delay(1); digitalWrite(8, LOW); delay(1);'); await troi(n, 400); expect(n.coi.B).toBe(500); expect(n.bao).toEqual([]);
    const p = may('analogWrite(9, 128);', '', {}, ['U.D9 B.duong', 'B.am U.GND1']); await troi(p, 200); expect(p.coi.B).toBe(490);
  });
  it('còi chủ động: có điện là kêu, đấu ngược thì báo; dòng lớn hơn còi thụ động nhiều', async () => {
    const c = (ds: string[], ap = 5) => new MayChay(ban([['P', 'nguon-dc', { dienAp: ap }], ['B', 'coi', { kieu: 'chu-dong' }]], ...ds), tinh), T = ['P.duong B.duong', 'B.am P.am'];
    const m = c(T); await troi(m, 100); expect(m.coi.B).toBe(2300); expect(m.kq.lk.B.i).toBeCloseTo(0.03, 3); expect(m.bao).toEqual([]);
    const n = c(['P.duong B.am', 'B.duong P.am']); await troi(n, 100); expect(n.coi.B).toBe(0); expect(td(n)).toContain('B đang được đấu ngược cực');
    const v = c(T, 12); await troi(v, 100); expect(td(v)).toContain('B nhận điện áp quá cao'); const y = c(T, 1.5); await troi(y, 100); expect(y.coi.B).toBe(0); expect(td(y)).toContain('B không kêu vì thiếu điện');
    const t = may('tone(8, 440);'); await troi(t, 200); expect(t.kq.lk.B.i).toBeLessThan(1e-4);
  });
  it('qua điện trở vẫn kêu; hở dây thì im', async () => {
    const m = may('tone(8, 440);', '', {}, ['U.D8 R.1', 'R.2 B.duong', 'B.am U.GND1'], 'arduino-uno', [['R', 'dien-tro', { giaTri: 100 }]]); await troi(m, 200); expect(m.coi.B).toBe(440);
    const h = may('tone(8, 440);', '', {}, ['U.D8 B.duong']); await troi(h, 300); expect(h.coi.B).toBe(0); expect(td(h).join()).toContain('hở');
  });
  it('tên nốt trong pitches.h đúng bảng của Arduino', async () => {
    const m = may('Serial.begin(9600); Serial.print(NOTE_B0); Serial.print(" "); Serial.print(NOTE_C4); Serial.print(" "); Serial.print(NOTE_A4); Serial.print(" "); Serial.print(NOTE_DS8);', '', {}, NOI, 'arduino-uno', [], '#include "pitches.h"'); await troi(m, 60); expect(chu(m)).toEqual(['31 262 440 4978']);
    expect(bienDich('void setup() { analogWrite(3, 9); tone(8, 9); }\nvoid loop() {}', 'arduino-uno').nhac[0].chu).toContain('chân 3 và 11');
  });
  it('bài mẫu phát đúng giai điệu', async () => {
    const b = mau('Còi'), d = (await nghe(new MayChay(b, tinh), 6700, 'bz1')).filter(([h, t]) => h && t > 100); expect(d.map(([h]) => h)).toEqual([262, 294, 330, 262, 262, 294, 330, 262, 330, 349, 392, 330, 349, 392]); d.forEach(([, t], i) => expect(Math.abs(t - (i === 10 || i === 13 ? 720 : 360)), `${i}`).toBeLessThanOrEqual(i ? 40 : 70)); // tiếng đầu tiên chờ tính mạch xong
    const ma = maArduino(b.linhKien[0].chuongTrinh, 'arduino-uno'); expect(ma).toContain('phatTieng(8, 262, 400);'); expect(ma).toContain('tone(chan, hz);');
  });
});

describe('Ngắt', () => {
  const NUT = ['U.D2 N.1t', 'N.2t U.GND1'];
  const may = (dau: string, setup: string, loop = '', bo = 'arduino-uno', noi = NUT, them: LK[] = []) => new MayChay(ban([['U', bo, {}, `${dau}\nvoid setup() { Serial.begin(9600); ${setup} }\nvoid loop() { ${loop} }`], ['N', 'nut-nhan'], ...them], ...noi), tinh);
  const nhan = async (m: MayChay, giu = 60, nghi = 60) => { m.giuNut('N', true); await troi(m, giu); m.giuNut('N', false); await troi(m, nghi); };
  const DEM = 'volatile int n = 0; void dem() { n++; }';
  it('chạy ngay cả khi đang delay dài, delay vẫn đủ thời gian', async () => {
    const m = may('volatile unsigned long luc = 0; void nut() { luc = millis(); digitalWrite(8, HIGH); }', 'pinMode(8, OUTPUT); pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), nut, FALLING); delay(3000); Serial.println(luc); Serial.println(millis());', '', 'arduino-uno', [...NUT, 'U.D8 R.1', 'R.2 U.GND1'], [['R', 'dien-tro']]);
    await troi(m, 1000); expect(m.kq.ap['U/D8']).toBeLessThan(0.1); await nhan(m, 100); expect(m.kq.ap['U/D8']).toBeGreaterThan(4); expect(chu(m)).toEqual([]);
    await troi(m, 2200); const [a, b] = chu(m).map(Number); expect(a).toBeGreaterThanOrEqual(1000); expect(a).toBeLessThanOrEqual(1060); expect(b).toBeGreaterThanOrEqual(3000); expect(b).toBeLessThan(3030);
  });
  it('đúng kiểu: FALLING, RISING mỗi lần nhấn một lần, CHANGE hai lần, LOW chạy liên tục lúc giữ', async () => {
    for (const [k, dung] of [['FALLING', 3], ['RISING', 3], ['CHANGE', 6]] as const) { const m = may(DEM, `pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), dem, ${k});`, 'delay(100); Serial.println(n);'); await troi(m, 100); for (let i = 0; i < 3; i++) await nhan(m); await troi(m, 200); expect(chu(m).at(-1), k).toBe(String(dung)); }
    const m = may(DEM, 'pinMode(2, INPUT_PULLUP); attachInterrupt(0, dem, LOW);', 'delay(100); Serial.println(n);'); await troi(m, 300); expect(chu(m).at(-1)).toBe('0'); await nhan(m, 200, 200); expect(Number(chu(m).at(-1))).toBeGreaterThan(5);
  });
  it('detachInterrupt thôi đếm; noInterrupts giữ lại, interrupts thì xử lý', async () => {
    const m = may(DEM, 'pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), dem, FALLING); delay(500); detachInterrupt(digitalPinToInterrupt(2)); delay(500); Serial.println(n);'); await troi(m, 200); await nhan(m); await troi(m, 300); await nhan(m); await troi(m, 500); expect(chu(m)).toEqual(['1']);
    const k = may(DEM, 'pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), dem, FALLING); noInterrupts(); delay(600); Serial.println(n); interrupts(); delay(1); Serial.println(n);'); await troi(k, 200); await nhan(k); await nhan(k); await troi(k, 500); expect(chu(k)).toEqual(['0', '1']);
  });
  it('ESP32 dùng được chân bất kỳ, IRAM_ATTR; hai ngắt riêng nhau', async () => {
    const m = may('volatile int a = 0, b = 0; void IRAM_ATTR fa() { a++; } void IRAM_ATTR fb() { b++; }', 'pinMode(27, INPUT_PULLUP); pinMode(26, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(27), fa, FALLING); attachInterrupt(26, fb, CHANGE);', 'delay(100); Serial.printf("%d %d\\n", a, b);', 'esp32', ['U.D27 N.1t', 'N.2t U.GND1', 'U.D26 M.1t', 'M.2t U.GND1'], [['M', 'nut-nhan']]);
    await troi(m, 200); await nhan(m); m.giuNut('M', true); await troi(m, 60); m.giuNut('M', false); await troi(m, 300); expect(chu(m).at(-1)).toBe('1 2');
  });
  it('hai bo nối nhau: bo này nháy chân, bo kia đếm đủ từng xung', async () => {
    const m = new MayChay(ban([['U', 'arduino-uno', {}, `${DEM}\nvoid setup() { Serial.begin(9600); pinMode(2, INPUT); attachInterrupt(digitalPinToInterrupt(2), dem, RISING); }\nvoid loop() { delay(1500); Serial.println(n); }`], ['P', 'arduino-uno', {}, 'void setup() { pinMode(7, OUTPUT); delay(200); for (int i = 0; i < 20; i++) { digitalWrite(7, HIGH); delay(5); digitalWrite(7, LOW); delay(5); } }\nvoid loop() {}']], 'P.D7 U.D2', 'P.GND1 U.GND1'), tinh);
    await troi(m, 1600); expect(chu(m)).toEqual(['20']);
  });
  it('hàm ngắt đọc chân thấy đúng mức lúc xảy ra, micros đo đúng độ dài xung', async () => {
    const m = new MayChay(ban([['U', 'arduino-uno', {}, 'volatile unsigned long a = 0, dai = 0; void do_() { if (digitalRead(2)) a = micros(); else dai = micros() - a; }\nvoid setup() { Serial.begin(9600); pinMode(2, INPUT); attachInterrupt(digitalPinToInterrupt(2), do_, CHANGE); delay(500); Serial.println(dai); }\nvoid loop() {}'], ['P', 'arduino-uno', {}, 'void setup() { pinMode(7, OUTPUT); delay(203); digitalWrite(7, HIGH); delay(7); digitalWrite(7, LOW); }\nvoid loop() {}']], 'P.D7 U.D2', 'P.GND1 U.GND1'), tinh);
    await troi(m, 600); expect(Math.abs(Number(chu(m)[0]) - 7000)).toBeLessThan(50);
  });
  it('không gọi attachInterrupt thì hàm không tự chạy', async () => {
    const m = may(DEM, 'pinMode(2, INPUT_PULLUP);', 'delay(100); Serial.println(n);'); await troi(m, 100); await nhan(m); await troi(m, 200); expect(chu(m).at(-1)).toBe('0');
  });
  it('dùng sai thì nói rõ', async () => {
    const chay1 = async (dau: string, setup: string, bo = 'arduino-uno') => { const m = may(dau, setup, '', bo); await troi(m, 60); await nhan(m); return m.bao.map((b) => `${b.tieuDe} ${b.chiTiet}`).join(); };
    expect(await chay1(DEM, 'attachInterrupt(digitalPinToInterrupt(8), dem, FALLING);')).toContain('chỉ có chân 2 và 3');
    expect(await chay1(DEM, 'attachInterrupt(2, dem, FALLING);')).toContain('digitalPinToInterrupt(2)');
    expect(await chay1('void x() { delay(10); }', 'pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), x, FALLING);')).toContain('bên trong phần ngắt');
    expect(await chay1('void x() { while (true) {} }', 'pinMode(2, INPUT_PULLUP); attachInterrupt(digitalPinToInterrupt(2), x, FALLING);')).toContain('Hàm ngắt chạy mãi');
    expect(loi(`${DEM}\nvoid setup() { attachInterrupt(0, dem(), FALLING); }\nvoid loop() {}`)).not.toBe('');
    expect(bienDich('void x() { Serial.println("a"); }\nvoid setup() { Serial.begin(9600); attachInterrupt(0, x, FALLING); }\nvoid loop() {}', 'arduino-uno').nhac.map((n) => n.chu).join()).toContain('đang dùng Serial');
  });
  it('bài mẫu: nhấn là đèn xanh đổi ngay trong lúc đèn đỏ đang chờ; mã sinh ra đúng', async () => {
    const b = mau('Nút nhấn bằng ngắt'), m = new MayChay(b, tinh), xanh = () => m.kq.lk.led2.i > 0.003; await troi(m, 500); expect(xanh()).toBe(false); expect(m.kq.lk.led1.i).toBeGreaterThan(0.003);
    m.giuNut('nn1', true); await troi(m, 60); expect(xanh()).toBe(true); m.giuNut('nn1', false); await troi(m, 300); expect(xanh()).toBe(true); m.giuNut('nn1', true); await troi(m, 60); expect(xanh()).toBe(false); expect(m.bao).toEqual([]);
    const ma = maArduino(b.linhKien[0].chuongTrinh, 'arduino-uno'); expect(ma).toContain('attachInterrupt(digitalPinToInterrupt(2), ngat1, FALLING);'); expect(ma).toContain('volatile float'); expect(bienDich(ma, 'arduino-uno').loi).toEqual([]);
  });
});
