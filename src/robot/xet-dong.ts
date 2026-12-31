import { Box3, Matrix4, Quaternion, Vector3 } from 'three';
import { dsKhop, trongHan, type ChoVat, type KhopDong } from './dieu-khien';
import type { Diem, Goc, Mon } from './kieu';
import { maTranGan, maTranRieng, timDiem } from './lap-rap';
import { sauDoi, vatCua, type Cham } from './va-cham';

/* Xét robot trong lúc khớp đang quay. Món gắn cứng với nhau thành một khối nên chỉ phải tính lại chỗ của vài khối, và chỉ xét các cặp thuộc hai khối khác nhau. */
export const BAN = 'mat-ban';
/** Mỗi lần xét, khớp đi không quá 3 độ (tay gắp, khớp trượt: 1 mm). */
export const BUOC_XET = 3;
export const soBuocXet = (ds: KhopDong[], tu: Goc, den: Goc) => { let n = 0; for (const k of ds) if (den[k.id] !== undefined) { let d = Math.abs(den[k.id] - (tu[k.id] ?? k.gt)); if (k.kieu === 'gap' || k.kieu === 'truot') d *= BUOC_XET; if (k.kieu !== 'quay') n = Math.max(n, d); } return Math.max(1, Math.ceil(n / BUOC_XET - 1e-6)); };

/** Hộp nào đang bị kẹp bởi tay gắp nào, và chỗ của hộp so với tay gắp. */
export type Kep = Record<string, { tay: string; so: Matrix4 }>;
export interface TrangThaiVat { cho: ChoVat; kep: Kep }
export const VAT_TRONG: TrangThaiVat = { cho: {}, kep: {} };
interface Khung { goc: Mon; mon: { m: Mon; so: Matrix4 }[]; cha?: { khung: number; so: Matrix4; dc: Diem; dn: Diem } }

export class XetDong {
  readonly khop: KhopDong[]; private khung: Khung[] = []; private cua = new Map<string, number>(); private theoCon = new Map<string, KhopDong>();
  private tay: Mon[]; private hop: Mon[]; private nen: Map<string, number> | null = null; private nenBan = new Map<string, number>(); private ktMo = new Map<string, Mon>();
  constructor(readonly mon: Mon[], private tuDau: Goc = {}, private vatDau: TrangThaiVat = VAT_TRONG) {
    this.khop = dsKhop(mon); this.khop.forEach((k) => k.kieu !== 'gap' && this.theoCon.set(k.con, k));
    this.tay = mon.filter((m) => m.loai === 'tay-gap'); this.hop = mon.filter((m) => m.loai === 'hop-gap');
    const bang = new Map(mon.map((m) => [m.id, m])), con = new Map<string, Mon[]>();
    for (const m of mon) if (m.gan) con.set(m.gan.cha, [...(con.get(m.gan.cha) ?? []), m]);
    const mo = (m: Mon, so: Matrix4, i: number) => {
      this.khung[i].mon.push({ m, so }); this.cua.set(m.id, i);
      for (const c of con.get(m.id) ?? []) {
        const dc = timDiem(m, c.gan!.diemCha), dn = timDiem(c, c.gan!.diemCon); if (!dc || !dn) continue;
        if (this.theoCon.has(c.id)) { this.khung.push({ goc: c, mon: [], cha: { khung: i, so, dc, dn } }); mo(c, new Matrix4(), this.khung.length - 1); }
        else mo(c, so.clone().multiply(maTranGan(dc, dn, c.gan!)), i);
      }
    };
    for (const m of mon) if (!m.gan || !bang.has(m.gan.cha)) { this.khung.push({ goc: m, mon: [] }); mo(m, new Matrix4(), this.khung.length - 1); }
  }
  /** Chỗ nào vốn đã xuyên nhau trước khi chạy thì không tính là va chạm mới, trừ khi lún sâu hơn. */
  private layNen() { const nen = new Map<string, number>(); for (const c of this.xet(this.tuDau, this.vatDau, this.theGioi(this.tuDau, this.vatDau.cho))) (c.b === BAN ? this.nenBan : nen).set(c.b === BAN ? c.a : `${c.a}|${c.b}`, c.sau); this.nen = nen; }
  private gt = (k: KhopDong, goc: Goc) => trongHan(k, goc[k.id] ?? k.gt);
  theGioi(goc: Goc, vat: ChoVat = {}): Map<string, Matrix4> {
    const kq = new Map<string, Matrix4>(), w: Matrix4[] = [];
    this.khung.forEach((f, i) => {
      if (f.cha) { const k = this.theoCon.get(f.goc.id)!, g = f.goc.gan!; w[i] = w[f.cha.khung].clone().multiply(f.cha.so).multiply(maTranGan(f.cha.dc, f.cha.dn, { ...g, khop: { ...g.khop, gt: this.gt(k, goc) } })); }
      else w[i] = maTranRieng(vat[f.goc.id] ? { ...f.goc, ...vat[f.goc.id] } : f.goc);
      for (const { m, so } of f.mon) kq.set(m.id, w[i].clone().multiply(so));
    });
    return kq;
  }

  /* ---------- Hộp và tay gắp ---------- */
  /** Hai ngón chạm hai bên hộp thì giữ hộp, mở ra thì hộp ở nguyên chỗ. Trả về góc thật của tay gắp (không khép quá bề ngang hộp) và chỗ mới của hộp. */
  gap(goc: Goc, vat: TrangThaiVat, w = this.theGioi(goc, vat.cho)): { goc: Goc; vat: TrangThaiVat } {
    if (!this.tay.length || !this.hop.length) return { goc, vat };
    let g = goc, cho = vat.cho, kep = vat.kep;
    const datCho = (h: Mon, m: Matrix4) => { const p = new Vector3(), q = new Quaternion(); m.decompose(p, q, new Vector3()); cho = { ...cho, [h.id]: { p: p.toArray(), q: [q.x, q.y, q.z, q.w] } }; };
    for (const t of this.tay) {
      const k = this.khop.find((x) => x.kieu === 'gap' && x.id === t.id)!, wt = w.get(t.id)!;
      for (const h of this.hop) {
        const dang = kep[h.id]; if (dang && dang.tay !== t.id) continue;
        const so = dang ? dang.so : wt.clone().invert().multiply(maTranRieng({ ...h, ...cho[h.id] }));
        const x = giuaNgon(t, h, so); if (!x) continue;
        const mo = this.gt(k, g);
        if (mo <= x.be + 0.01) { g = { ...g, [k.id]: x.be }; if (!dang) { x.so.elements[13] -= x.lech; kep = { ...kep, [h.id]: { tay: t.id, so: x.so } }; } datCho(h, wt.clone().multiply(kep[h.id].so)); break; }
        if (dang) { const { [h.id]: _, ...con } = kep; kep = con; datCho(h, wt.clone().multiply(so)); }
        else { const thua = x.be / 2 + Math.abs(x.lech) - mo / 2; if (thua > 0) { x.so.elements[13] -= Math.sign(x.lech) * thua; datCho(h, wt.clone().multiply(x.so)); } }
      }
    }
    return { goc: g, vat: cho === vat.cho && kep === vat.kep ? vat : { cho, kep } };
  }

  /* ---------- Va chạm ---------- */
  private xet(goc: Goc, vat: TrangThaiVat, w: Map<string, Matrix4>): Cham[] {
    const kq: Cham[] = [], hopK: Box3[] = [], ds = this.khung.map((f) => {
      const hk = new Box3(), r = f.mon.map(({ m }) => {
        let x = m; if (m.loai === 'tay-gap') { const mo = Math.round(this.gt(this.khop.find((k) => k.id === m.id && k.kieu === 'gap')!, goc) * 2) / 2, kh = `${m.id}|${mo}`; x = this.ktMo.get(kh) ?? { ...m, kt: { ...m.kt, mo } }; this.ktMo.set(kh, x); }
        const wm = w.get(m.id)!, h = vatCua(x).hop.clone().applyMatrix4(wm).expandByScalar(-0.3); hk.union(h); return { m: x, w: wm, h };
      }); hopK.push(hk); return r;
    });
    const them = (a: (typeof ds)[0][0], b: (typeof ds)[0][0]) => {
      if (!a.h.intersectsBox(b.h)) return;
      const vatA = a.m.loai === 'hop-gap', vatB = b.m.loai === 'hop-gap', hop = vatA ? a : b, kia = vatA ? b : a;
      if ((vatA || vatB) && vat.kep[hop.m.id] && kia.m.loai === 'tay-gap' && vat.kep[hop.m.id].tay === kia.m.id) return;
      const [p, q] = a.m.id < b.m.id ? [a, b] : [b, a], sau = sauDoi(p.m, q.m, p.w, q.w); if (sau <= ((vatA || vatB) && kia.m.loai === 'tay-gap' ? 1.5 : 0)) return;
      if (sau > (this.nen?.get(`${p.m.id}|${q.m.id}`) ?? -1) + 0.6) kq.push({ a: p.m.id, b: q.m.id, sau: Math.round(sau * 10) / 10 });
    };
    for (let i = 0; i < ds.length; i++) {
      for (let j = i + 1; j < ds.length; j++) if (hopK[i].intersectsBox(hopK[j])) for (const a of ds[i]) if (a.h.intersectsBox(hopK[j])) for (const b of ds[j]) them(a, b);
      // Hai ngón trượt bên trong tay gắp nên phải xét với cả những món gắn cứng với nó
      const t = ds[i].filter((x) => x.m.loai === 'tay-gap'); for (const a of t) for (const b of ds[i]) if (b !== a) them(a, b);
      if (hopK[i].min.z < -0.9) for (const a of ds[i]) if (a.h.min.z < -0.9) { const z = day(a.m, a.w); if (z < -0.6 - (this.nenBan.get(a.m.id) ?? 0)) kq.push({ a: a.m.id, b: BAN, sau: Math.round(-z * 10) / 10 }); }
    }
    return kq.sort((x, y) => y.sau - x.sau);
  }
  cham(goc: Goc, vat: TrangThaiVat) { if (!this.nen) this.layNen(); return this.xet(goc, vat, this.theGioi(goc, vat.cho)); }
}
/** Điểm thấp nhất của món, xét theo góc của từng khối. */
function day(m: Mon, w: Matrix4): number {
  let z = Infinity; const v = new Vector3();
  for (const x of vatCua(m).vat) { const t = w.clone().multiply(x.m); if (x.k.k === 'bi') { z = Math.min(z, v.set(0, 0, 0).applyMatrix4(t).z - x.k.d / 2); continue; } for (let i = 0; i < 8; i++) z = Math.min(z, v.set(i & 1 ? x.hop.max.x : x.hop.min.x, i & 2 ? x.hop.max.y : x.hop.min.y, i & 4 ? x.hop.max.z : x.hop.min.z).applyMatrix4(t).z); }
  return z;
}
/** Hộp có nằm lọt giữa hai ngón không: hai mặt bên song song với ngón, và ngón chạm vào phần giữa hộp. */
function giuaNgon(t: Mon, h: Mon, so: Matrix4): { be: number; lech: number; so: Matrix4 } | null {
  const e = so.elements, c = [Number(h.kt.dai), Number(h.kt.rong), Number(h.kt.cao)], tam = new Vector3(0, 0, c[2] / 2).applyMatrix4(so);
  const truc = [0, 1, 2].find((i) => Math.abs(e[i * 4 + 1]) > 0.985); if (truc === undefined) return null; // nghiêng quá 10 độ thì ngón không áp vào được
  const lan = (o: number) => [0, 1, 2].reduce((s, i) => s + (i === truc ? 0 : Math.abs(e[i * 4 + o]) * c[i]), 0) / 2, dai = Number(t.kt.dai), be = c[truc];
  const chungX = Math.min(16 + dai, tam.x + lan(0)) - Math.max(16, tam.x - lan(0)), chungZ = Math.min(15, tam.z + lan(2)) - Math.max(6, tam.z - lan(2));
  if (chungX < 4 || chungZ < 3 || Math.abs(tam.y) + be / 2 > Number(t.kt.moMax) / 2 + 0.5) return null;
  return { be, lech: tam.y, so: so.clone() };
}
