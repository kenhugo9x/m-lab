import type { Chay } from '../thong-dich';
import { PhepTinh, laChu, laSo, o, sangByte, tenKieu, type O } from './gia-tri';
import { kiem, type Loi } from './kiem';
import { phanTich, type Bieu, type BienKhai, type ChuongTrinhCpp, type Ham, type Kieu, type Lenh } from './phan-tich';
import { LoiMa, tachTu } from './tach-tu';
import { CACH, HAM, TAO, hangSo, type Canh, type Gen } from './thu-vien';

export interface BienDich { ct: ChuongTrinhCpp | null; loi: Loi[]; nhac: Loi[] }
/** Đọc hiểu và soát mã. Có lỗi thì trả về danh sách lỗi kèm số dòng, không chạy. */
export function bienDich(ma: string, bo: string): BienDich {
  try { const { tu, thuVien } = tachTu(ma, bo), ct = phanTich(tu, bo, thuVien), k = kiem(ct, bo); return { ct: k.loi.length ? null : ct, ...k }; }
  catch (e) { if (e instanceof LoiMa) return { ct: null, loi: [{ dong: e.dong, chu: e.message }], nhac: [] }; throw e; }
}
export { LoiMa };

type TinHieu = 'thoat' | 'tiep' | { tra: O | null } | undefined;
const RONG: O = { k: { k: 'void' }, v: null };
const SAU_NHAT = 100;

/** Chạy từng câu lệnh của mã C++ đã soát xong. */
export function* chayMa(ct: ChuongTrinhCpp, bo: string): Chay {
  const t = new PhepTinh(bo === 'esp32'), goc = new Map<string, O>(Object.entries(hangSo(bo, ct.thuVien))), nha = new Map<string, Ham[]>(), tinh = new Map<BienKhai, O>();
  for (const h of ct.ham) if (h.than) nha.set(h.ten, [...(nha.get(h.ten) ?? []), h]);
  let tam: Map<string, O>[] = [goc], sau = 0, tongO = 0;
  const RAM = t.esp ? 300_000 : 2048;
  const c: Canh = { t, wifi: false, bt: { mo: false, cho: 1000 }, bo, dong: 1, chan: new Map(), muc: new Map(), pwm: new Map(), servo: new Set(), i2c: null, tone: null, serial: { mo: false, cho: 1000 }, *goi(h, ts) { return h.v.ten ? yield* goiHam(h.v.ten, ts, c.dong) : yield* than(h.v.ts, h.v.than, ts, c.dong, h.v.tam); } };
  const loi = (dong: number, chu: string): never => { throw new LoiMa(dong, chu); };
  const tim = (n: string, dong: number): O => { for (let i = tam.length - 1; i >= 0; i--) { const x = tam[i].get(n); if (x) return x; } return nha.has(n) ? { k: { k: 'ham' }, v: { ten: n } } : loi(dong, `Chưa khai báo “${n}”.`); };
  const nhieuO = (n: number, dong: number) => { tongO = Math.max(tongO, n); if (n > RAM) loi(dong, `Mảng này cần ${n} byte, nhưng ${t.esp ? 'ESP32' : 'Arduino Uno'} chỉ có ${RAM} byte bộ nhớ.`); };

  function macDinh(k: Kieu, dong: number): O {
    if (k.k === 'mang') { const n = k.n ?? 0; nhieuO(t.co(k), dong); return { k, v: Array.from({ length: n }, () => macDinh(k.con, dong)) }; }
    if (k.k === 'cau-truc') return { k, v: Object.fromEntries(ct.cauTruc.get(k.ten)!.o.map((f) => [f.ten, null])) };
    if (k.k === 'lop' && TAO[k.ten]?.n[0] === 0) return { k, v: TAO[k.ten].tao(c, []) };
    return { k, v: laSo(k) ? 0 : k.k === 'String' || k.k === 'cstr' ? '' : null };
  }
  /** Ô nhớ mới có đủ giá trị ban đầu của struct bên trong */
  function* moi(k: Kieu, dong: number): Gen<O> {
    const x = macDinh(k, dong);
    if (k.k === 'cau-truc') for (const f of ct.cauTruc.get(k.ten)!.o) x.v[f.ten] = yield* taoO(f);
    else if (k.k === 'mang' && (k.con.k === 'cau-truc' || k.con.k === 'mang')) for (let i = 0; i < x.v.length; i++) x.v[i] = yield* moi(k.con, dong);
    return x;
  }
  function* tuDs(k: Kieu, d: Bieu): Gen<O> {
    if (d.t !== 'ds') { const x = yield* bt(d); if (k.k === 'mang' && k.con.k === 'char' && laChu(x.k)) return yield* chuVaoMang(k, t.chu(x), d.dong); return t.doi(k, x, d.dong); }
    if (k.k === 'mang') {
      if (k.con.k === 'char' && d.ds.length === 1 && d.ds[0].t === 'chu') return yield* chuVaoMang(k, sangByte(d.ds[0].chu), d.dong);
      const n = k.n ?? d.ds.length; if (d.ds.length > n) loi(d.dong, `Mảng có ${n} ô nhưng bạn đưa ${d.ds.length} giá trị.`);
      const x = yield* moi({ ...k, n }, d.dong); for (let i = 0; i < d.ds.length; i++) x.v[i] = yield* tuDs(k.con, d.ds[i]); return x;
    }
    if (k.k === 'cau-truc') { const f = ct.cauTruc.get(k.ten)!.o, x = yield* moi(k, d.dong); if (d.ds.length > f.length) loi(d.dong, `struct ${k.ten} chỉ có ${f.length} phần tử.`); for (let i = 0; i < d.ds.length; i++) x.v[f[i].ten] = yield* tuDs(x.v[f[i].ten].k, d.ds[i]); return x; }
    return d.ds[0] ? yield* tuDs(k, d.ds[0]) : macDinh(k, d.dong);
  }
  function* chuVaoMang(k: Extract<Kieu, { k: 'mang' }>, s: string, dong: number): Gen<O> {
    const n = k.n ?? s.length + 1; if (s.length + 1 > n) loi(dong, `Mảng char có ${n} ô, không đủ chứa ${s.length} ký tự và ô kết thúc.`);
    const x = macDinh({ ...k, n }, dong); for (let i = 0; i < s.length; i++) x.v[i].v = t.cat('char', s.charCodeAt(i)); return x;
  }
  function* taoO(b: BienKhai): Gen<O> {
    let k = b.kieu;
    if (b.thamChieu && b.dau) return yield* bt(b.dau);
    for (let i = b.mang.length - 1; i >= 0; i--) { let n: number | null = null; if (b.mang[i]) { const x = yield* bt(b.mang[i]!); n = x.v; if (!laSo(x.k) || !Number.isInteger(n) || n! < 1) loi(b.dong, `Kích thước mảng “${b.ten}” phải là số nguyên từ 1 trở lên.`); } k = { k: 'mang', con: k, n }; }
    if (k.k === 'lop') { const f = TAO[k.ten]; const ts: O[] = []; for (const x of b.dungTao ?? []) ts.push(yield* bt(x)); c.dong = b.dong; if (f) return { k, v: f.tao(c, ts) }; }
    if (b.dungTao) return yield* ep(k, b.dungTao, b.dong);
    return b.dau ? yield* tuDs(k, b.dau) : yield* moi(k, b.dong);
  }
  function* ep(k: Kieu, a: Bieu[], dong: number): Gen<O> {
    if (!a.length) return macDinh(k, dong);
    const x = yield* bt(a[0]);
    if (k.k === 'void') return RONG;
    if (k.k === 'String') { const s = a[1] ? yield* bt(a[1]) : null; return o('String', t.inRa(x, s?.v, dong)); }
    return t.doi(k, x, dong);
  }

  function* bt(b: Bieu): Gen<O> {
    switch (b.t) {
      case 'so': return { k: b.kieu, v: t.cat(b.kieu.k as 'i32', b.so) };
      case 'chu': return o('cstr', sangByte(b.chu));
      case 'ten': return tim(b.ten, b.dong);
      case 'hai': {
        if (b.p === ',') { yield* bt(b.a); return yield* bt(b.b); }
        const x = yield* bt(b.a);
        if (b.p === '&&' || b.p === '||') { const v = dung(x, b.dong); return o('bool', +(b.p === '&&' ? v && dung(yield* bt(b.b), b.dong) : v || dung(yield* bt(b.b), b.dong))); }
        const giu = laSo(x.k) ? { k: x.k, v: x.v } : x; return gioiHan(t.hai(b.p, giu, yield* bt(b.b), b.dong), b.dong);
      }
      case 'gan': {
        if (b.b.t === 'ds') { const x = yield* bt(b.a); x.v = (yield* tuDs(x.k, b.b)).v; return x; }
        const y = yield* bt(b.b), x = yield* bt(b.a), m = b.p ? gioiHan(x.k.k === 'String' && b.p === '+' ? o('String', x.v + t.inRa(y, undefined, b.dong)) : t.hai(b.p, x, y, b.dong), b.dong) : y;
        x.v = t.doi(x.k, m, b.dong).v; return x;
      }
      case 'mot': {
        const x = yield* bt(b.a); if (b.p === '!') return o('bool', +!dung(x, b.dong));
        if (!laSo(x.k)) return loi(b.dong, `Dấu ${b.p} không dùng được với ${tenKieu(x.k)}.`); const k = t.nang(x.k.k);
        return o(k, b.p === '-' ? t.cat(k, -x.v) : b.p === '~' ? t.cat(k, -x.v - 1) : x.v);
      }
      case 'tang': { const x = yield* bt(b.a); if (!laSo(x.k)) return loi(b.dong, `Dấu ${b.p} chỉ dùng được với số.`); const cu = { k: x.k, v: x.v }; x.v = t.cat(x.k.k, x.v + (b.p === '++' ? 1 : -1)); return b.truoc ? x : cu; }
      case 'ba': return dung(yield* bt(b.a), b.dong) ? yield* bt(b.b) : yield* bt(b.c);
      case 'chi-so': {
        const x = yield* bt(b.a), i = (yield* bt(b.i)).v as number;
        if (x.k.k === 'mang') return (x.v as O[])[i] ?? loi(b.dong, `Số thứ tự ${i} nằm ngoài mảng. Mảng có ${x.v.length} phần tử, đánh số từ 0 đến ${x.v.length - 1}.`);
        const g = x; // ký tự trong chuỗi
        return { k: { k: 'char' }, get v() { return t.cat('char', String(g.v).charCodeAt(i) || 0); }, set v(n: number) { if (i >= 0 && i < g.v.length) g.v = g.v.slice(0, i) + String.fromCharCode(n & 255) + g.v.slice(i + 1); } };
      }
      case 'thuoc': { const x = yield* bt(b.a); return x.k.k === 'cau-truc' ? x.v[b.ten] : loi(b.dong, `${tenKieu(x.k)} không có phần tử “${b.ten}”.`); }
      case 'ep': return yield* ep(b.kieu, b.a, b.dong);
      case 'co': return o(t.UINT, t.co(b.kieu ?? (yield* bt(b.a!)).k));
      case 'ham-tai-cho': return { k: { k: 'ham' }, v: { ts: b.ts, than: b.than, tam: [...tam] } };
      case 'ds': return loi(b.dong, 'Danh sách { } chỉ dùng được khi khai báo mảng hoặc struct.');
      case 'goi': {
        const h = b.ham;
        if (h.t === 'thuoc') {
          const x = yield* bt(h.a), lop = x.k.k === 'lop' ? x.k.ten : x.k.k, m = CACH[lop] && Object.hasOwn(CACH[lop], h.ten) ? CACH[lop][h.ten] : loi(b.dong, `${tenKieu(x.k)} không có lệnh .${h.ten}().`);
          const ts: O[] = []; for (const a of b.ts) ts.push(yield* bt(a));
          if (ts.length < m.n[0] || ts.length > m.n[1]) loi(b.dong, `Lệnh .${h.ten}() nhận sai số giá trị. Cách viết: .${m.mau}`);
          c.dong = b.dong; const r = m.chay(c, x, ts); return 'next' in r ? yield* r : r;
        }
        const ts: O[] = []; for (const a of b.ts) ts.push(yield* bt(a));
        if (h.t === 'ten') { if (nha.has(h.ten)) return yield* goiHam(h.ten, ts, b.dong); c.dong = b.dong; if (!tam.some((m) => m.has(h.ten)) && HAM[h.ten]) { const r = HAM[h.ten].chay(c, ts); return 'next' in r ? yield* r : r; } }
        const f = yield* bt(h); return f.k.k === 'ham' ? yield* c.goi(f, ts) : loi(b.dong, 'Đây không phải là hàm nên không gọi được.');
      }
    }
  }
  const dung = (x: O, dong: number): boolean => (laSo(x.k) ? !!x.v || Number.isNaN(x.v) : x.k.k === 'cstr' || x.k.k === 'mang' ? true : x.k.k === 'lop' ? true : loi(dong, `Điều kiện phải là đúng/sai hoặc con số, không phải ${tenKieu(x.k)}.`));
  const gioiHan = (x: O, dong: number) => { if (x.k.k === 'String' && x.v.length > (t.esp ? 100_000 : 1500)) loi(dong, 'Chuỗi String dài quá, bo mạch hết bộ nhớ.'); return x; };
  function* goiHam(ten: string, ts: O[], dong: number): Gen<O> {
    const ds = nha.get(ten)!.filter((x) => ts.length <= x.ts.length && ts.length >= x.ts.filter((p) => !p.dau).length);
    const h = ds.find((x) => ts.every((a, i) => a.k.k === x.ts[i].kieu.k)) ?? ds.find((x) => ts.every((a, i) => laSo(a.k) === laSo(x.ts[i].kieu))) ?? ds[0] ?? loi(dong, `Gọi hàm ${ten}() sai số giá trị.`);
    const r = yield* than(h.ts, h.than!, ts, dong, [goc]);
    return h.tra.k === 'void' ? RONG : r === RONG ? macDinh(h.tra, dong) : t.doi(h.tra, r, h.dong);
  }
  function* than(pt: BienKhai[], ds: Lenh[], ts: O[], dong: number, nen: Map<string, O>[]): Gen<O> {
    if (++sau > SAU_NHAT) loi(dong, 'Hàm gọi lồng nhau quá sâu, bo mạch hết bộ nhớ. Kiểm tra hàm có tự gọi lại chính nó mãi không.');
    const cu = tam, m = new Map<string, O>();
    for (let i = 0; i < pt.length; i++) {
      const p = pt[i], a = ts[i] ?? (yield* bt(p.dau!));
      m.set(p.ten, p.mang.length ? (a.k.k === 'mang' ? { k: { ...a.k, n: a.k.n }, v: a.v } : loi(dong, `Tham số “${p.ten}” cần một mảng.`)) : p.thamChieu && a.k.k === p.kieu.k ? a : t.doi(p.kieu, a, dong));
    }
    tam = [...nen, m];
    const r = yield* khoi(ds); tam = cu; sau--;
    return typeof r === 'object' && r.tra ? r.tra : RONG;
  }
  function* khoi(ds: Lenh[]): Gen<TinHieu> { for (const l of ds) { const r = yield* lam(l); if (r) return r; } }
  function* trong(f: () => Gen<TinHieu>): Gen<TinHieu> { tam.push(new Map()); const r = yield* f(); tam.pop(); return r; }
  function* lam(l: Lenh): Gen<TinHieu> {
    yield { nhip: true };
    switch (l.t) {
      case 'khai': for (const b of l.ds) { const m = tam[tam.length - 1]; if (l.tinh && tam[0] === goc && tam.length > 1) { if (!tinh.has(b)) tinh.set(b, yield* taoO(b)); m.set(b.ten, tinh.get(b)!); } else m.set(b.ten, yield* taoO(b)); } return;
      case 'bieu': yield* bt(l.a); return;
      case 'neu': return dung(yield* bt(l.a), l.dong) ? yield* lam(l.b) : l.c ? yield* lam(l.c) : undefined;
      case 'khi': while (dung(yield* bt(l.a), l.dong)) { yield { nhip: true }; const r = yield* lam(l.b); if (r === 'thoat') break; if (typeof r === 'object') return r; } return;
      case 'lam-khi': do { const r = yield* lam(l.b); if (r === 'thoat') break; if (typeof r === 'object') return r; } while (dung(yield* bt(l.a), l.dong)); return;
      case 'for': return yield* trong(function* () {
        if (l.dau) yield* lam(l.dau);
        while (!l.a || dung(yield* bt(l.a), l.dong)) { yield { nhip: true }; const r = yield* lam(l.b); if (r === 'thoat') break; if (typeof r === 'object') return r; if (l.sau) yield* bt(l.sau); }
        return undefined;
      });
      case 'for-trong': {
        const x = yield* bt(l.a);
        for (const e of x.v as O[]) { const r = yield* trong(function* () { tam[tam.length - 1].set(l.bien.ten, l.bien.thamChieu ? e : t.doi(l.bien.kieu, e, l.dong)); return yield* lam(l.b); }); if (r === 'thoat') break; if (typeof r === 'object') return r; }
        return;
      }
      case 'khoi': return yield* trong(() => khoi(l.ds));
      case 'tra': return { tra: l.a ? tachRa(yield* bt(l.a)) : null };
      case 'thoat': return 'thoat'; case 'tiep': return 'tiep'; case 'rong': return;
      case 'chon': {
        const x = yield* bt(l.a); let i = -1;
        for (let j = 0; j < l.ds.length && i < 0; j++) { const y = l.ds[j]; if (!('t' in y) && y.a && t.hai('==', x, yield* bt(y.a), y.dong).v) i = j; }
        if (i < 0) i = l.ds.findIndex((y) => !('t' in y) && !y.a); if (i < 0) return;
        const r = yield* trong(function* () { for (const y of l.ds.slice(i)) if ('t' in y) { const s = yield* lam(y); if (s) return s; } return undefined; });
        return r === 'thoat' ? undefined : r;
      }
    }
  }
  const tachRa = (x: O): O => ({ k: x.k, v: x.v });

  for (const [n, x] of ct.hang) goc.set(n, typeof x === 'number' ? o(t.INT, x) : t.doi({ k: t.INT }, yield* bt(x), 1));
  for (const l of ct.toanCuc) yield* lam(l);
  yield* goiHam('setup', [], 1);
  while (true) { yield { nhip: true }; yield* goiHam('loop', [], 1); }
}
