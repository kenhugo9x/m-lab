import type { ChuongTrinh, Khoi } from '../kieu';

/** Điều chương trình hỏi máy mô phỏng. Trả lời bằng một con số (NaN nếu không đọc được). */
export type Hoi = { hoi: 'so' | 'nut' | 'analog' | 'nhiet' | 'am'; chan: string } | { hoi: 'cach'; trig: string; echo: string }
  | { hoi: 'gio' } | { hoi: 'xung'; chan: string; muc: number; toiDa: number } | { hoi: 'con' | 'doc' | 'xem'; cong: Cong }
  /** Việc của WiFi, Bluetooth trên ESP32, xem tinh-toan/song.ts */
  | { hoi: 'song'; viec: string; ts: unknown[] }
  /** Gửi tới một địa chỉ I2C. Trả lời 0 nếu có thiết bị nhận, 2 nếu không. `im`: chỉ dò, không báo lỗi */
  | { hoi: 'i2c'; dia: number; sda: string; scl: string; goi: GoiLcd[]; im?: true };
/** 'mo': khởi động LCD; 'den': đèn nền; 'lenh' và 'chu': một byte gửi tới LCD */
export type GoiLcd = ['mo' | 'den' | 'lenh' | 'chu', number];
/** Cổng gửi nhận chữ: màn hình máy tính, Bluetooth */
export type Cong = 'serial' | 'bt';
export type Lenh = Hoi | { cho: number } | { nhip: true } | { ghi: string; muc: number; hz?: number } | { in: string; cong?: Cong; noi?: true }
  /** Phát tiếng ở một chân: 0 Hz là tắt, `ms` là 0 thì kêu mãi. `noi`: chờ tiếng trước xong mới phát (ESP32) */
  | { tone: string; hz: number; ms: number; noi?: boolean }
  /** Đặt ngắt: khi chân đổi mức thì chạy `ham` ngay, kể cả đang chờ. `kieu` null là bỏ ngắt */
  | { ngat: string; kieu: KieuNgat | null; ham?: () => Generator<Lenh, unknown, any> }
  /** Tạm khóa hoặc mở lại mọi ngắt */
  | { khoaNgat: boolean }
  | { cheDo: string; kieu: 'ra' | 'vao' | 'keo' | 'keo-xuong'; muc: number };
export type KieuNgat = 'len' | 'xuong' | 'doi' | 'thap' | 'cao';
export type Chay = Generator<Lenh, void, any>;

export const thanChuongTrinh = (ct?: ChuongTrinh) => ct?.blocks?.blocks?.find((k) => k.type === 'ml_chinh');
const con = (k: Khoi | undefined, ten: string) => k?.inputs?.[ten]?.block ?? k?.inputs?.[ten]?.shadow;
export const oCon = con;
export function* chuoi(k?: Khoi): Generator<Khoi> { for (; k; k = k.next?.block) if (!(k as any).disabledReasons?.length) yield k; }

/** Mọi khối đang thật sự được chạy, kể cả khối lồng bên trong. */
export function* moiKhoi(k?: Khoi): Generator<Khoi> {
  for (const x of chuoi(k)) { yield x; for (const o of Object.values(x.inputs ?? {})) yield* moiKhoi(o.block ?? o.shadow); }
}

export interface CheDo { ra: string[]; vao: string[]; keoLen: string[]; nhiet: string[]; cach: [string, string][] }
/** Suy ra cách đặt từng chân: chân có lệnh ghi là chân xuất, còn lại là chân đọc. */
export function cheDoChan(ct?: ChuongTrinh): CheDo {
  const t = { ra: new Set<string>(), vao: new Set<string>(), keoLen: new Set<string>(), nhiet: new Set<string>() };
  const cach = new Map<string, [string, string]>();
  for (const k of moiKhoi(thanChuongTrinh(ct))) {
    const c = k.fields?.CHAN;
    if (k.type === 'ml_ghi' || k.type === 'ml_manh') t.ra.add(c);
    else if (k.type === 'ml_doc' || k.type === 'ml_analog') t.vao.add(c);
    else if (k.type === 'ml_nut' || (k.type === 'ml_ngat' && k.fields?.KIEU === 'NHAN')) t.keoLen.add(c);
    else if (k.type === 'ml_ngat') t.vao.add(c);
    else if (k.type === 'ml_nhiet') t.nhiet.add(c);
    else if (k.type === 'ml_cach') cach.set(`${k.fields!.TRIG}/${k.fields!.ECHO}`, [k.fields!.TRIG, k.fields!.ECHO]);
  }
  for (const [a, b] of cach.values()) { t.ra.add(a); t.vao.add(b); }
  for (const c of t.nhiet) t.keoLen.add(c);
  for (const c of t.ra) { t.vao.delete(c); t.keoLen.delete(c); }
  for (const c of t.keoLen) t.vao.delete(c);
  return { ra: [...t.ra], vao: [...t.vao], keoLen: [...t.keoLen], nhiet: [...t.nhiet], cach: [...cach.values()] };
}

const inSo = (n: number) => (Number.isNaN(n) ? 'không đọc được' : Number.isFinite(n) ? n.toLocaleString('vi-VN', { maximumFractionDigits: 2, useGrouping: false }) : 'vô cực');
export const TOAN: Record<string, (a: number, b: number) => number> = { ADD: (a, b) => a + b, MINUS: (a, b) => a - b, MULTIPLY: (a, b) => a * b, DIVIDE: (a, b) => a / b, POWER: (a, b) => a ** b };
const SO_SANH: Record<string, (a: number, b: number) => boolean> = { EQ: (a, b) => a === b, NEQ: (a, b) => a !== b, LT: (a, b) => a < b, LTE: (a, b) => a <= b, GT: (a, b) => a > b, GTE: (a, b) => a >= b };

/** Chạy chương trình từng lệnh một. Đúng/sai được tính là 1/0. */
export function* chayChuongTrinh(ct: ChuongTrinh): Chay {
  const nho = new Map<string, number>();
  const goc = thanChuongTrinh(ct);
  const bien = (k: Khoi) => k.fields!.VAR.id as string;

  function* tri(k: Khoi | undefined): Generator<Lenh, number, number> {
    if (!k) return 0;
    const f = k.fields ?? {};
    switch (k.type) {
      case 'math_number': return Number(f.NUM);
      case 'logic_boolean': return f.BOOL === 'TRUE' ? 1 : 0;
      case 'math_arithmetic': { const a = yield* tri(con(k, 'A')); return TOAN[f.OP](a, yield* tri(con(k, 'B'))); }
      case 'math_random_int': { const a = Math.ceil(yield* tri(con(k, 'FROM'))), b = Math.floor(yield* tri(con(k, 'TO'))); return Math.min(a, b) + Math.floor(Math.random() * (Math.abs(b - a) + 1)); }
      case 'logic_compare': { const a = yield* tri(con(k, 'A')); return Number(SO_SANH[f.OP](a, yield* tri(con(k, 'B')))); }
      case 'logic_operation': { const a = yield* tri(con(k, 'A')); if (f.OP === 'AND' ? !a : a) return Number(!!a); return Number(!!(yield* tri(con(k, 'B')))); }
      case 'logic_negate': return Number(!(yield* tri(con(k, 'BOOL'))));
      case 'variables_get': return nho.get(bien(k)) ?? 0;
      case 'ml_doc': return yield { hoi: 'so', chan: f.CHAN };
      case 'ml_nut': return yield { hoi: 'nut', chan: f.CHAN };
      case 'ml_analog': return yield { hoi: 'analog', chan: f.CHAN };
      case 'ml_nhiet': return yield { hoi: f.LOAI === 'AM' ? 'am' : 'nhiet', chan: f.CHAN };
      case 'ml_cach': return yield { hoi: 'cach', trig: f.TRIG, echo: f.ECHO };
      default: throw new Error(`Khối “${k.type}” chưa mô phỏng được.`);
    }
  }
  function* lam(dau: Khoi | undefined): Chay {
    for (const k of chuoi(dau)) {
      yield { nhip: true };
      const f = k.fields ?? {};
      switch (k.type) {
        case 'ml_ghi': yield { ghi: f.CHAN, muc: f.MUC === 'BAT' ? 1 : 0 }; break;
        case 'ml_manh': { const v = yield* tri(con(k, 'V')); yield { ghi: f.CHAN, muc: Math.round(Math.min(100, Math.max(0, v || 0)) * 2.55) / 255 }; break; }
        case 'ml_cho': yield { cho: Math.max(0, (yield* tri(con(k, 'S'))) || 0) * 1000 }; break;
        case 'ml_in': yield { in: String(f.CHU) }; break;
        case 'ml_in_so': yield { in: `${f.CHU} ${inSo(yield* tri(con(k, 'V')))}`.trim() }; break;
        case 'variables_set': nho.set(bien(k), yield* tri(con(k, 'VALUE'))); break;
        case 'math_change': nho.set(bien(k), (nho.get(bien(k)) ?? 0) + (yield* tri(con(k, 'DELTA')))); break;
        case 'controls_repeat_ext': { const n = Math.floor(yield* tri(con(k, 'TIMES'))); for (let i = 0; i < n; i++) { yield { nhip: true }; yield* lam(con(k, 'DO')); } break; }
        case 'controls_whileUntil': while (!!(yield* tri(con(k, 'BOOL'))) === (f.MODE === 'WHILE')) { yield { nhip: true }; yield* lam(con(k, 'DO')); } break;
        case 'controls_if': case 'controls_ifelse': {
          let xong = false;
          for (let i = 0; !xong && k.inputs && (`IF${i}` in k.inputs || `DO${i}` in k.inputs); i++) if (yield* tri(con(k, `IF${i}`))) { xong = true; yield* lam(con(k, `DO${i}`)); }
          if (!xong) yield* lam(con(k, 'ELSE'));
          break;
        }
        default: throw new Error(`Khối “${k.type}” chưa mô phỏng được.`);
      }
    }
  }
  yield* lam(con(goc, 'DAU'));
  while (true) { yield { nhip: true }; yield* lam(con(goc, 'LAP')); }
}
