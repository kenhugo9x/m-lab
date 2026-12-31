import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { BanThietKe } from '../src/kieu';
import { BAI_MAU } from '../src/khoi-lenh/bai-mau';
import { bienDich, chayMa } from '../src/khoi-lenh/cpp/chay-ma';
import { tuByte } from '../src/khoi-lenh/cpp/gia-tri';
import { maArduino } from '../src/khoi-lenh/ma-arduino';
import { mauMa } from '../src/khoi-lenh/mau-ma';
import { DANH_MUC, thongSoMacDinh } from '../src/linh-kien/danh-muc';
import { MayChay } from '../src/tinh-toan/chay';
import { moNgspice } from '../src/tinh-toan/dong-co-tinh';
import type { BoTinh } from '../src/tinh-toan/mach';

let tinh: BoTinh;
beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(await readFile('src/tinh-toan/ngspice/ngspice.wasm'), { headers: { 'content-type': 'application/wasm' } }));
  tinh = await moNgspice('http://m-lab/ngspice.wasm');
}, 30_000);

/** Chạy riêng phần mã, không có mạch: trả về mọi thứ in ra trong setup() */
function in_(than: string, bo = 'arduino-uno', ngoai = '') {
  const d = bienDich(`${ngoai}\nvoid setup() { Serial.begin(9600);\n${than}\n}\nvoid loop() {}`, bo);
  if (!d.ct) throw new Error(`${d.loi[0].dong}: ${d.loi[0].chu}`);
  let ra = '', gio = 0, dem = 0, tra = 0;
  for (const m = chayMa(d.ct, bo); dem < 20_000; dem++) { const l = m.next(tra).value as any; if ('in' in l) ra += l.in; if (l.cho) gio += l.cho; tra = l.hoi === 'gio' ? gio : l.hoi === 'doc' || l.hoi === 'xem' ? -1 : 0; }
  return tuByte(ra).replace(/\r/g, '').trimEnd();
}
const mot = (bieu: string, bo?: string, ngoai?: string) => in_(`Serial.println(${bieu});`, bo, ngoai);
const loi = (ma: string, bo = 'arduino-uno') => bienDich(ma, bo).loi.map((l) => `${l.dong}: ${l.chu}`);
const V = '\nvoid setup() {}\nvoid loop() {}';

describe('Tính toán đúng như bo mạch', () => {
  it('số nguyên tràn theo cỡ của từng bo', () => {
    expect(in_('int x = 32767; x++; Serial.println(x);')).toBe('-32768');
    expect(in_('int x = 32767; x++; Serial.println(x);', 'esp32')).toBe('32768');
    expect(in_('byte b = 250; b += 10; Serial.println(b);')).toBe('4');
    expect(in_('unsigned int u = 0; u--; Serial.println(u);')).toBe('65535');
    expect(mot('200 * 200')).toBe('-25536'); expect(mot('200L * 200')).toBe('40000'); expect(mot('200 * 200', 'esp32')).toBe('40000');
    expect(mot('2147483647L * 3')).toBe('2147483645'); expect(mot('4000000000UL + 500000000UL')).toBe('205032704');
  });
  it('chia, lấy dư, ưu tiên phép tính, bit', () => {
    expect(mot('7 / 2')).toBe('3'); expect(mot('-7 / 2')).toBe('-3'); expect(mot('-7 % 3')).toBe('-1'); expect(mot('7 / 2.0')).toBe('3.50'); expect(mot('2 + 3 * 4 - 1')).toBe('13');
    expect(mot('0x0F & 0b1010 | 1 << 4')).toBe('26'); expect(mot('~5')).toBe('-6'); expect(mot('(5 > 3) && !(2 >= 3) ? 10 : 20')).toBe('10'); expect(mot('0.1 + 0.2, 3')).toBe('0.300');
    expect(mot('(int)3.99')).toBe('3'); expect(mot('int(-3.99)')).toBe('-3'); expect(mot("'A' + 1")).toBe('66'); expect(mot("(char)('A' + 1)")).toBe('B'); expect(mot('255, HEX')).toBe('FF'); expect(mot('5, BIN')).toBe('101');
    expect(mot('sizeof(int)')).toBe('2'); expect(mot('sizeof(int)', 'esp32')).toBe('4'); expect(mot('NAN')).toBe('nan'); expect(mot('-1 >> 1')).toBe('-1');
  });
  it('hàm toán có sẵn', () => {
    expect(mot('map(512, 0, 1023, 0, 255)')).toBe('127'); expect(mot('constrain(300, 0, 255)')).toBe('255'); expect(mot('max(3, 7) + min(3, 7) + abs(-4)')).toBe('14');
    expect(mot('sqrt(2), 4')).toBe('1.4142'); expect(mot('pow(2, 10)')).toBe('1024.00'); expect(mot('round(2.5)')).toBe('3'); expect(mot('sin(PI / 2)')).toBe('1.00'); expect(mot('isnan(NAN)')).toBe('1');
    expect(in_('bool dung = true; for (int i = 0; i < 200; i++) { long r = random(5, 10); if (r < 5 || r > 9) dung = false; } Serial.println(dung);')).toBe('1');
  });
  it('vòng lặp, switch, break, continue', () => {
    expect(in_('int s = 0; for (int i = 0; i < 10; i++) { if (i == 3) continue; if (i == 6) break; s += i; } Serial.println(s);')).toBe('12');
    expect(in_('int i = 0; while (i < 5) i++; do { i += 10; } while (i < 30); Serial.println(i);')).toBe('35');
    expect(in_('for (int i = 0; i < 4; i++) switch (i) { case 0: Serial.print("a"); case 1: Serial.print("b"); break; case 2: { Serial.print("c"); break; } default: Serial.print("d"); }')).toBe('abbcd');
    expect(in_('for (int i = 0, j = 5; i < j; i++, j--) Serial.print(i);')).toBe('012');
  });
  it('hàm tự viết, tham chiếu, đệ quy, mảng, struct, static', () => {
    expect(in_('int a = 1, b = 2; doi(a, b); Serial.print(a); Serial.println(gt(5));', undefined, 'void doi(int &x, int &y) { int t = x; x = y; y = t; }\nlong gt(int n) { return n <= 1 ? 1 : n * gt(n - 1); }')).toBe('2120');
    expect(in_('int a[] = {5, 2, 9}; sap(a, 3); for (int x : a) { Serial.print(x); Serial.print(" "); }', undefined, 'void sap(int m[], int n) { for (int i = 0; i < n; i++) for (int j = i + 1; j < n; j++) if (m[j] < m[i]) { int t = m[i]; m[i] = m[j]; m[j] = t; } }')).toBe('2 5 9');
    expect(in_('int m[2][3] = {{1,2,3},{4,5,6}}; Serial.println(m[1][2] + sizeof(m) / sizeof(m[0]));')).toBe('8');
    expect(in_('Den d = {13, true}; Den e = d; e.chan = 5; ds[1].chan = 7; Serial.print(d.chan); Serial.print(e.chan); Serial.print(ds[1].chan); Serial.print(d.ten);', undefined, 'struct Den { int chan; bool bat; String ten = "x"; };\nDen ds[2];')).toBe('1357x');
    expect(in_('Serial.println(cong(2)); Serial.println(cong(2, 3));', undefined, 'int cong(int a, int b = 10);\nint cong(int a, int b) { return a + b; }')).toBe('12\n5');
    expect(in_('dem(); dem(); Serial.println(dem());', undefined, 'int dem() { static int n = 0; n++; return n; }')).toBe('3');
    expect(in_('Trang t = CHAY; Serial.println(t == CHAY ? "chay" : "nghi"); Serial.println(XONG);', undefined, 'enum Trang { NGHI, CHAY, XONG = 9 };')).toBe('chay\n9');
  });
  it('String và mảng char', () => {
    expect(in_('String s = "Nhiet do: "; s += 25.5; s += " C"; Serial.println(s); Serial.println(s.length()); Serial.println(s.substring(0, 5)); Serial.println(s.indexOf("do"));')).toBe('Nhiet do: 25.50 C\n17\nNhiet\n6');
    expect(in_('String s = "  BAT,12 "; s.trim(); s.toLowerCase(); int p = s.indexOf(\',\'); Serial.println(s.substring(p + 1).toInt() * 2); Serial.println(s.startsWith("bat")); Serial.println(s == "bat,12"); Serial.println(s[0]);')).toBe('24\n1\n1\nb');
    expect(in_('char d[40]; sprintf(d, "%02d:%02d %s %5d|%-4d|%x", 7, 5, "gio", 42, 3, 255); Serial.println(d); Serial.println(strlen(d));')).toBe('07:05 gio    42|3   |ff\n23');
    expect(in_('Serial.printf("%.1f %u%%\\n", 3.14159, 50);', 'esp32')).toBe('3.1 50%'); expect(in_('char d[9]; sprintf(d, "%f", 1.5); Serial.println(d);')).toBe('?');
    expect(in_('Serial.println(F("Xin chào Việt Nam")); Serial.println(String("đ").length());')).toBe('Xin chào Việt Nam\n2'); expect(mot('String(3.14159, 3) + "x" + 5 + \'c\'')).toBe('3.142x5c');
    expect(in_('const char* t[] = {"mot", "hai"}; Serial.println(t[1]); char s[] = "abc"; s[1] = \'X\'; Serial.println(s);')).toBe('hai\naXc');
  });
  it('#define, #if, chuỗi dài, millis', () => {
    expect(in_('Serial.println(TONG * 2);\n#ifdef ESP32\nSerial.println("esp");\n#else\nSerial.println("uno");\n#endif', undefined, '#define A 3 // ghi chú\n#define TONG (A + 1)')).toBe('8\nuno');
    expect(in_('Serial.println(R"(a "b"\nc)");')).toBe('a "b"\nc'); expect(in_('unsigned long t = millis(); delay(250); Serial.println(millis() - t);')).toBe('250');
    expect(in_('auto f = [](int x) { Serial.print(x * 2); }; f(21);')).toBe('42');
  });
  it('lỗi lúc chạy có số dòng', () => {
    expect(() => in_('int a[3]; int i = 3;\na[i] = 1;')).toThrow('Số thứ tự 3 nằm ngoài mảng'); expect(() => in_('int x = 0; Serial.println(5 / x);')).toThrow('chia một số nguyên cho 0');
    expect(() => in_('de();', undefined, 'void de() { de(); }')).toThrow('quá sâu'); expect(() => in_('int a[2000];')).toThrow('2048 byte');
  });
});

describe('Báo lỗi dễ hiểu, đúng dòng', () => {
  it.each([
    ['int a = 5\nint b;' + V, /^1: Thiếu dấu ; ở cuối câu lệnh/],
    ['void setup() {\n  digitalwrite(13, HIGH);\n}\nvoid loop() {}', /^2: Không có hàm nào tên “digitalwrite”. Có phải bạn muốn viết “digitalWrite”\?/],
    ['void setup() {\n  den = 5;\n}\nvoid loop() {}', /^2: Chưa khai báo “den”/],
    ['void setup() {\n  if (true) {\n}\nvoid loop() {}', /^4: Hàm loop\(\) đang nằm bên trong một hàm khác/],
    ['void setup() {}', /^1: Thiếu hàm void loop/],
    ['void setup() { pinMode(D2, OUTPUT); }\nvoid loop() {}', /^1: Mã C\+\+ gọi chân bằng số. Hãy viết 2 thay cho D2/],
    ['#include <Stepper.h>' + V, /^1: M-Lab chưa mô phỏng thư viện Stepper.h/], ['#include <ESP32Servo.h>' + V, /chỉ dùng được với ESP32/], ['Servo s;' + V, /#include <Servo.h>/],
    ['const int A = 1;\nvoid setup() {\n  A = 2;\n}\nvoid loop() {}', /^3: “A” là hằng số/],
    ['void setup() { delay(); }\nvoid loop() {}', /^1: delay\(\) cần 1 giá trị trong ngoặc, bạn đang đưa 0/],
    ['void setup() { tone(8, 440); }\nvoid loop() {}', /^1: M-Lab chưa mô phỏng tone/],
    ['void setup() { Serial.printl("a"); }\nvoid loop() {}', /^1: M-Lab chưa có lệnh Serial.printl\(\)\. Có phải bạn muốn viết “print/],
    ['void setup() { int x = "a"; }\nvoid loop() {}', /Không gán được chuỗi chữ cho kiểu số/],
    ['void setup() { String s = 5; }\nvoid loop() {}', /String\(…\)/],
    ['void setup() { Serial.println("a); }\nvoid loop() {}', /^1: Chuỗi chữ thiếu dấu "/],
    ['int đèn = 1;' + V, /^1: Ký tự “đ”/],
    ['void setup() { int *p; }\nvoid loop() {}', /con trỏ/],
    ['digitalWrite(13, HIGH);' + V, /^1: Câu lệnh “digitalWrite…” đang nằm ngoài mọi hàm/],
    ['void setup() { Serial.println("a" + "b"); }\nvoid loop() {}', /Không cộng/],
    ['void setup() { break; }\nvoid loop() {}', /break chỉ dùng/],
    ['int x; int x;' + V, /đã được khai báo rồi/],
    ['DHT d(2, DHT22);' + V, /#include <DHT.h>/],
    ['void setup() { x = 1; }\nint x;\nvoid loop() {}', /^1: Chưa khai báo “x”/],
  ])('%s', (ma, r) => expect(loi(ma).join('\n')).toMatch(r));
  it('gom nhiều lỗi một lượt và nhắc các lỗi hay gặp', () => {
    expect(loi('void setup() {\n a = 1;\n b = 2;\n}\nvoid loop() {}')).toHaveLength(2);
    const n = bienDich('int a;\nvoid setup() {\n digitalWrite(13, HIGH);\n Serial.println(1);\n if (a = 1) a = 2;\n}\nvoid loop() {}', 'arduino-uno'); expect(n.loi).toEqual([]);
    expect(n.nhac.map((x) => x.dong)).toEqual([3, 4, 5]);
  });
  it('dữ liệu lạ không làm treo', () => { for (const m of ['', '{', '}', '"', '/*', 'int', '((((', 'void setup() { for(;;', '#if', 'R"(', "'", 'a.b.c', 'struct A {', 'x::y', '@']) expect(loi(m).length).toBeGreaterThan(0); });
});

type LK = [id: string, loai: string, thongSo?: object, ma?: string];
const ban = (lk: LK[], ...day: string[]): BanThietKe => ({
  phienBan: 3, linhKien: lk.map(([id, loai, t, ma]) => ({ id, loai, ten: id, x: 0, y: 0, xoay: 0, ...(ma !== undefined && { chuongTrinh: { ma, dung: 'ma' as const } }), thongSo: { ...thongSoMacDinh(DANH_MUC.find((l) => l.loai === loai)!), ...t } })),
  day: day.map((d, i) => { const [a, b] = d.split(' '); return { id: `d${i}`, tu: a.split('.') as [string, string], den: b.split('.') as [string, string], mau: '#000000' }; }),
});
const troi = async (m: MayChay, ms: number) => { for (let t = 0; t < ms; t += 20) await m.buoc(20); };
const den = (ma: string, chan = 'D13') => ban([['U', 'arduino-uno', {}, ma], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']], `U.${chan} R.1`, 'R.2 D.duong', 'D.am U.GND1');
const chu = (m: MayChay) => m.manHinh.map((d) => d.chu);

describe('Mã C++ điều khiển mạch', () => {
  it('nháy LED bằng delay và bằng millis', async () => {
    for (const ma of ['void setup() { pinMode(LED_BUILTIN, OUTPUT); }\nvoid loop() { digitalWrite(13, HIGH); delay(500); digitalWrite(13, LOW); delay(500); }',
      'unsigned long cu = 0; bool bat = true;\nvoid setup() { pinMode(13, OUTPUT); digitalWrite(13, bat); }\nvoid loop() { if (millis() - cu >= 500) { cu = millis(); bat = !bat; digitalWrite(13, bat ? HIGH : LOW); } }']) {
      const m = new MayChay(den(ma), tinh); await troi(m, 300); expect(m.kq.lk.D.i).toBeGreaterThan(0.01); await troi(m, 500); expect(m.kq.lk.D.i).toBeLessThan(1e-4); await troi(m, 500); expect(m.kq.lk.D.i).toBeGreaterThan(0.01);
    }
  });
  it('quên pinMode thì LED không sáng đủ, như Arduino thật', async () => { const m = new MayChay(den('void setup() {}\nvoid loop() { digitalWrite(13, HIGH); }'), tinh); await troi(m, 200); expect(m.kq.lk.D.i).toBeLessThan(2e-4); });
  it('nút nhấn với INPUT_PULLUP, đèn sáng theo cảm biến', async () => {
    const m = new MayChay(ban([['U', 'arduino-uno', {}, 'void setup() { pinMode(2, INPUT_PULLUP); pinMode(9, OUTPUT); Serial.begin(9600); }\nvoid loop() { if (digitalRead(2) == LOW) Serial.println("nhan"); analogWrite(9, map(analogRead(A0), 0, 1023, 0, 255)); delay(50); }'], ['N', 'nut-nhan'], ['P', 'cam-bien-sang', { anhSang: 50 }], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']],
      'U.D2 N.1t', 'N.2t U.GND1', 'U.5V P.vcc', 'P.ao U.A0', 'P.gnd U.GND2', 'U.D9 R.1', 'R.2 D.duong', 'D.am U.GND3'), tinh);
    await troi(m, 300); expect(chu(m)).toEqual([]); m.giuNut('N', true); await troi(m, 100); expect(chu(m)[0]).toBe('nhan'); expect(m.kq.lk.D.i).toBeGreaterThan(1e-3);
  });
  const SR04 = '#define TRIG 9\n#define ECHO 10\nvoid setup() { Serial.begin(9600); pinMode(TRIG, OUTPUT); pinMode(ECHO, INPUT); }\nvoid loop() { digitalWrite(TRIG, LOW); delayMicroseconds(2); digitalWrite(TRIG, HIGH); delayMicroseconds(10); digitalWrite(TRIG, LOW); long t = pulseIn(ECHO, HIGH); Serial.print("cm: "); Serial.println(t * 0.034 / 2); delay(100); }';
  it('HC-SR04 bằng pulseIn, và báo khi thiếu xung hay nối sai', async () => {
    const b = ban([['U', 'arduino-uno', {}, SR04], ['S', 'cam-bien-khoang-cach', { khoangCach: 100 }]], 'U.5V S.vcc', 'U.GND1 S.gnd', 'U.D9 S.trig', 'S.echo U.D10');
    const m = new MayChay(b, tinh); await troi(m, 300); expect(chu(m)[0]).toBe('cm: 98.60');
    b.linhKien[0].chuongTrinh!.ma = SR04.replace('delayMicroseconds(10)', 'delayMicroseconds(2)'); const k = new MayChay(b, tinh); await troi(k, 1200); expect(chu(k)[0]).toBe('cm: 0.00');
    b.linhKien[0].chuongTrinh!.ma = SR04; b.day.pop(); const s = new MayChay(b, tinh); await troi(s, 1200); expect(s.bao.map((x) => x.tieuDe)).toContain('U không nhận được xung');
  });
  it('DHT22, ESP32, dòng in chưa xuống dòng', async () => {
    const m = new MayChay(ban([['U', 'esp32', {}, '#include <DHT.h>\nDHT dht(4, DHT22);\nvoid setup() { Serial.begin(115200); dht.begin(); }\nvoid loop() { float t = dht.readTemperature(); if (isnan(t)) Serial.println("loi"); else { Serial.print("Nhiệt độ "); Serial.print(t, 1); } delay(1000); Serial.println(); }'], ['S', 'cam-bien-nhiet', { nhietDo: 31.5 }]], 'U.3V3 S.vcc', 'U.GND1 S.gnd', 'S.sda U.D4'), tinh);
    await troi(m, 200); expect(chu(m)).toEqual(['Nhiệt độ 31.5']); await troi(m, 1000); expect(chu(m)).toEqual(['Nhiệt độ 31.5', 'Nhiệt độ 31.5']);
  });
  it('nhận chữ gửi từ máy tính', async () => {
    const m = new MayChay(den('void setup() { Serial.begin(9600); pinMode(13, OUTPUT); }\nvoid loop() { if (Serial.available()) { String s = Serial.readStringUntil(\'\\n\'); s.trim(); if (s == "bat") digitalWrite(13, HIGH); Serial.println("Nhan: " + s); } }'), tinh);
    await troi(m, 100); expect(m.kq.lk.D.i).toBeLessThan(1e-4); m.guiChu('U', 'serial', 'bat\n'); await troi(m, 100); expect(m.kq.lk.D.i).toBeGreaterThan(0.01); expect(chu(m)).toEqual(['Nhan: bat']);
  });
  it('mã lỗi thì không chạy và báo dòng; lỗi lúc chạy cũng vậy', async () => {
    const m = new MayChay(den('void setup() {\n  x = 1;\n}\nvoid loop() {}'), tinh); await troi(m, 60); expect(m.bao[0]).toMatchObject({ tieuDe: 'U: chương trình bị dừng', chiTiet: expect.stringContaining('Dòng 2: Chưa khai báo “x”') });
    const k = new MayChay(den('void setup() { pinMode(25, OUTPUT); }\nvoid loop() {}'), tinh); await troi(k, 60); expect(k.bao[0].chiTiet).toContain('Dòng 1: Arduino Uno không có chân số 25');
  });
  it('vòng lặp không nghỉ không làm đứng máy', async () => { const m = new MayChay(den('void setup() { pinMode(13, OUTPUT); }\nvoid loop() { while (true) digitalWrite(13, !digitalRead(13)); }'), tinh); const t = Date.now(); await troi(m, 200); expect(Date.now() - t).toBeLessThan(4000); });
});

describe('WiFi ảo của ESP32', () => {
  const web = Object.fromEntries(mauMa('esp32'))['Trang web bật tắt đèn (WiFi)'];
  const mach = (ma: string) => ban([['U', 'esp32', {}, ma], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']], 'U.D4 R.1', 'R.2 D.duong', 'D.am U.GND1');
  /** Vừa cho máy chạy vừa chờ điện thoại nhận trả lời */
  const xin = async <T>(m: MayChay, p: Promise<T>) => { let r: T | undefined, l: Error | undefined, xong = false; p.then((x) => { r = x; xong = true; }, (e) => { l = e; xong = true; }); for (let i = 0; i < 400 && !xong; i++) { await m.buoc(20); await Promise.resolve(); } if (l) throw l; return r!; };
  it('nối mạng ảo, mở trang, bấm liên kết thì LED sáng thật', async () => {
    const m = new MayChay(mach(web), tinh); await troi(m, 500); expect(m.song[0].ip).toBeNull(); await expect(m.mo('router', 'http://192.168.1.50/')).rejects.toThrow('Không tìm thấy');
    await troi(m, 2000); expect(m.song[0]).toMatchObject({ ip: '192.168.1.50', web: true }); expect(chu(m).at(-1)).toMatch(/^\.+192\.168\.1\.50$/);
    const t = await xin(m, m.mo('router', 'http://192.168.1.50/')); expect(t.than).toContain('Đèn đang tắt'); expect(m.kq.lk.D.i).toBeLessThan(1e-4);
    const b = await xin(m, m.mo('router', 'http://192.168.1.50/bat')); expect(b.url).toBe('http://192.168.1.50/'); expect(b.than).toContain('Đèn đang sáng'); await troi(m, 100); expect(m.kq.lk.D.i).toBeGreaterThan(1e-3);
    expect((await xin(m, m.mo('router', 'http://192.168.1.50/la'))).ma).toBe(404);
  });
  it('sai tên, sai mật khẩu thì không vào được mạng', async () => {
    for (const [ten, mk, so] of [['Nha', '12345678', 1], ['M-Lab', 'saisaisai', 4]] as const) { const m = new MayChay(mach(`#include <WiFi.h>\nvoid setup() { Serial.begin(9600); WiFi.begin("${ten}", "${mk}"); delay(5000); Serial.println(WiFi.status()); }\nvoid loop() {}`), tinh); await troi(m, 5200); expect(chu(m)).toEqual([String(so)]); expect(m.song[0].ip).toBeNull(); }
  });
  it('phát WiFi riêng, đọc tham số GET và POST, báo hết giờ khi quên trả lời', async () => {
    const m = new MayChay(mach('#include <WiFi.h>\n#include <WebServer.h>\nWebServer server(80);\nvoid setup() { WiFi.softAP("Xe", "matkhau1"); server.on("/dat", HTTP_POST, []() { server.send(200, "text/plain", server.arg("ten") + "|" + server.args()); }); server.on("/dat", HTTP_GET, []() { server.send(200, "text/plain", "get " + server.arg("ten")); }); server.on("/quen", []() {}); server.begin(); }\nvoid loop() { server.handleClient(); }'), tinh);
    await troi(m, 100); expect(m.song[0]).toMatchObject({ ip: null, ap: { ten: 'Xe' } }); const g = 'http://192.168.4.1/dat?ten=' + encodeURIComponent('đỏ');
    await expect(m.mo('router', g)).rejects.toThrow('Không tìm thấy'); expect((await xin(m, m.mo('U', g))).than).toBe('get đỏ'); expect((await xin(m, m.mo('U', 'http://192.168.4.1/dat', 'POST', 'ten=xanh&a=1'))).than).toBe('xanh|2');
    await expect(xin(m, m.mo('U', 'http://192.168.4.1/quen'))).rejects.toThrow('server.send');
  });
  it('delay quá dài thì điện thoại chờ hết giờ; dừng mô phỏng thì báo tắt', async () => {
    const m = new MayChay(mach(web.replace('server.handleClient();', 'server.handleClient(); delay(20000);')), tinh); await troi(m, 2600); await expect(xin(m, m.mo('router', 'http://192.168.1.50/'))).rejects.toThrow('handleClient');
    const p = m.mo('router', 'http://192.168.1.50/'); m.tat(); await expect(p).rejects.toThrow('đã tắt');
  });
  it('khối lệnh WiFi: bấm nút web thì đèn sáng, số đo hiện lên trang', async () => {
    const b = BAI_MAU.find((x) => x.ten.includes('WiFi'))!.tao(), m = new MayChay(b, tinh); await troi(m, 2500); expect(m.bao).toEqual([]); expect(chu(m)[0]).toBe('Đã nối WiFi, địa chỉ http://192.168.1.50');
    expect((await xin(m, m.mo('router', 'http://192.168.1.50/'))).than).toContain('Bật đèn</button>'); expect((await xin(m, m.mo('router', 'http://192.168.1.50/so'))).than).toBe('28.00\n');
    await xin(m, m.mo('router', 'http://192.168.1.50/bam?n=0')); await troi(m, 100); expect(m.kq.lk.led1.i).toBeGreaterThan(1e-3); await xin(m, m.mo('router', 'http://192.168.1.50/bam?n=1')); await troi(m, 100); expect(m.kq.lk.led1.i).toBeLessThan(1e-4);
  });
  it('dùng sai thì báo dễ hiểu', () => {
    expect(loi('void setup() { WiFi.begin("a", "b"); }\nvoid loop() {}', 'esp32')[0]).toContain('#include <WiFi.h>'); expect(loi('#include <WiFi.h>' + V)[0]).toContain('chỉ dùng được với ESP32');
    for (const [, ma] of [...mauMa('esp32')]) expect(bienDich(ma, 'esp32')).toMatchObject({ loi: [], nhac: [] }); for (const [, ma] of mauMa('arduino-uno')) expect(bienDich(ma, 'arduino-uno')).toMatchObject({ loi: [], nhac: [] });
  });
});

describe('Bluetooth ảo của ESP32', () => {
  it('mã C++: chưa kết nối thì chữ không tới; kết nối rồi thì hai chiều', async () => {
    const ma = Object.fromEntries(mauMa('esp32'))['Nhận lệnh qua Bluetooth'], m = new MayChay(ban([['U', 'esp32', {}, ma], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']], 'U.D4 R.1', 'R.2 D.duong', 'D.am U.GND1'), tinh);
    await troi(m, 100); expect(m.song[0].bt).toMatchObject({ ten: 'ESP32 cua toi', noi: false }); m.guiChu('U', 'bt', 'bat\n'); await troi(m, 200); expect(m.kq.lk.D.i).toBeLessThan(1e-4);
    m.noiBt('U', true); m.guiChu('U', 'bt', 'bat\n'); await troi(m, 200); expect(m.kq.lk.D.i).toBeGreaterThan(1e-3); expect(m.song[0].bt!.tin).toEqual([{ tu: 'dien-thoai', chu: 'bat' }, { tu: 'bo', chu: 'Đã nhận: bat' }]); expect(chu(m)).toEqual([]);
    m.noiBt('U', false); m.guiChu('U', 'bt', 'tat\n'); await troi(m, 200); expect(m.kq.lk.D.i).toBeGreaterThan(1e-3);
  });
  it('khối lệnh Bluetooth', async () => {
    const m = new MayChay(BAI_MAU.find((x) => x.ten.includes('Bluetooth'))!.tao(), tinh); await troi(m, 100); m.noiBt('u1', true); m.guiChu('u1', 'bt', 'TAT\n'); await troi(m, 100); m.guiChu('u1', 'bt', 'Bat\n'); await troi(m, 100);
    expect(m.song[0].bt!.tin.map((t) => t.chu)).toEqual(['TAT', 'Đã tắt đèn', 'Bat', 'Đã bật đèn']); expect(m.kq.lk.led1.i).toBeGreaterThan(1e-3); expect(m.bao).toEqual([]);
  });
  it('BLE và Arduino Uno thì báo rõ', () => { expect(loi('#include <BLEDevice.h>' + V, 'esp32')[0]).toContain('chưa mô phỏng thư viện BLEDevice.h'); expect(loi('#include <BluetoothSerial.h>' + V)[0]).toContain('chỉ dùng được với ESP32'); });
});

describe('Dòng tiêu thụ theo việc đang làm', () => {
  const uno = (ma: string, ...them: LK[]) => [['U', 'arduino-uno', {}, ma], ...them] as LK[];
  it('DHT22 và HC-SR04: lúc nghỉ và lúc đo khác nhau, đo xong thì trở về', async () => {
    const m = new MayChay(ban(uno('#include <DHT.h>\nDHT d(4, DHT22);\nvoid setup() { d.begin(); pinMode(9, OUTPUT); pinMode(10, INPUT); }\nvoid loop() { delay(1000); d.readTemperature(); digitalWrite(9, HIGH); delayMicroseconds(10); digitalWrite(9, LOW); pulseIn(10, HIGH); }', ['N', 'cam-bien-nhiet'], ['S', 'cam-bien-khoang-cach']), 'U.5V N.vcc', 'N.gnd U.GND1', 'N.sda U.D4', 'U.5V S.vcc', 'S.gnd U.GND2', 'S.trig U.D9', 'S.echo U.D10'), tinh);
    await troi(m, 500); expect(m.kq.lk.N.i).toBeCloseTo(5e-5, 6); expect(m.kq.lk.S.i).toBeCloseTo(0.002, 4); const nghi = m.kq.lk.U.i; expect(nghi).toBeCloseTo(0.045 + 0.00205, 3);
    await troi(m, 600); expect(m.kq.lk.N.i).toBeCloseTo(0.0015, 4); expect(m.kq.lk.S.i).toBeCloseTo(0.015, 3); expect(m.kq.lk.U.i - nghi).toBeCloseTo(0.01445, 3); await troi(m, 300); expect(m.kq.lk.S.i).toBeCloseTo(0.002, 4);
  });
  it('Arduino: đèn L ở chân 13 và tải ngoài được cộng vào dòng của bo', async () => {
    const m = new MayChay(den('void setup() { pinMode(13, OUTPUT); digitalWrite(13, HIGH); }\nvoid loop() {}'), tinh); await troi(m, 200); expect(m.kq.lk.U.i).toBeCloseTo(0.048 + m.kq.lk.D.i, 3);
    const v = ban([['P', 'pin-9v'], ['U', 'arduino-uno', { cap: 'vin' }, 'void setup() {}\nvoid loop() {}']], 'P.duong U.VIN', 'P.am U.GND1'); const k = new MayChay(v, tinh); await troi(k, 200); expect(Math.abs(k.kq.lk.P.i)).toBeCloseTo(k.kq.lk.U.i, 4); expect(Math.abs(k.kq.lk.P.i)).toBeCloseTo(0.045, 3);
  });
  it('ESP32: tắt sóng, đang nối, nối xong, trả trang web, phát mạng riêng, Bluetooth', async () => {
    const i = (m: MayChay) => Math.round(m.kq.lk.U.i * 1000), esp = (ma: string) => new MayChay(ban([['U', 'esp32', {}, ma]]), tinh);
    const m = esp('#include <WiFi.h>\n#include <WebServer.h>\nWebServer s(80);\nvoid setup() { delay(500); WiFi.begin("M-Lab", "12345678"); while (!WiFi.isConnected()) delay(50); s.on("/", []() { s.send(200, "text/plain", "a"); }); s.begin(); }\nvoid loop() { s.handleClient(); }');
    await troi(m, 300); expect(i(m)).toBe(60); await troi(m, 700); expect(i(m)).toBe(110); await troi(m, 1500); expect(i(m)).toBe(60); const p = m.mo('router', 'http://192.168.1.50/'); await troi(m, 100); await p; expect(i(m)).toBe(200); await troi(m, 400); expect(i(m)).toBe(60);
    const b = esp('#include <BluetoothSerial.h>\nBluetoothSerial B;\nvoid setup() { B.begin("a"); }\nvoid loop() { B.println("x"); delay(1000); }'); await troi(b, 200); expect(i(b)).toBe(110); b.noiBt('U', true); await troi(b, 860); expect(i(b)).toBe(140);
  });
});

describe('Mã do khối lệnh xuất ra chạy được bằng C++', () => {
  it.each(BAI_MAU.map((b) => ({ ten: b.ten, ban: b.tao() })).flatMap((b) => b.ban.linhKien.filter((l) => l.chuongTrinh).map((l) => [b.ten, b, l.id] as const)))('%s', async (_, b, id) => {
    const l = b.ban.linhKien.find((x) => x.id === id)!, ma = maArduino(l.chuongTrinh, l.loai);
    expect(bienDich(ma, l.loai)).toMatchObject({ loi: [], nhac: [] });
    const c: BanThietKe = { ...b.ban, linhKien: b.ban.linhKien.map((x) => (x.id === id ? { ...x, chuongTrinh: { ma, dung: 'ma' as const } } : x)) };
    const m1 = new MayChay(b.ban, tinh), m2 = new MayChay(c, tinh); await troi(m1, 700); await troi(m2, 700);
    expect(m2.bao.filter((x) => x.tieuDe.includes('dừng') || x.tieuDe.includes('không'))).toEqual(m1.bao.filter((x) => x.tieuDe.includes('dừng') || x.tieuDe.includes('không')));
    for (const x of b.ban.linhKien) if (m1.kq.lk[x.id]) expect(Math.abs(m2.kq.lk[x.id].i - m1.kq.lk[x.id].i), x.ten).toBeLessThan(Math.max(2e-4, Math.abs(m1.kq.lk[x.id].i) * 0.05));
  });
});
