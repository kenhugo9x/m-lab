import type { Kieu, LoaiSo } from './phan-tich';
import { LoiMa } from './tach-tu';

/** Một ô nhớ: kiểu dữ liệu và giá trị. Chữ được giữ theo từng byte UTF-8 như trên bo mạch thật. */
export interface O { k: Kieu; v: any }
const BIT: Record<LoaiSo, [number, boolean]> = { bool: [8, true], char: [8, false], i8: [8, false], u8: [8, true], i16: [16, false], u16: [16, true], i32: [32, false], u32: [32, true], i64: [64, false], f32: [32, false], f64: [64, false] };
export const laSo = (k: Kieu): k is { k: LoaiSo } => Object.hasOwn(BIT, k.k);
export const laThuc = (k: Kieu) => k.k === 'f32' || k.k === 'f64';
export const laChu = (k: Kieu) => k.k === 'String' || k.k === 'cstr' || (k.k === 'mang' && k.con.k === 'char');
export const o = (k: Kieu['k'], v: any): O => ({ k: { k } as Kieu, v });

const maHoa = new TextEncoder(), giaiMa = new TextDecoder();
/** Ký tự viết kiểu \xDF trong mã là đúng một byte, được giữ ở vùng U+F780–U+F7FF */
export const sangByte = (s: string): string => { if (/[\uf780-\uf7ff]/.test(s)) return s.split(/([\uf780-\uf7ff])/).map((x) => (/[\uf780-\uf7ff]/.test(x) ? String.fromCharCode(x.charCodeAt(0) & 255) : sangByte(x))).join(''); let r = ''; for (const b of maHoa.encode(s)) r += String.fromCharCode(b); return r; };
export const tuByte = (s: string) => giaiMa.decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));

export function tenKieu(k: Kieu): string {
  if (k.k === 'mang') return `mảng ${tenKieu(k.con)}`;
  if (k.k === 'cau-truc' || k.k === 'lop') return k.ten;
  return ({ i8: 'int8_t', u8: 'byte', i16: 'int', u16: 'unsigned int', i32: 'long', u32: 'unsigned long', i64: 'long long', f32: 'float', f64: 'double', cstr: 'chuỗi chữ', ham: 'hàm' } as Record<string, string>)[k.k] ?? k.k;
}

/** Cách tính số của từng loại bo: cỡ int, char có dấu hay không. */
export class PhepTinh {
  constructor(public esp: boolean) {}
  get INT(): LoaiSo { return this.esp ? 'i32' : 'i16'; }
  get UINT(): LoaiSo { return this.esp ? 'u32' : 'u16'; }
  get THUC(): LoaiSo { return this.esp ? 'f64' : 'f32'; }
  /** Cắt số cho vừa cỡ kiểu, tràn thì quay vòng như thật */
  cat(k: LoaiSo, n: number): number {
    if (k === 'f64') return n;
    if (k === 'f32') return Math.fround(n);
    if (k === 'bool') return n || Number.isNaN(n) ? 1 : 0;
    if (!Number.isFinite(n)) return 0;
    n = Math.trunc(n);
    const khongDau = BIT[k][1] || (k === 'char' && this.esp), bit = BIT[k][0];
    if (bit === 64) return n;
    const m = 2 ** bit; n = ((n % m) + m) % m;
    return !khongDau && n >= m / 2 ? n - m : n;
  }
  nang(k: LoaiSo): LoaiSo { return BIT[k][0] < (this.esp ? 32 : 16) ? this.INT : k; }
  chung(a: LoaiSo, b: LoaiSo): LoaiSo {
    if (a === 'f64' || b === 'f64') return 'f64'; if (a === 'f32' || b === 'f32') return 'f32';
    a = this.nang(a); b = this.nang(b);
    return BIT[a][0] !== BIT[b][0] ? (BIT[a][0] > BIT[b][0] ? a : b) : BIT[a][1] ? a : b;
  }
  co(k: Kieu): number { return k.k === 'mang' ? this.co(k.con) * (k.n ?? 0) : laSo(k) ? (k.k === 'bool' ? 1 : BIT[k.k][0] / 8) : k.k === 'String' ? (this.esp ? 16 : 6) : this.esp ? 4 : 2; }

  chu(x: O): string {
    if (x.k.k !== 'mang') return x.v;
    let r = ''; for (const c of x.v as O[]) { if (!c.v) break; r += String.fromCharCode(c.v & 255); } return r;
  }
  /** Đổi thành chữ theo đúng cách Serial.print và String() làm */
  inRa(x: O, thamSo: number | undefined, dong: number): string {
    const k = x.k;
    if (laChu(k)) return this.chu(x);
    if (k.k === 'char') return String.fromCharCode(x.v & 255);
    if (laThuc(k)) return Number.isNaN(x.v) ? 'nan' : !Number.isFinite(x.v) ? 'inf' : Math.abs(x.v) > 4294967040 ? 'ovf' : x.v.toFixed(Math.min(20, Math.max(0, thamSo ?? 2)));
    if (laSo(k)) { const c = thamSo ?? 10; return c === 10 ? String(x.v) : (x.v < 0 ? x.v + 4294967296 : x.v).toString(c >= 2 && c <= 36 ? c : 10).toUpperCase(); }
    if (k.k === 'lop' && k.ten === 'IPAddress') return (x.v as number[]).join('.');
    throw new LoiMa(dong, `Không in được ${tenKieu(k)}. Hãy in từng giá trị bên trong.`);
  }
  /** Đổi giá trị sang kiểu khác khi gán, truyền vào hàm hoặc ép kiểu */
  doi(k: Kieu, x: O, dong: number): O {
    if (k.k === 'auto') return { k: x.k.k === 'mang' && x.k.con.k === 'char' ? { k: 'cstr' } : x.k, v: laChu(x.k) ? this.chu(x) : x.v };
    if (laSo(k)) { if (laSo(x.k)) return { k, v: x.k.k === k.k ? x.v : this.cat(k.k, x.v) }; if (k.k === 'bool' && x.k.k === 'lop') return { k, v: 1 }; }
    else if (k.k === 'String') { if (laChu(x.k)) return { k, v: this.chu(x) }; if (laSo(x.k)) throw new LoiMa(dong, 'Muốn đổi số thành String thì viết String(…) bao quanh số đó.'); }
    else if (k.k === 'cstr') { if (x.k.k === 'cstr' || x.k.k === 'mang' && x.k.con.k === 'char') return { k, v: this.chu(x) }; if (x.k.k === 'String') throw new LoiMa(dong, 'Ở đây cần const char*. Hãy thêm .c_str() vào sau chuỗi String.'); }
    else if (k.k === 'cau-truc') { if (x.k.k === 'cau-truc' && x.k.ten === k.ten) return { k, v: this.chep(x).v }; }
    else if (k.k === 'mang') { if (x.k.k === 'mang' && x.k.con.k === k.con.k) return x; }
    else if (k.k === x.k.k && (k.k !== 'lop' || k.ten === (x.k as { ten: string }).ten)) return x;
    throw new LoiMa(dong, `Không đổi được ${tenKieu(x.k)} thành ${tenKieu(k)}.`);
  }
  chep(x: O): O {
    if (x.k.k === 'cau-truc') return { k: x.k, v: Object.fromEntries(Object.entries(x.v as Record<string, O>).map(([t, c]) => [t, this.chep(c)])) };
    if (x.k.k === 'mang') return { k: x.k, v: (x.v as O[]).map((c) => this.chep(c)) };
    return { k: x.k, v: x.v };
  }
  hai(p: string, a: O, b: O, dong: number): O {
    const loi = (c: string): never => { throw new LoiMa(dong, c); };
    if (laChu(a.k) || laChu(b.k)) {
      const coString = a.k.k === 'String' || b.k.k === 'String';
      if (!coString) loi(p === '+' ? 'Không cộng thẳng chuỗi chữ được. Hãy viết String("…") + … cho phần đầu tiên.' : p === '==' || p === '!=' ? 'So sánh hai chuỗi const char* phải dùng strcmp(a, b) == 0, hoặc đổi sang String.' : `Phép ${p} không dùng được với chuỗi chữ.`);
      if (p === '+') return o('String', this.inRa(a, undefined, dong) + this.inRa(b, undefined, dong));
      if (!laChu(a.k) || !laChu(b.k)) loi('Không so sánh được chuỗi chữ với số. Hãy dùng .toInt() hoặc String(…) để đổi về cùng loại.');
      const x = this.chu(a), y = this.chu(b);
      const r = { '==': x === y, '!=': x !== y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y }[p];
      return r === undefined ? loi(`Phép ${p} không dùng được với chuỗi chữ.`) : o('bool', Number(r));
    }
    if (!laSo(a.k) || !laSo(b.k)) return loi(`Phép ${p} không dùng được giữa ${tenKieu(a.k)} và ${tenKieu(b.k)}.`);
    if (p === '<<' || p === '>>') { const k = this.nang(a.k.k); if (laThuc(a.k) || laThuc(b.k)) loi(`Phép ${p} chỉ dùng được với số nguyên.`); return o(k, this.cat(k, p === '<<' ? a.v * 2 ** b.v : Math.floor(a.v / 2 ** b.v))); }
    const k = this.chung(a.k.k, b.k.k), x = this.cat(k, a.v), y = this.cat(k, b.v), so = (n: number) => o(k, this.cat(k, n));
    switch (p) {
      case '+': return so(x + y); case '-': return so(x - y);
      case '*': return k === 'i32' ? o(k, Math.imul(x, y)) : k === 'u32' ? o(k, Math.imul(x, y) >>> 0) : so(x * y);
      case '/': if (laThuc({ k })) return so(x / y); if (!y) loi('Chương trình chia một số nguyên cho 0.'); return so(Math.trunc(x / y));
      case '%': if (laThuc({ k })) loi('Phép % chỉ dùng được với số nguyên. Với số thập phân hãy dùng fmod(a, b).'); if (!y) loi('Chương trình chia một số nguyên cho 0.'); return so(x % y);
      case '==': return o('bool', +(x === y)); case '!=': return o('bool', +(x !== y)); case '<': return o('bool', +(x < y)); case '>': return o('bool', +(x > y)); case '<=': return o('bool', +(x <= y)); case '>=': return o('bool', +(x >= y));
      case '&': case '|': case '^': {
        if (laThuc({ k })) loi(`Phép ${p} chỉ dùng được với số nguyên.`);
        const A = BigInt(x), B = BigInt(y); return so(Number(p === '&' ? A & B : p === '|' ? A | B : A ^ B));
      }
    }
    return loi(`M-Lab chưa hiểu phép ${p}.`);
  }
}

/** Kiểu printf của C: %d %u %ld %s %c %f %x %05d %.2f ... */
export function dinhDang(t: PhepTinh, mau: string, ts: O[], dong: number): string {
  let i = 0;
  return mau.replace(/%([-+ 0#]*)(\d*)(?:\.(\d+))?(?:hh|h|ll|l|z)?([diuxXcsfFeEgop%])/g, (_, co: string, rong: string, le: string | undefined, l: string) => {
    if (l === '%') return '%';
    const x = ts[i++]; if (!x) throw new LoiMa(dong, `Chuỗi định dạng có nhiều dấu % hơn số giá trị đưa vào.`);
    let s: string;
    if (l === 's') { if (!laChu(x.k)) throw new LoiMa(dong, '%s cần một chuỗi chữ.'); if (x.k.k === 'String') throw new LoiMa(dong, 'Với %s, hãy thêm .c_str() vào sau chuỗi String.'); s = t.chu(x); if (le) s = s.slice(0, +le); }
    else if (!laSo(x.k)) throw new LoiMa(dong, `%${l} cần một con số.`);
    else if (l === 'c') s = String.fromCharCode(x.v & 255);
    else if ('fFeEg'.includes(l)) { if (!t.esp) return '?'; if (!laThuc(x.k)) throw new LoiMa(dong, `%${l} cần số thập phân (float).`); s = !Number.isFinite(x.v) ? (Number.isNaN(x.v) ? 'nan' : 'inf') : l === 'g' ? String(+x.v.toPrecision(+(le ?? 6))) : /e/i.test(l) ? x.v.toExponential(+(le ?? 6)).replace(/e([+-])(\d)$/, 'e$10$2') : x.v.toFixed(+(le ?? 6)); if (co.includes('+') && x.v >= 0) s = `+${s}`; }
    else {
      if (laThuc(x.k)) throw new LoiMa(dong, `%${l} cần số nguyên, nhưng giá trị là số thập phân. ${t.esp ? 'Hãy dùng %f' : 'Hãy đổi bằng (int)'}.`);
      const n = 'uxXo'.includes(l) && x.v < 0 ? x.v + 2 ** (x.k.k === 'i32' || t.esp ? 32 : 16) : x.v;
      s = l === 'x' ? n.toString(16) : l === 'X' ? n.toString(16).toUpperCase() : l === 'o' ? n.toString(8) : String(n); if (co.includes('+') && n >= 0 && 'di'.includes(l)) s = `+${s}`;
    }
    const w = +rong || 0;
    if (co.includes('-')) return s.padEnd(w);
    if (co.includes('0') && l !== 's' && l !== 'c') { const d = /^[+-]/.exec(s)?.[0] ?? ''; return d + s.slice(d.length).padStart(w - d.length, '0'); }
    return s.padStart(w);
  });
}
