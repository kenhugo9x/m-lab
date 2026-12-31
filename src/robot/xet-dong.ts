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
/** Hộp đang rơi: bắt đầu từ độ cao nào và đã rơi được bao lâu. */
export type Roi = Record<string, { z: number; t: number }>;
export interface TrangThaiVat { cho: ChoVat; kep: Kep; roi?: Roi }
/** Gia tốc rơi tự do, mm/s². */
export const G = 9810;
export const VAT_TRONG: TrangThaiVat = { cho: {}, kep: {} };
export interface Khung { goc: Mon; mon: { m: Mon; so: Matrix4 }[]; cha?: { khung: number; so: Matrix4; dc: Diem; dn: Diem } }

export class XetDong {
  readonly khop: KhopDong[]; readonly khung: Khung[] = []; readonly cua = new Map<string, number>(); private theoCon = new Map<string, KhopDong>();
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
    return { goc: g, vat: cho === vat.cho && kep === vat.kep ? vat : { ...vat, cho, kep } };
  }

  /* ---------- Hộp rơi ---------- */
  /** Hộp hạ xuống `z` thì có vướng món nào bên dưới không. Chỉ tính chỗ vướng sâu thêm vì hạ xuống, ngón tay ép bên hông thì không đỡ được hộp. */
  private vuongDuoi(h: Mon, w: Map<string, Matrix4>, z: number): number {
    const nay = w.get(h.id)!, xuong = nay.clone(); xuong.elements[14] = z; const hop = vatCua(h).hop, a = hop.clone().applyMatrix4(xuong), quet = a.clone().union(hop.clone().applyMatrix4(nay)); let sau = 0;
    for (const k of this.mon) { if (k.id === h.id) continue; const wk = w.get(k.id)!; if (!vatCua(k).hop.clone().applyMatrix4(wk).intersectsBox(quet)) continue; const s = sauDoi(h, k, xuong, wk); if (s > 0.6 && s > sauDoi(h, k, nay, wk) + 0.3) sau = Math.max(sau, s); }
    return sau;
  }
  /** Cho các hộp không ai giữ rơi thẳng xuống trong `giay` giây: đã rơi t giây thì xuống được g·t²/2. Gặp mặt bàn, hộp khác hoặc món bên dưới thì nằm lại. */
  roi(goc: Goc, vat: TrangThaiVat, giay: number): TrangThaiVat {
    if (!this.hop.length) return vat;
    let { cho } = vat, roi = vat.roi ?? {}, doi = false; const w = this.theGioi(goc, cho), dayCu = new Map(this.hop.map((h) => [h.id, day(h, w.get(h.id)!)]));
    // Hộp ở dưới rơi trước để hộp trên không vướng nhầm
    for (const h of [...this.hop].sort((a, b) => dayCu.get(a.id)! - dayCu.get(b.id)!)) {
      const wh = w.get(h.id)!, z0 = wh.elements[14], cao = dayCu.get(h.id)!, dang = roi[h.id], thoi = () => { if (roi[h.id]) { const { [h.id]: _, ...con } = roi; roi = con; doi = true; } };
      if (vat.kep[h.id] || cao < 0.05) { thoi(); continue; }
      if (!dang && this.vuongDuoi(h, w, z0 - 1)) continue;
      const t = (dang?.t ?? 0) + giay, tu = dang?.z ?? z0, san = z0 - cao; let den = Math.max(san, tu - (G * t * t) / 2), z = z0, cham = den === san;
      while (z > den + 1e-6) { const s = Math.max(den, z - 1.5), v = this.vuongDuoi(h, w, s); if (v) { cham = true; den = z; let lo = s, sau = v; for (let i = 0; i < 6; i++) { const g = (lo + den) / 2, x = this.vuongDuoi(h, w, g); if (x) { lo = g; sau = x; } else den = g; } den = Math.min(z0, lo + sau); break; } z = s; }
      // Mặt trên của khối ngay dưới lệch chưa tới 0,65 mm thì đặt khít, không lún
      if (cham && den !== san) for (const k of this.mon) if (k !== h) { const wk = w.get(k.id)!; if (Math.abs(vatCua(k).hop.clone().applyMatrix4(wk).max.z - (den - z0 + cao)) < 60) for (const x of vatCua(k).vat) { const khit = x.hop.clone().applyMatrix4(wk.clone().multiply(x.m)).max.z + (z0 - cao); if (Math.abs(khit - den) < 0.65) { den = khit; break; } } }
      wh.elements[14] = den; const p = new Vector3(), q = new Quaternion(); wh.decompose(p, q, new Vector3());
      cho = { ...cho, [h.id]: { p: p.toArray(), q: [q.x, q.y, q.z, q.w] } }; doi = true;
      if (cham) thoi(); else roi = { ...roi, [h.id]: { z: tu, t } };
    }
    return doi ? { ...vat, cho, roi } : vat;
  }
  /** Hộp đang nằm trên một trong các món này. */
  hopTren(ids: Set<string>, w: Map<string, Matrix4>): Mon[] { return this.hop.filter((h) => !ids.has(h.id) && day(h, w.get(h.id)!) > 0.05 && this.mon.some((k) => { if (!ids.has(k.id)) return false; const a = w.get(h.id)!, b = a.clone(), wk = w.get(k.id)!; b.elements[14] -= 1; if (!vatCua(h).hop.clone().applyMatrix4(b).intersectsBox(vatCua(k).hop.clone().applyMatrix4(wk))) return false; const s = sauDoi(h, k, b, wk); return s > 0.6 && s > sauDoi(h, k, a, wk) + 0.3; })); }
  /** Nhóm món đang đi có đụng món nào ngoài nhóm không. */
  chamNgoai(ids: Set<string>, w: Map<string, Matrix4>): Cham[] {
    const kq: Cham[] = [], hop = (m: Mon) => vatCua(m).hop.clone().applyMatrix4(w.get(m.id)!).expandByScalar(-0.3), trong = this.mon.filter((m) => ids.has(m.id)).map((m) => ({ m, h: hop(m) })), tong = trong.reduce((b, x) => b.union(x.h), new Box3());
    for (const n of this.mon) { if (ids.has(n.id)) continue; const h = hop(n); if (!h.intersectsBox(tong)) continue; for (const x of trong) if (x.h.intersectsBox(h)) { const s = sauDoi(x.m, n, w.get(x.m.id)!, w.get(n.id)!); if (s > 0.6) kq.push({ a: x.m.id, b: n.id, sau: Math.round(s * 10) / 10 }); } }
    return kq;
  }
  get coHop() { return this.hop.length > 0; }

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
