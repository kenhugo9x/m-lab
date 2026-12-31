import type { GoiLcd, KieuNgat, Lenh as LenhMay } from '../thong-dich';
import { chanTuSo } from '../chan';
import { WL } from '../../tinh-toan/song';
import { PhepTinh, dinhDang, laChu, laSo, o, sangByte, tenKieu, tuByte, type O } from './gia-tri';
import { LoiMa } from './tach-tu';

/** Những gì một hàm có sẵn cần biết về chương trình đang chạy */
export interface Canh { t: PhepTinh; wifi: boolean; bt: { mo: boolean; cho: number }; bo: string; dong: number; chan: Map<string, 'ra' | 'vao' | 'keo' | 'keo-xuong'>; muc: Map<string, number>; pwm: Map<string, { bit: number; hz: number }>; /** Chân đang do thư viện Servo điều khiển */ servo: Set<string>; /** Hai chân I2C đang dùng */ i2c: { sda: string; scl: string } | null; /** Chân đang phát tiếng, và lúc hết (ms) */ tone: { chan: string; het: number } | null; serial: { mo: boolean; cho: number }; diaI2c?: number; /** Đang chạy trong hàm ngắt */ trongNgat?: boolean; goi(ham: O, ts: O[]): Gen<O> }
export type Gen<T> = Generator<LenhMay, T, any>;
export interface HamCoSan { n: [number, number]; chay(c: Canh, ts: O[]): Gen<O> | O; bo?: 'esp32' | 'arduino-uno'; mau: string }

const RONG: O = { k: { k: 'void' }, v: null };
const so = (c: Canh, x: O | undefined): number => { if (!x || !laSo(x.k)) throw new LoiMa(c.dong, `Ở đây cần một con số, không phải ${x ? tenKieu(x.k) : 'ô trống'}.`); return x.v; };
const chuTu = (c: Canh, x: O): string => { if (!laChu(x.k)) throw new LoiMa(c.dong, `Ở đây cần chuỗi chữ, không phải ${tenKieu(x.k)}.`); return c.t.chu(x); };
export function layChan(c: Canh, x: O): string {
  const n = so(c, x), t = chanTuSo(c.bo, n);
  if (!t) throw new LoiMa(c.dong, `${c.bo === 'esp32' ? 'ESP32 DevKit V1' : 'Arduino Uno'} không có chân số ${n}.`);
  return t;
}
const CHI_DOC = new Set(['D34', 'D35', 'VP', 'VN']);
function* datChan(c: Canh, chan: string, kieu: 'ra' | 'vao' | 'keo' | 'keo-xuong'): Gen<void> {
  if (kieu === 'ra' && CHI_DOC.has(chan)) throw new LoiMa(c.dong, `Chân ${chan} của ESP32 chỉ đọc vào, không xuất tín hiệu ra được. Hãy đổi sang chân khác.`);
  if (c.chan.get(chan) === kieu) return;
  c.chan.set(chan, kieu); yield { cheDo: chan, kieu, muc: c.muc.get(chan) ?? 0 };
}
function* ghi(c: Canh, chan: string, muc: number, hz?: number): Gen<void> { c.muc.set(chan, muc); yield { ghi: chan, muc, ...(hz && { hz }) }; }

const HTTP = { HTTP_ANY: 0, HTTP_GET: 1, HTTP_POST: 2, HTTP_PUT: 3, HTTP_DELETE: 4 };
export const INPUT = 0, OUTPUT = 1, PULLUP = 2, PULLDOWN = 9;
export function hangSo(bo: string, thuVien = new Set<string>()): Record<string, O> {
  const esp = bo === 'esp32', INT = esp ? 'i32' : 'i16', T = esp ? 'f64' : 'f32';
  const nguyen: Record<string, number> = { HIGH: 1, LOW: 0, INPUT, OUTPUT, INPUT_PULLUP: PULLUP, ...(esp && { INPUT_PULLDOWN: PULLDOWN }), LED_BUILTIN: esp ? 2 : 13, DEC: 10, HEX: 16, OCT: 8, BIN: 2, ...(esp ? { RISING: 1, FALLING: 2, CHANGE: 3, ONLOW: 4, ONHIGH: 5 } : { CHANGE: 1, FALLING: 2, RISING: 3 }), DHT11: 11, DHT12: 12, DHT21: 21, AM2301: 21, DHT22: 22, AM2302: 22, INT_MAX: esp ? 2147483647 : 32767, RAND_MAX: esp ? 2147483647 : 32767 };
  (esp ? [36, , , 39, 32, 33, 34, 35] : [14, 15, 16, 17, 18, 19]).forEach((n, i) => { if (n !== undefined) nguyen[`A${i}`] = n; });
  if (esp && thuVien.has('WiFi.h')) Object.assign(nguyen, WL, { WIFI_OFF: 0, WIFI_STA: 1, WIFI_AP: 2, WIFI_AP_STA: 3 });
  // Tên nốt trong tệp pitches.h của Arduino: NOTE_A4 là nốt La 440 Hz, chữ S là thăng
  if (thuVien.has('pitches.h')) for (let n = 23; n <= 111; n++) nguyen[`NOTE_${['C', 'CS', 'D', 'DS', 'E', 'F', 'FS', 'G', 'GS', 'A', 'AS', 'B'][n % 12]}${Math.floor(n / 12) - 1}`] = Math.round(440 * 2 ** ((n - 69) / 12));
  if (esp && thuVien.has('WebServer.h')) Object.assign(nguyen, HTTP);
  const thuc: Record<string, number> = { PI: Math.PI, M_PI: Math.PI, HALF_PI: Math.PI / 2, TWO_PI: Math.PI * 2, DEG_TO_RAD: Math.PI / 180, RAD_TO_DEG: 180 / Math.PI, EULER: Math.E, NAN: NaN, INFINITY: Infinity };
  return { ...Object.fromEntries(Object.entries(nguyen).map(([k, v]) => [k, o(INT, v)])), ...Object.fromEntries(Object.entries(thuc).map(([k, v]) => [k, o(T, k === 'NAN' || !esp ? Math.fround(v) : v)])), Serial: { k: { k: 'lop', ten: 'Serial' }, v: 'Serial' }, ...(esp && thuVien.has('WiFi.h') && { WiFi: { k: { k: 'lop', ten: 'WiFi' }, v: 'WiFi' } }), ...((thuVien.has('Wire.h') || thuVien.has('LiquidCrystal_I2C.h')) && { Wire: { k: { k: 'lop', ten: 'Wire' }, v: 'Wire' } }) } as Record<string, O>;
}

const toan = (f: (x: number, y: number) => number, n: 1 | 2, mau: string): HamCoSan => ({ n: [n, n], mau, chay: (c, ts) => { const x = so(c, ts[0]), y = n === 2 ? so(c, ts[1]) : 0; return o(c.t.THUC, c.t.cat(c.t.THUC, f(x, y))); } });
const kyTu = (r: RegExp, mau: string): HamCoSan => ({ n: [1, 1], mau, chay: (c, ts) => o('bool', +r.test(String.fromCharCode(so(c, ts[0]) & 255))) });
const ghiMang = (c: Canh, dich: O, s: string) => {
  if (dich.k.k !== 'mang' || dich.k.con.k !== 'char') throw new LoiMa(c.dong, 'Chỗ chứa kết quả phải là mảng char, ví dụ char dem[20].');
  const m = dich.v as O[]; if (s.length + 1 > m.length) throw new LoiMa(c.dong, `Mảng char chỉ có ${m.length} ô, không đủ chứa ${s.length} ký tự và ô kết thúc.`);
  for (let i = 0; i <= s.length; i++) m[i].v = c.t.cat('char', i < s.length ? s.charCodeAt(i) : 0);
};
const docSo = (s: string) => Number(/^\s*[+-]?\d+/.exec(s)?.[0] ?? 0);
const docThuc = (s: string) => Number(/^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s)?.[0] ?? 0);

/** Uno đánh số ngắt riêng: 0 là chân 2, 1 là chân 3 */
function chanNgat(c: Canh, x: O): string {
  const n = so(c, x);
  if (c.bo === 'esp32') return layChan(c, x);
  if (n !== 0 && n !== 1) throw new LoiMa(c.dong, n === 2 || n === 3 ? `Hãy viết digitalPinToInterrupt(${n}) thay cho ${n}.` : 'Arduino Uno chỉ có chân 2 và 3 dùng được với ngắt.');
  return n ? 'D3' : 'D2';
}

export const HAM: Record<string, HamCoSan> = {
  pinMode: { n: [2, 2], mau: 'pinMode(chân, OUTPUT)', *chay(c, ts) {
    const chan = layChan(c, ts[0]), k = so(c, ts[1]), kieu = ({ [INPUT]: 'vao', [OUTPUT]: 'ra', [PULLUP]: 'keo', [PULLDOWN]: 'keo-xuong' } as const)[k];
    if (!kieu) throw new LoiMa(c.dong, 'Chế độ chân phải là INPUT, OUTPUT hoặc INPUT_PULLUP.');
    if (kieu.startsWith('keo') && CHI_DOC.has(chan)) throw new LoiMa(c.dong, `Chân ${chan} của ESP32 không có điện trở kéo bên trong. Hãy dùng INPUT kèm điện trở ngoài.`);
    if (kieu === 'vao') c.muc.set(chan, 0); yield* datChan(c, chan, kieu); return RONG; } },
  digitalWrite: { n: [2, 2], mau: 'digitalWrite(chân, HIGH)', *chay(c, ts) {
    const chan = layChan(c, ts[0]), v = +!!so(c, ts[1]);
    if (c.chan.get(chan) === 'ra') yield* ghi(c, chan, v);
    else { c.muc.set(chan, v); if (c.bo !== 'esp32') yield* datChan(c, chan, v ? 'keo' : 'vao'); }
    return RONG; } },
  digitalRead: { n: [1, 1], mau: 'digitalRead(chân)', *chay(c, ts) { const chan = layChan(c, ts[0]); if (!c.chan.has(chan)) yield* datChan(c, chan, 'vao'); return o(c.t.INT, yield { hoi: 'so', chan }); } },
  analogRead: { n: [1, 1], mau: 'analogRead(A0)', *chay(c, ts) {
    let n = so(c, ts[0]); if (c.bo !== 'esp32' && n >= 0 && n < 6) n += 14;
    const chan = layChan(c, o('i32', n));
    if (c.bo === 'esp32' ? ![0, 2, 4, 12, 13, 14, 15, 25, 26, 27, 32, 33, 34, 35, 36, 39].includes(n) : n < 14) throw new LoiMa(c.dong, `Chân ${chan} không đọc được mức điện áp. ${c.bo === 'esp32' ? 'Hãy dùng chân 32, 33, 34, 35, VP hoặc VN' : 'Hãy dùng A0 đến A5'}.`);
    if (c.wifi && n < 32) throw new LoiMa(c.dong, `Khi đang dùng WiFi, chân ${chan} của ESP32 không đo điện áp được. Hãy chuyển sang chân 32, 33, 34, 35, VP hoặc VN.`);
    if (!c.chan.has(chan)) yield* datChan(c, chan, 'vao'); return o(c.t.INT, yield { hoi: 'analog', chan }); } },
  analogWrite: { n: [2, 2], mau: 'analogWrite(chân, 0 đến 255)', *chay(c, ts) {
    const chan = layChan(c, ts[0]), v = Math.min(255, Math.max(0, so(c, ts[1]))); yield* datChan(c, chan, 'ra');
    if (c.bo !== 'esp32' && c.servo.size && ['D9', 'D10'].includes(chan)) throw new LoiMa(c.dong, 'Khi đang dùng thư viện Servo, chân 9 và 10 của Arduino Uno không dùng analogWrite được. Hãy chuyển sang chân 3, 5, 6 hoặc 11.');
    const co = c.bo === 'esp32' || ['D3', 'D5', 'D6', 'D9', 'D10', 'D11'].includes(chan);
    yield* ghi(c, chan, co ? Math.trunc(v) / 255 : +(v >= 128)); return RONG; } },
  ledcAttach: { n: [3, 3], bo: 'esp32', mau: 'ledcAttach(chân, tần số, số bit)', *chay(c, ts) { const chan = layChan(c, ts[0]), b = so(c, ts[2]); if (b < 1 || b > 16) throw new LoiMa(c.dong, 'Số bit của ledcAttach phải từ 1 đến 16.'); yield* datChan(c, chan, 'ra'); yield* ghi(c, chan, 0); c.pwm.set(chan, { bit: b, hz: so(c, ts[1]) }); return o('bool', 1); } },
  ledcWrite: { n: [2, 2], bo: 'esp32', mau: 'ledcWrite(chân, giá trị)', *chay(c, ts) { const chan = layChan(c, ts[0]), p = c.pwm.get(chan); if (!p) throw new LoiMa(c.dong, `Phải gọi ledcAttach cho chân ${chan} trước khi dùng ledcWrite.`); yield* ghi(c, chan, Math.min(1, Math.max(0, so(c, ts[1]) / (2 ** p.bit - 1))), p.hz); return o('bool', 1); } },
  ledcWriteTone: { n: [2, 2], bo: 'esp32', mau: 'ledcWriteTone(chân, tần số)', *chay(c, ts) { const chan = layChan(c, ts[0]), hz = so(c, ts[1]); if (!c.pwm.has(chan)) throw new LoiMa(c.dong, `Phải gọi ledcAttach cho chân ${chan} trước khi dùng ledcWriteTone.`); yield* ghi(c, chan, hz > 0 ? 0.5 : 0, hz); return o('u32', hz); } },
  tone: { n: [2, 3], mau: 'tone(chân, tần số, mili giây)', *chay(c, ts) {
    const chan = layChan(c, ts[0]), hz = c.t.cat(c.t.UINT, so(c, ts[1])), ms = ts[2] ? c.t.cat('u32', so(c, ts[2])) : 0, gio: number = yield { hoi: 'gio' }, esp = c.bo === 'esp32';
    // Mỗi lúc chỉ một chân phát tiếng: chân khác gọi tone thì bo bỏ qua. ESP32 giữ chân tới khi gọi noTone
    if (c.tone && c.tone.chan !== chan && (esp || c.tone.het > gio)) return RONG;
    yield* datChan(c, chan, 'ra'); c.muc.set(chan, 0); c.tone = { chan, het: ms ? gio + ms : Infinity };
    yield { tone: chan, hz, ms, ...(esp && { noi: true }) }; return RONG;
  } },
  noTone: { n: [1, 1], mau: 'noTone(chân)', *chay(c, ts) { const chan = layChan(c, ts[0]); if (c.tone?.chan === chan) { c.tone = null; yield { tone: chan, hz: 0, ms: 0 }; } return RONG; } },
  analogReadResolution: { n: [1, 1], bo: 'esp32', mau: 'analogReadResolution(12)', chay: (c, ts) => { if (so(c, ts[0]) !== 12) throw new LoiMa(c.dong, 'M-Lab chỉ mô phỏng độ phân giải 12 bit (0 đến 4095) của ESP32.'); return RONG; } },
  delay: { n: [1, 1], mau: 'delay(mili giây)', *chay(c, ts) { if (c.trongNgat) throw new LoiMa(c.dong, 'Không dùng delay() hoặc khối “chờ” bên trong phần ngắt được, bo thật sẽ bị treo. Trong phần ngắt chỉ nên làm việc thật nhanh, ví dụ đổi một biến hoặc bật tắt chân.'); yield { cho: c.t.cat('u32', so(c, ts[0])) }; return RONG; } },
  delayMicroseconds: { n: [1, 1], mau: 'delayMicroseconds(micro giây)', *chay(c, ts) { yield { cho: c.t.cat(c.t.UINT, so(c, ts[0])) / 1000 }; return RONG; } },
  millis: { n: [0, 0], mau: 'millis()', *chay(c) { return o('u32', c.t.cat('u32', yield { hoi: 'gio' })); } },
  micros: { n: [0, 0], mau: 'micros()', *chay(c) { return o('u32', c.t.cat('u32', (yield { hoi: 'gio' }) * 1000)); } },
  digitalPinToInterrupt: { n: [1, 1], mau: 'digitalPinToInterrupt(chân)', chay: (c, ts) => { const n = so(c, ts[0]); layChan(c, ts[0]); return o(c.t.INT, c.bo === 'esp32' ? n : n === 2 ? 0 : n === 3 ? 1 : -1); } },
  attachInterrupt: { n: [3, 3], mau: 'attachInterrupt(digitalPinToInterrupt(2), hàm, FALLING)', *chay(c, ts) {
    const chan = chanNgat(c, ts[0]), h = ts[1], k = so(c, ts[2]), esp = c.bo === 'esp32';
    if (h.k.k !== 'ham') throw new LoiMa(c.dong, 'Giá trị thứ hai của attachInterrupt phải là tên một hàm, không có dấu ngoặc ( ).');
    const kieu = (esp ? { 1: 'len', 2: 'xuong', 3: 'doi', 4: 'thap', 5: 'cao' } as Record<number, KieuNgat> : { 0: 'thap', 1: 'doi', 2: 'xuong', 3: 'len' } as Record<number, KieuNgat>)[k];
    if (!kieu) throw new LoiMa(c.dong, `Giá trị thứ ba của attachInterrupt phải là RISING, FALLING hoặc CHANGE${esp ? '. Trên ESP32, mức thấp viết là ONLOW' : ', hoặc LOW'}.`);
    yield { ngat: chan, kieu, *ham() { c.trongNgat = true; try { yield* c.goi(h, []); } finally { c.trongNgat = false; } } }; return RONG;
  } },
  detachInterrupt: { n: [1, 1], mau: 'detachInterrupt(digitalPinToInterrupt(2))', *chay(c, ts) { yield { ngat: chanNgat(c, ts[0]), kieu: null }; return RONG; } },
  noInterrupts: { n: [0, 0], mau: 'noInterrupts()', *chay() { yield { khoaNgat: true }; return RONG; } }, interrupts: { n: [0, 0], mau: 'interrupts()', *chay() { yield { khoaNgat: false }; return RONG; } },
  yield: { n: [0, 0], mau: 'yield()', chay: () => RONG },
  pulseIn: { n: [2, 3], mau: 'pulseIn(chân, HIGH, 30000)', *chay(c, ts) { const chan = layChan(c, ts[0]); if (!c.chan.has(chan)) yield* datChan(c, chan, 'vao'); return o('u32', yield { hoi: 'xung', chan, muc: +!!so(c, ts[1]), toiDa: ts[2] ? so(c, ts[2]) : 1_000_000 }); } },
  random: { n: [1, 2], mau: 'random(từ, đến)', chay: (c, ts) => { const a = ts[1] ? so(c, ts[0]) : 0, b = so(c, ts[1] ?? ts[0]); return o('i32', b <= a ? Math.trunc(a) : Math.trunc(a) + Math.floor(Math.random() * (Math.trunc(b) - Math.trunc(a)))); } },
  randomSeed: { n: [1, 1], mau: 'randomSeed(số)', chay: () => RONG },
  map: { n: [5, 5], mau: 'map(x, a1, a2, b1, b2)', chay: (c, ts) => { const [x, a, b, p, q] = ts.map((v) => c.t.cat('i32', so(c, v))); if (a === b) throw new LoiMa(c.dong, 'Trong map(), hai mốc đầu phải khác nhau.'); return o('i32', c.t.cat('i32', Math.trunc(c.t.cat('i32', (x - a) * (q - p)) / (b - a)) + p)); } },
  constrain: { n: [3, 3], mau: 'constrain(x, nhỏ nhất, lớn nhất)', chay: (c, ts) => { const [x, a, b] = ts.map((v) => so(c, v)); return x < a ? ts[1] : x > b ? ts[2] : ts[0]; } },
  min: { n: [2, 2], mau: 'min(a, b)', chay: (c, ts) => { const k = c.t.chung((so(c, ts[0]), ts[0].k.k as 'i32'), (so(c, ts[1]), ts[1].k.k as 'i32')); return o(k, Math.min(ts[0].v, ts[1].v)); } },
  max: { n: [2, 2], mau: 'max(a, b)', chay: (c, ts) => { const k = c.t.chung((so(c, ts[0]), ts[0].k.k as 'i32'), (so(c, ts[1]), ts[1].k.k as 'i32')); return o(k, Math.max(ts[0].v, ts[1].v)); } },
  abs: { n: [1, 1], mau: 'abs(x)', chay: (c, ts) => { so(c, ts[0]); const k = c.t.nang(ts[0].k.k as 'i32'); return o(k, c.t.cat(k, Math.abs(ts[0].v))); } },
  sq: { n: [1, 1], mau: 'sq(x)', chay: (c, ts) => { so(c, ts[0]); return c.t.hai('*', ts[0], ts[0], c.dong); } },
  round: { n: [1, 1], mau: 'round(x)', chay: (c, ts) => { const x = so(c, ts[0]); return o('i32', c.t.cat('i32', Math.sign(x) * Math.round(Math.abs(x)))); } },
  fabs: toan(Math.abs, 1, 'fabs(x)'), sqrt: toan(Math.sqrt, 1, 'sqrt(x)'), pow: toan(Math.pow, 2, 'pow(cơ số, số mũ)'), fmod: toan((a, b) => a % b, 2, 'fmod(a, b)'), fmin: toan(Math.min, 2, 'fmin(a, b)'), fmax: toan(Math.max, 2, 'fmax(a, b)'),
  sin: toan(Math.sin, 1, 'sin(x)'), cos: toan(Math.cos, 1, 'cos(x)'), tan: toan(Math.tan, 1, 'tan(x)'), asin: toan(Math.asin, 1, 'asin(x)'), acos: toan(Math.acos, 1, 'acos(x)'), atan: toan(Math.atan, 1, 'atan(x)'), atan2: toan(Math.atan2, 2, 'atan2(y, x)'),
  exp: toan(Math.exp, 1, 'exp(x)'), log: toan(Math.log, 1, 'log(x)'), log10: toan(Math.log10, 1, 'log10(x)'), floor: toan(Math.floor, 1, 'floor(x)'), ceil: toan(Math.ceil, 1, 'ceil(x)'), trunc: toan(Math.trunc, 1, 'trunc(x)'), radians: toan((x) => x * Math.PI / 180, 1, 'radians(độ)'), degrees: toan((x) => x * 180 / Math.PI, 1, 'degrees(radian)'),
  isnan: { n: [1, 1], mau: 'isnan(x)', chay: (c, ts) => o('bool', +Number.isNaN(so(c, ts[0]))) }, isinf: { n: [1, 1], mau: 'isinf(x)', chay: (c, ts) => o('bool', +(Math.abs(so(c, ts[0])) === Infinity)) },
  bitRead: { n: [2, 2], mau: 'bitRead(x, bit)', chay: (c, ts) => o(c.t.INT, Number((BigInt(so(c, ts[0])) >> BigInt(so(c, ts[1]))) & 1n)) }, bit: { n: [1, 1], mau: 'bit(n)', chay: (c, ts) => o('u32', c.t.cat('u32', 2 ** so(c, ts[0]))) },
  bitSet: { n: [2, 2], mau: 'bitSet(x, bit)', chay: (c, ts) => datBit(c, ts, 1) }, bitClear: { n: [2, 2], mau: 'bitClear(x, bit)', chay: (c, ts) => datBit(c, ts, 0) }, bitWrite: { n: [3, 3], mau: 'bitWrite(x, bit, 0 hoặc 1)', chay: (c, ts) => datBit(c, ts, +!!so(c, ts[2])) },
  lowByte: { n: [1, 1], mau: 'lowByte(x)', chay: (c, ts) => o('u8', c.t.cat('u8', so(c, ts[0]))) }, highByte: { n: [1, 1], mau: 'highByte(x)', chay: (c, ts) => o('u8', c.t.cat('u8', Math.floor(so(c, ts[0]) / 256))) },
  isDigit: kyTu(/\d/, 'isDigit(c)'), isAlpha: kyTu(/[a-z]/i, 'isAlpha(c)'), isAlphaNumeric: kyTu(/[a-z0-9]/i, 'isAlphaNumeric(c)'), isSpace: kyTu(/\s/, 'isSpace(c)'), isWhitespace: kyTu(/[ \t]/, 'isWhitespace(c)'), isUpperCase: kyTu(/[A-Z]/, 'isUpperCase(c)'), isLowerCase: kyTu(/[a-z]/, 'isLowerCase(c)'), isPunct: kyTu(/[!-/:-@[-`{-~]/, 'isPunct(c)'),
  toupper: { n: [1, 1], mau: 'toupper(c)', chay: (c, ts) => { const x = so(c, ts[0]); return o(c.t.INT, x >= 97 && x <= 122 ? x - 32 : x); } }, tolower: { n: [1, 1], mau: 'tolower(c)', chay: (c, ts) => { const x = so(c, ts[0]); return o(c.t.INT, x >= 65 && x <= 90 ? x + 32 : x); } },
  F: { n: [1, 1], mau: 'F("chữ")', chay: (c, ts) => o('cstr', chuTu(c, ts[0])) },
  strlen: { n: [1, 1], mau: 'strlen(chuỗi)', chay: (c, ts) => o(c.t.UINT, chuTu(c, ts[0]).length) },
  strcmp: { n: [2, 2], mau: 'strcmp(a, b)', chay: (c, ts) => { const a = chuTu(c, ts[0]), b = chuTu(c, ts[1]); return o(c.t.INT, a < b ? -1 : +(a > b)); } },
  strcpy: { n: [2, 2], mau: 'strcpy(đích, nguồn)', chay: (c, ts) => { ghiMang(c, ts[0], chuTu(c, ts[1])); return ts[0]; } },
  strncpy: { n: [3, 3], mau: 'strncpy(đích, nguồn, số ký tự)', chay: (c, ts) => { const n = so(c, ts[2]), s = chuTu(c, ts[1]).slice(0, n); if (ts[0].k.k === 'mang' && n <= ts[0].v.length) for (let i = 0; i < n; i++) ts[0].v[i].v = c.t.cat('char', i < s.length ? s.charCodeAt(i) : 0); else ghiMang(c, ts[0], s); return ts[0]; } },
  strcat: { n: [2, 2], mau: 'strcat(đích, thêm)', chay: (c, ts) => { ghiMang(c, ts[0], chuTu(c, ts[0]) + chuTu(c, ts[1])); return ts[0]; } },
  atoi: { n: [1, 1], mau: 'atoi(chuỗi)', chay: (c, ts) => o(c.t.INT, c.t.cat(c.t.INT, docSo(chuTu(c, ts[0])))) }, atol: { n: [1, 1], mau: 'atol(chuỗi)', chay: (c, ts) => o('i32', c.t.cat('i32', docSo(chuTu(c, ts[0])))) }, atof: { n: [1, 1], mau: 'atof(chuỗi)', chay: (c, ts) => o(c.t.THUC, c.t.cat(c.t.THUC, docThuc(chuTu(c, ts[0])))) },
  sprintf: { n: [2, 99], mau: 'sprintf(đích, "%d", số)', chay: (c, ts) => { const s = dinhDang(c.t, chuTu(c, ts[1]), ts.slice(2), c.dong); ghiMang(c, ts[0], s); return o(c.t.INT, s.length); } },
  snprintf: { n: [3, 99], mau: 'snprintf(đích, cỡ, "%d", số)', chay: (c, ts) => { const s = dinhDang(c.t, chuTu(c, ts[2]), ts.slice(3), c.dong); ghiMang(c, ts[0], s.slice(0, Math.max(0, so(c, ts[1]) - 1))); return o(c.t.INT, s.length); } },
  dtostrf: { n: [4, 4], mau: 'dtostrf(số, rộng, số lẻ, đích)', chay: (c, ts) => { const w = so(c, ts[1]), s = so(c, ts[0]).toFixed(Math.max(0, so(c, ts[2]))); ghiMang(c, ts[3], w < 0 ? s.padEnd(-w) : s.padStart(w)); return ts[3]; } },
};
function datBit(c: Canh, ts: O[], v: number): O { const m = 1n << BigInt(so(c, ts[1])), x = BigInt(so(c, ts[0])); ts[0].v = c.t.cat(ts[0].k.k as 'i32', Number(v ? x | m : x & ~m)); return ts[0]; }

/** Hàm có thật trên Arduino nhưng M-Lab chưa mô phỏng */
export const CHUA_CO: Record<string, string> = {
  shiftOut: 'shiftOut()', shiftIn: 'shiftIn()', pulseInLong: 'pulseInLong(). Hãy dùng pulseIn', analogReference: 'analogReference()', ledcSetup: 'ledcSetup() kiểu cũ. Hãy dùng ledcAttach(chân, tần số, số bit)', ledcAttachPin: 'ledcAttachPin() kiểu cũ. Hãy dùng ledcAttach(chân, tần số, số bit)', touchRead: 'touchRead()', dacWrite: 'dacWrite()', hallRead: 'hallRead()', analogReadMilliVolts: 'analogReadMilliVolts()',
  xTaskCreate: 'nhiều tác vụ cùng lúc', xTaskCreatePinnedToCore: 'nhiều tác vụ cùng lúc', malloc: 'xin bộ nhớ bằng malloc()', free: 'free()', memset: 'memset()', memcpy: 'memcpy()', strstr: 'strstr(). Hãy dùng String và indexOf', strtok: 'strtok(). Hãy dùng String và substring', strtol: 'strtol(). Hãy dùng atol', SPI: 'giao tiếp SPI', EEPROM: 'bộ nhớ EEPROM', Serial1: 'cổng Serial thứ hai', Serial2: 'cổng Serial thứ hai',
};

export interface CachGoi { n: [number, number]; sua?: boolean; chay(c: Canh, goc: O, ts: O[]): Gen<O> | O; mau: string; bo?: 'esp32' }
const chuoi = (s: string) => o('String', s);
const S = (n: number | [number, number], mau: string, f: (s: string, ts: O[], c: Canh, goc: O) => O, sua = false): CachGoi => ({ n: typeof n === 'number' ? [n, n] : n, mau, sua, chay: (c, g, ts) => f(g.v, ts, c, g) });
const C = (c: Canh, x: O) => (laChu(x.k) ? c.t.chu(x) : c.t.inRa(x, undefined, c.dong)), hoa = (s: string) => s.replace(/[a-z]/g, (x) => x.toUpperCase()), thuong = (s: string) => s.replace(/[A-Z]/g, (x) => x.toLowerCase());
const CHUOI: Record<string, CachGoi> = {
  length: S(0, 'length()', (s, _, c) => o(c.t.UINT, s.length)), isEmpty: S(0, 'isEmpty()', (s) => o('bool', +!s)), c_str: S(0, 'c_str()', (s) => o('cstr', s)), reserve: S(1, 'reserve(n)', () => o('bool', 1)),
  charAt: S(1, 'charAt(i)', (s, ts, c) => o('char', c.t.cat('char', s.charCodeAt(so(c, ts[0])) || 0))), setCharAt: S(2, 'setCharAt(i, c)', (s, ts, c, g) => { const i = so(c, ts[0]); if (i >= 0 && i < s.length) g.v = s.slice(0, i) + String.fromCharCode(so(c, ts[1]) & 255) + s.slice(i + 1); return RONG; }, true),
  indexOf: S([1, 2], 'indexOf(chuỗi)', (s, ts, c) => o(c.t.INT, s.indexOf(C(c, ts[0]), ts[1] ? so(c, ts[1]) : 0))), lastIndexOf: S(1, 'lastIndexOf(chuỗi)', (s, ts, c) => o(c.t.INT, s.lastIndexOf(C(c, ts[0])))),
  substring: S([1, 2], 'substring(từ, đến)', (s, ts, c) => chuoi(s.substring(so(c, ts[0]), ts[1] ? so(c, ts[1]) : undefined))),
  toInt: S(0, 'toInt()', (s, _, c) => o('i32', c.t.cat('i32', docSo(s)))), toFloat: S(0, 'toFloat()', (s) => o('f32', Math.fround(docThuc(s)))), toDouble: S(0, 'toDouble()', (s, _, c) => o(c.t.THUC, c.t.cat(c.t.THUC, docThuc(s)))),
  equals: S(1, 'equals(chuỗi)', (s, ts, c) => o('bool', +(s === chuTu(c, ts[0])))), equalsIgnoreCase: S(1, 'equalsIgnoreCase(chuỗi)', (s, ts, c) => o('bool', +(thuong(s) === thuong(chuTu(c, ts[0]))))), compareTo: S(1, 'compareTo(chuỗi)', (s, ts, c) => { const b = chuTu(c, ts[0]); return o(c.t.INT, s < b ? -1 : +(s > b)); }),
  startsWith: S(1, 'startsWith(chuỗi)', (s, ts, c) => o('bool', +s.startsWith(chuTu(c, ts[0])))), endsWith: S(1, 'endsWith(chuỗi)', (s, ts, c) => o('bool', +s.endsWith(chuTu(c, ts[0])))),
  replace: S(2, 'replace(cũ, mới)', (s, ts, c, g) => { const a = C(c, ts[0]); if (a) g.v = s.split(a).join(C(c, ts[1])); return RONG; }, true), remove: S([1, 2], 'remove(từ, số ký tự)', (s, ts, c, g) => { const i = so(c, ts[0]); g.v = s.slice(0, i) + (ts[1] ? s.slice(i + so(c, ts[1])) : ''); return RONG; }, true),
  trim: S(0, 'trim()', (s, _, __, g) => { g.v = s.replace(/^[\s\0]+|[\s\0]+$/g, ''); return RONG; }, true), toUpperCase: S(0, 'toUpperCase()', (s, _, __, g) => { g.v = hoa(s); return RONG; }, true), toLowerCase: S(0, 'toLowerCase()', (s, _, __, g) => { g.v = thuong(s); return RONG; }, true),
  concat: S(1, 'concat(giá trị)', (s, ts, c, g) => { g.v = s + C(c, ts[0]); return o('bool', 1); }, true), toCharArray: S(2, 'toCharArray(mảng, cỡ)', (s, ts, c) => { ghiMang(c, ts[0], s.slice(0, Math.max(0, so(c, ts[1]) - 1))); return RONG; }),
};

/** Các lệnh in và đọc dùng chung cho Serial và các cổng chữ khác. `cong` là tên cổng. */
export function congChu(cong: 'serial' | 'bt', mo: (c: Canh, g: O) => { mo: boolean; cho: number }, guiRieng?: (c: Canh, g: O, s: string) => Gen<O>): Record<string, CachGoi> {
  const gui = guiRieng ?? function* (c: Canh, g: O, s: string): Gen<O> { if (mo(c, g).mo && s) yield { in: s, cong, noi: true }; return o(c.t.UINT, s.length); };
  const in_ = (xuong: string): CachGoi => ({ n: [xuong ? 0 : 1, 2], mau: xuong ? 'println(giá trị)' : 'print(giá trị)', chay: (c, g, ts) => gui(c, g, (ts[0] ? c.t.inRa(ts[0], ts[1] && so(c, ts[1]), c.dong) : '') + xuong) });
  const doc = function* (c: Canh, dung: string | null, het: (s: string) => boolean = () => false): Gen<string> {
    let s = ''; const max = c.serial.cho; let doi = 0;
    for (;;) { const x: number = yield { hoi: 'doc', cong }; if (x >= 0) { doi = 0; if (dung !== null && x === dung.charCodeAt(0)) return s; s += String.fromCharCode(x); if (het(s)) return s; } else { if (doi >= max) return s; yield { cho: 5 }; doi += 5; } }
  };
  return {
    print: in_(''), println: in_('\r\n'),
    printf: { n: [1, 99], bo: 'esp32', mau: 'printf("%d", số)', chay: (c, g, ts) => gui(c, g, dinhDang(c.t, chuTu(c, ts[0]), ts.slice(1), c.dong)) },
    write: { n: [1, 1], mau: 'write(giá trị)', chay: (c, g, ts) => gui(c, g, laChu(ts[0].k) ? c.t.chu(ts[0]) : String.fromCharCode(so(c, ts[0]) & 255)) },
    available: { n: [0, 0], mau: 'available()', *chay(c, g) { return o(c.t.INT, mo(c, g).mo ? yield { hoi: 'con', cong } : 0); } },
    read: { n: [0, 0], mau: 'read()', *chay(c) { return o(c.t.INT, yield { hoi: 'doc', cong }); } }, peek: { n: [0, 0], mau: 'peek()', *chay(c) { return o(c.t.INT, yield { hoi: 'xem', cong }); } },
    readString: { n: [0, 0], mau: 'readString()', *chay(c) { return chuoi(yield* doc(c, null)); } }, readStringUntil: { n: [1, 1], mau: "readStringUntil('\\n')", *chay(c, _, ts) { return chuoi(yield* doc(c, String.fromCharCode(so(c, ts[0]) & 255))); } },
    parseInt: { n: [0, 0], mau: 'parseInt()', *chay(c) { return o('i32', yield* docSoTu(c, cong, false)); } }, parseFloat: { n: [0, 0], mau: 'parseFloat()', *chay(c) { return o('f32', Math.fround(yield* docSoTu(c, cong, true))); } },
    setTimeout: { n: [1, 1], mau: 'setTimeout(mili giây)', chay: (c, _, ts) => { c.serial.cho = so(c, ts[0]); return RONG; } }, flush: { n: [0, 0], mau: 'flush()', chay: () => RONG },
  };
}
function* docSoTu(c: Canh, cong: 'serial' | 'bt', thuc: boolean): Gen<number> {
  let s = '', doi = 0;
  for (;;) {
    const x: number = yield { hoi: 'xem', cong };
    if (x < 0) { if (doi >= c.serial.cho) break; yield { cho: 5 }; doi += 5; continue; }
    const k = String.fromCharCode(x); doi = 0;
    if (/\d/.test(k) || (k === '-' && !s) || (thuc && k === '.' && !s.includes('.'))) s += k; else if (/\d/.test(s)) break; else s = '';
    yield { hoi: 'doc', cong };
  }
  return Number(s) || 0;
}
const doDht = (hoi: 'nhiet' | 'am', mau: string): CachGoi => ({ n: hoi === 'nhiet' ? [0, 2] : [0, 1], mau, *chay(c, g, ts) {
  if (!g.v.mo) return o('f32', NaN);
  const x: number = yield { hoi, chan: g.v.chan }; return o('f32', Math.fround(hoi === 'nhiet' && ts[0]?.v ? x * 1.8 + 32 : x));
} });

/** Lệnh đi sau dấu chấm của từng loại đối tượng */
export const CACH: Record<string, Record<string, CachGoi>> = {
  String: CHUOI,
  Serial: { begin: { n: [1, 2], mau: 'begin(9600)', chay: (c, _, ts) => { so(c, ts[0]); c.serial.mo = true; return RONG; } }, end: { n: [0, 0], mau: 'end()', chay: (c) => { c.serial.mo = false; return RONG; } }, ...congChu('serial', (c) => c.serial) },
  DHT: {
    begin: { n: [0, 1], mau: 'begin()', *chay(c, g) { g.v.mo = true; yield* datChan(c, g.v.chan, 'keo'); return RONG; } },
    readTemperature: doDht('nhiet', 'readTemperature()'), readHumidity: doDht('am', 'readHumidity()'),
    convertCtoF: { n: [1, 1], mau: 'convertCtoF(độ C)', chay: (c, _, ts) => o('f32', Math.fround(so(c, ts[0]) * 1.8 + 32)) }, convertFtoC: { n: [1, 1], mau: 'convertFtoC(độ F)', chay: (c, _, ts) => o('f32', Math.fround((so(c, ts[0]) - 32) / 1.8)) },
  },
};
/** Tạo đối tượng của thư viện, ví dụ DHT dht(2, DHT22) */
export const TAO: Record<string, { n: [number, number]; mau: string; tao(c: Canh, ts: O[]): any }> = {
  DHT: { n: [2, 3], mau: 'DHT dht(chân, DHT22)', tao: (c, ts) => { if (so(c, ts[1]) !== 22) throw new LoiMa(c.dong, 'M-Lab chỉ có cảm biến DHT22. Hãy đổi loại cảm biến trong mã thành DHT22.'); return { chan: layChan(c, ts[0]), mo: false }; } },
};

// ---- Động cơ servo ----
/** Một vòng lặp 20 mili giây, xung dài `us` micro giây. Giới hạn và cách đổi góc ra xung lấy đúng theo thư viện. */
const CHAN_SERVO_ESP = new Set([2, 4, 5, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 27, 32, 33]);
const veGoc = (v: any) => Math.trunc(((v.us + 1 - v.min) * 180) / (v.max - v.min));
const datXung = function* (c: Canh, g: O, us: number): Gen<O> {
  const v = g.v; if (!v.chan && c.bo === 'esp32') return RONG;
  v.us = Math.min(v.max, Math.max(v.min, Math.trunc(us))); v.co = true;
  if (v.chan) yield* ghi(c, v.chan, v.us / 20_000, 50);
  return RONG;
};
CACH.Servo = {
  attach: { n: [1, 3], mau: 'attach(chân)', *chay(c, g, ts) {
    const chan = layChan(c, ts[0]), v = g.v, esp = c.bo === 'esp32';
    if (esp && !CHAN_SERVO_ESP.has(so(c, ts[0]))) throw new LoiMa(c.dong, `Chân ${chan} của ESP32 không điều khiển servo được. Hãy dùng một trong các chân 2, 4, 5, 12 đến 19, 21 đến 23, 25 đến 27, 32, 33.`);
    v.min = ts[1] ? so(c, ts[1]) : 544; v.max = ts[2] ? so(c, ts[2]) : 2400; if (esp) { v.min = Math.max(500, v.min); v.max = Math.min(2500, v.max); }
    if (v.max <= v.min) throw new LoiMa(c.dong, 'Trong attach(chân, nhỏ nhất, lớn nhất), số thứ ba phải lớn hơn số thứ hai.');
    yield* datChan(c, chan, 'ra'); v.chan = chan; c.servo.add(chan);
    // Uno gửi xung ngay khi attach (mặc định 1500, tức 90 độ). ESP32 chờ tới lệnh write đầu tiên
    if (!esp) yield* datXung(c, g, v.co ? v.us : 1500); else yield* ghi(c, chan, 0);
    return o(c.t.INT, c.servo.size);
  } },
  write: { n: [1, 1], mau: 'write(góc)', *chay(c, g, ts) { const x = Math.trunc(so(c, ts[0])), v = g.v; return yield* datXung(c, g, x < (c.bo === 'esp32' ? 500 : 544) ? v.min + (Math.min(180, Math.max(0, x)) * (v.max - v.min)) / 180 : x); } },
  writeMicroseconds: { n: [1, 1], mau: 'writeMicroseconds(1500)', *chay(c, g, ts) { return yield* datXung(c, g, so(c, ts[0])); } },
  read: { n: [0, 0], mau: 'read()', chay: (c, g) => o(c.t.INT, veGoc(g.v)) }, readMicroseconds: { n: [0, 0], mau: 'readMicroseconds()', chay: (c, g) => o(c.t.INT, g.v.us) },
  attached: { n: [0, 0], mau: 'attached()', chay: (_, g) => o('bool', +!!g.v.chan) },
  detach: { n: [0, 0], mau: 'detach()', *chay(c, g) { const { chan } = g.v; if (chan) { g.v.chan = ''; c.servo.delete(chan); yield* ghi(c, chan, 0); } return RONG; } },
  setPeriodHertz: { n: [1, 1], bo: 'esp32', mau: 'setPeriodHertz(50)', chay: (c, _, ts) => { if (so(c, ts[0]) !== 50) throw new LoiMa(c.dong, 'M-Lab chỉ mô phỏng servo chạy 50 lần mỗi giây. Hãy viết setPeriodHertz(50).'); return RONG; } },
};
TAO.Servo = { n: [0, 0], mau: 'Servo tayQuay', tao: () => ({ chan: '', min: 544, max: 2400, us: 1500, co: false }) };

// ---- I2C và màn hình LCD ----
const chanI2c = (c: Canh) => (c.i2c ??= c.bo === 'esp32' ? { sda: 'D21', scl: 'D22' } : { sda: 'A4', scl: 'A5' });
const canI2c = (c: Canh) => c.i2c ?? (() => { throw new LoiMa(c.dong, 'Phải gọi Wire.begin() trước khi dùng I2C.'); })();
CACH.Wire = {
  begin: { n: [0, 3], mau: 'begin()', chay: (c, _, ts) => {
    if (ts.length > 1) { if (c.bo !== 'esp32') throw new LoiMa(c.dong, 'Arduino Uno chỉ dùng I2C ở chân A4 (SDA) và A5 (SCL), nên viết Wire.begin() không có gì trong ngoặc.'); c.i2c = { sda: layChan(c, ts[0]), scl: layChan(c, ts[1]) }; } else chanI2c(c);
    return o('bool', 1);
  } },
  setClock: { n: [1, 1], mau: 'setClock(400000)', chay: () => RONG }, end: { n: [0, 0], mau: 'end()', chay: (c) => { c.i2c = null; return RONG; } },
  beginTransmission: { n: [1, 1], mau: 'beginTransmission(địa chỉ)', chay: (c, _, ts) => { c.diaI2c = so(c, ts[0]) & 127; return RONG; } },
  endTransmission: { n: [0, 1], mau: 'endTransmission()', *chay(c) { const i = canI2c(c); return o('u8', yield { hoi: 'i2c', dia: c.diaI2c ?? 0, ...i, goi: [], im: true }); } },
};
const guiLcd = function* (c: Canh, g: O, goi: GoiLcd[], cho = 0): Gen<O> {
  if (c.i2c) yield { hoi: 'i2c', dia: g.v.dia, ...c.i2c, goi };
  if (cho) yield { cho };
  return RONG;
};
const lcdLenh = (mau: string, lenh: (v: any) => number, cho = 0): CachGoi => ({ n: [0, 0], mau, chay: (c, g) => guiLcd(c, g, [['lenh', lenh(g.v)]], cho) });
const coBat = (ten: 'hien' | 'che', bit: number, bat: boolean) => (v: any) => (v[ten] = bat ? v[ten] | bit : v[ten] & ~bit) | (ten === 'hien' ? 8 : 4);
const moLcd: CachGoi = { n: [0, 3], mau: 'init()', *chay(c, g, ts) {
  if (!ts.length) chanI2c(c); else { g.v.cot = so(c, ts[0]); if (ts[1]) g.v.hang = so(c, ts[1]); }
  g.v.hien = 4; g.v.che = 2; yield { cho: 1064 };
  return yield* guiLcd(c, g, [['mo', 0], ['den', g.v.den], ['lenh', 0x28], ['lenh', 0x0c], ['lenh', 1], ['lenh', 6], ['lenh', 2]], 4);
} };
const denLcd = (bat: number | null, mau: string): CachGoi => ({ n: bat === null ? [1, 1] : [0, 0], mau, chay: (c, g, ts) => { g.v.den = bat ?? +!!so(c, ts[0]); return guiLcd(c, g, [['den', g.v.den]]); } });
const { print, println, printf, write } = congChu('serial', (c) => c.serial, function* (c, g, s) { yield* guiLcd(c, g, Array.from(s, (x): GoiLcd => ['chu', x.charCodeAt(0) & 255])); return o(c.t.UINT, s.length); });
const taoChu: CachGoi = { n: [2, 2], mau: 'createChar(0, hinh)', chay: (c, g, ts) => {
  if (ts[1].k.k !== 'mang' || ts[1].v.length < 8) throw new LoiMa(c.dong, 'createChar cần một mảng 8 số, mỗi số là một hàng chấm, ví dụ byte hinh[8] = {…}.');
  return guiLcd(c, g, [['lenh', 0x40 | ((so(c, ts[0]) & 7) << 3)], ...(ts[1].v as O[]).slice(0, 8).map((x): GoiLcd => ['chu', x.v & 255])]);
} };
CACH.LiquidCrystal_I2C = {
  init: { ...moLcd, n: [0, 0] }, begin: { ...moLcd, mau: 'begin(16, 2)' }, print, println, printf, write,
  backlight: denLcd(1, 'backlight()'), noBacklight: denLcd(0, 'noBacklight()'), setBacklight: denLcd(null, 'setBacklight(1)'),
  clear: lcdLenh('clear()', () => 1, 2), home: lcdLenh('home()', () => 2, 2),
  setCursor: { n: [2, 2], mau: 'setCursor(cột, dòng)', chay: (c, g, ts) => { const cot = so(c, ts[0]) & 255; let d = so(c, ts[1]) & 255; if (d > g.v.hang) d = g.v.hang - 1; return guiLcd(c, g, [['lenh', 0x80 | ((cot + ([0, 0x40, 0x14, 0x54][d] ?? 0)) & 127)]]); } },
  display: lcdLenh('display()', coBat('hien', 4, true)), noDisplay: lcdLenh('noDisplay()', coBat('hien', 4, false)), cursor: lcdLenh('cursor()', coBat('hien', 2, true)), noCursor: lcdLenh('noCursor()', coBat('hien', 2, false)), blink: lcdLenh('blink()', coBat('hien', 1, true)), noBlink: lcdLenh('noBlink()', coBat('hien', 1, false)),
  scrollDisplayLeft: lcdLenh('scrollDisplayLeft()', () => 0x18), scrollDisplayRight: lcdLenh('scrollDisplayRight()', () => 0x1c),
  leftToRight: lcdLenh('leftToRight()', coBat('che', 2, true)), rightToLeft: lcdLenh('rightToLeft()', coBat('che', 2, false)), autoscroll: lcdLenh('autoscroll()', coBat('che', 1, true)), noAutoscroll: lcdLenh('noAutoscroll()', coBat('che', 1, false)),
  createChar: taoChu,
};
TAO.LiquidCrystal_I2C = { n: [3, 3], mau: 'LiquidCrystal_I2C lcd(0x27, 16, 2)', tao: (c, ts) => ({ dia: so(c, ts[0]) & 127, cot: so(c, ts[1]), hang: so(c, ts[2]), den: 0, hien: 4, che: 2 }) };

// ---- WiFi và máy chủ web của ESP32 ----
const song = (viec: string, ...ts: unknown[]): LenhMay => ({ hoi: 'song', viec, ts });
const utf = (c: Canh, x: O | undefined) => (x ? tuByte(chuTu(c, x)) : '');
const dia = (s: string): O => ({ k: { k: 'lop', ten: 'IPAddress' }, v: s.split('.').map(Number) });
CACH.IPAddress = { toString: <CachGoi>{ n: [0, 0], mau: 'toString()', chay: (_, g) => chuoi(g.v.join('.')) } };
TAO.IPAddress = { n: [4, 4], mau: 'IPAddress ip(192, 168, 1, 50)', tao: (c, ts) => ts.map((x) => so(c, x) & 255) };
CACH.WiFi = {
  begin: { n: [1, 2], mau: 'begin("tên WiFi", "mật khẩu")', *chay(c, _, ts) { c.wifi = true; return o('i32', yield song('noi', utf(c, ts[0]), utf(c, ts[1]))); } },
  status: { n: [0, 0], mau: 'status()', *chay() { return o('i32', yield song('tinh-trang')); } }, isConnected: { n: [0, 0], mau: 'isConnected()', *chay() { return o('bool', +((yield song('tinh-trang')) === WL.WL_CONNECTED)); } },
  waitForConnectResult: { n: [0, 1], mau: 'waitForConnectResult()', *chay() { let s = 6; for (let i = 0; i < 100 && (s = yield song('tinh-trang')) === 6; i++) yield { cho: 100 }; return o('i32', s); } },
  mode: { n: [1, 1], mau: 'mode(WIFI_STA)', *chay(c, _, ts) { const m = so(c, ts[0]); c.wifi = m > 0; if (!(m & 1)) yield song('ngat'); if (!(m & 2)) yield song('ngat-ap'); return o('bool', 1); } },
  localIP: { n: [0, 0], mau: 'localIP()', *chay() { return dia(yield song('ip')); } }, softAPIP: { n: [0, 0], mau: 'softAPIP()', *chay() { return dia(yield song('ip-ap')); } },
  softAP: { n: [1, 2], mau: 'softAP("tên WiFi", "mật khẩu")', *chay(c, _, ts) { c.wifi = true; const mk = utf(c, ts[1]); if (mk && mk.length < 8) throw new LoiMa(c.dong, 'Mật khẩu WiFi phải có ít nhất 8 ký tự, nếu không ESP32 sẽ không phát WiFi.'); return o('bool', yield song('phat', utf(c, ts[0]), mk)); } }, softAPdisconnect: { n: [0, 1], mau: 'softAPdisconnect()', *chay() { yield song('ngat-ap'); return o('bool', 1); } },
  disconnect: { n: [0, 2], mau: 'disconnect()', *chay() { yield song('ngat'); return o('bool', 1); } }, reconnect: { n: [0, 0], mau: 'reconnect()', *chay() { return o('bool', yield song('noi-lai')); } },
  SSID: { n: [0, 1], mau: 'SSID()', *chay(c, _, ts) { return chuoi(sangByte(ts[0] ? (yield song('quet'))[so(c, ts[0])] ?? '' : yield song('ten'))); } }, RSSI: { n: [0, 1], mau: 'RSSI()', *chay() { return o('i32', -52); } }, macAddress: { n: [0, 0], mau: 'macAddress()', *chay() { return chuoi(yield song('mac')); } },
  scanNetworks: { n: [0, 0], mau: 'scanNetworks()', *chay(c) { c.wifi = true; yield { cho: 2000 }; return o('i32', (yield song('quet')).length); } }, setHostname: { n: [1, 1], mau: 'setHostname("tên")', chay: () => o('bool', 1) }, setSleep: { n: [1, 1], mau: 'setSleep(false)', chay: () => o('bool', 1) }, setAutoReconnect: { n: [1, 1], mau: 'setAutoReconnect(true)', chay: () => o('bool', 1) },
};
const traWeb = function* (c: Canh, g: O, ts: O[]): Gen<O> {
  const v = g.v; if (!v.khach) return RONG;
  const r = { ma: so(c, ts[0]), loai: utf(c, ts[1]) || 'text/html', than: utf(c, ts[2]), chuyen: v.dau.location }; v.khach = null; v.dau = {}; yield song('tra-khach', r); return RONG;
};
const guiWeb: CachGoi = { n: [1, 3], mau: 'send(200, "text/html", trang)', chay: traWeb };
const thamSo = (c: Canh, g: O, x: O) => { const ds: [string, string][] = g.v.khach?.ts ?? []; return laChu(x.k) ? ds.find(([t]) => t === utf(c, x)) : ds[so(c, x)]; };
CACH.WebServer = {
  on: { n: [2, 3], mau: 'on("/đường-dẫn", hàm)', chay: (c, g, ts) => { const h = ts[ts.length - 1]; if (h.k.k !== 'ham') throw new LoiMa(c.dong, 'Giá trị cuối của server.on phải là tên một hàm, không có dấu ngoặc ( ).'); g.v.duong.push({ duong: utf(c, ts[0]), cach: ts[2] ? so(c, ts[1]) : 0, ham: h }); return RONG; } },
  onNotFound: { n: [1, 1], mau: 'onNotFound(hàm)', chay: (_, g, ts) => { g.v.khong = ts[0]; return RONG; } },
  begin: { n: [0, 0], mau: 'begin()', *chay(c, g) { if (!c.wifi) throw new LoiMa(c.dong, 'Phải bật WiFi (WiFi.begin hoặc WiFi.softAP) trước khi gọi server.begin().'); yield song('mo-may', g.v.cong); return RONG; } }, stop: { n: [0, 0], mau: 'stop()', *chay(_, g) { yield song('dong-may', g.v.cong); return RONG; } }, close: { n: [0, 0], mau: 'close()', *chay(_, g) { yield song('dong-may', g.v.cong); return RONG; } },
  handleClient: { n: [0, 0], mau: 'handleClient()', *chay(c, g) {
    const k = yield song('xem-khach', g.v.cong); if (!k) return RONG;
    g.v.khach = k; g.v.dau = {};
    const cach = k.cach === 'POST' ? 2 : 1, d = g.v.duong.find((x: any) => x.duong === k.duong && (!x.cach || x.cach === cach)), h = d?.ham ?? g.v.khong;
    if (h) yield* c.goi(h, []); else yield* traWeb(c, g, [o('i32', 404), o('cstr', 'text/plain'), o('cstr', sangByte(`Not found: ${k.duong}`))]);
    if (g.v.khach) { g.v.khach = null; yield song('het-khach'); }
    return RONG;
  } },
  send: guiWeb, send_P: guiWeb, sendHeader: { n: [2, 3], mau: 'sendHeader("Location", "/")', chay: (c, g, ts) => { g.v.dau[utf(c, ts[0]).toLowerCase()] = utf(c, ts[1]); return RONG; } },
  arg: { n: [1, 1], mau: 'arg("tên")', chay: (c, g, ts) => chuoi(sangByte(thamSo(c, g, ts[0])?.[1] ?? '')) }, hasArg: { n: [1, 1], mau: 'hasArg("tên")', chay: (c, g, ts) => o('bool', +!!thamSo(c, g, ts[0])) }, args: { n: [0, 0], mau: 'args()', chay: (_, g) => o('i32', g.v.khach?.ts.length ?? 0) }, argName: { n: [1, 1], mau: 'argName(i)', chay: (c, g, ts) => chuoi(sangByte(thamSo(c, g, ts[0])?.[0] ?? '')) },
  uri: { n: [0, 0], mau: 'uri()', chay: (_, g) => chuoi(sangByte(g.v.khach?.duong ?? '')) }, method: { n: [0, 0], mau: 'method()', chay: (_, g) => o('i32', g.v.khach?.cach === 'POST' ? 2 : 1) },
};
TAO.WebServer = { n: [0, 1], mau: 'WebServer server(80)', tao: (c, ts) => ({ cong: ts[0] ? so(c, ts[0]) : 80, duong: [], khong: null, khach: null, dau: {} }) };

// ---- Bluetooth cổ điển của ESP32 ----
const mot = (viec: string, mau: string): CachGoi => ({ n: [0, 0], mau, *chay() { return o('bool', yield song(viec)); } });
CACH.BluetoothSerial = {
  ...congChu('bt', (c) => c.bt),
  begin: { n: [0, 2], mau: 'begin("tên Bluetooth")', *chay(c, _, ts) { c.bt.mo = true; return o('bool', yield song('bt-mo', utf(c, ts[0]) || 'ESP32')); } },
  end: { n: [0, 0], mau: 'end()', *chay(c) { c.bt.mo = false; yield song('bt-tat'); return RONG; } },
  hasClient: mot('bt-noi', 'hasClient()'), connected: { ...mot('bt-noi', 'connected()'), n: [0, 1] }, disconnect: mot('bt-ngat', 'disconnect()'),
};
TAO.BluetoothSerial = { n: [0, 0], mau: 'BluetoothSerial SerialBT', tao: () => 'bt' };
