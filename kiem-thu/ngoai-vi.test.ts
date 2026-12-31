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
