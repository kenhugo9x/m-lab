import { Box3, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { BK, timLoai } from './danh-muc';
import { khoaHinh, maTranDong } from './hinh';
import type { Khoi, KT, Mon } from './kieu';
import { diemCua, theGioi } from './lap-rap';

/* Tìm chỗ hai món xuyên vào nhau. Mỗi món là vài khối đơn giản, nên tính được chính xác một điểm nằm sâu bao nhiêu trong khối,
   kể cả lỗ khoét. Đây là phép xét hình đứng yên, không phải mô phỏng va đập. */
const DO = Math.PI / 180, NAM = 0.3, MOT = new Vector3(1, 1, 1);
export interface Vat { k: Khoi; m: Matrix4; nguoc: Matrix4; hop: Box3 }
export interface Cham { a: string; b: string; sau: number }

/** Khoảng cách từ điểm tới mặt khối: âm là ở trong. */
function xa(k: Khoi, x: number, y: number, z: number): number {
  if (k.k === 'bi') return Math.hypot(x, y, z) - k.d / 2;
  if (k.k === 'hop') return Math.max(Math.abs(x) - k.s[0] / 2, Math.abs(y) - k.s[1] / 2, -z, z - k.s[2]);
  if (k.k === 'tru') { const t = Math.min(1, Math.max(0, z / k.h)), r = ((k.d + ((k.d2 ?? k.d) - k.d) * t) / 2) * (k.canh && k.canh < 8 ? Math.cos(Math.PI / k.canh) : 1); return Math.max(Math.hypot(x, y) - r, -z, z - k.h); }
  const [d, r, day] = k.s; let kq: number;
  if (k.tron) kq = Math.hypot(x, y) - d / 2;
  else { const b = Math.max(0, Math.min(k.bo ?? 0, d / 2 - 0.05, r / 2 - 0.05)), u = Math.abs(x) - d / 2 + b, v = Math.abs(y) - r / 2 + b; kq = u > 0 && v > 0 ? Math.hypot(u, v) - b : Math.max(u, v) - b; }
  kq = Math.max(kq, -z, z - day);
  for (const [lx, ly, ld] of k.lo ?? []) kq = Math.max(kq, ld / 2 - Math.hypot(x - lx, y - ly));
  for (const [lx, ly, a, c] of k.khe ?? []) kq = Math.max(kq, Math.min(a / 2 - Math.abs(x - lx), c / 2 - Math.abs(y - ly)));
  return kq;
}
const hopKhoi = (k: Khoi): Box3 => {
  if (k.k === 'bi') return new Box3(new Vector3(-k.d / 2, -k.d / 2, -k.d / 2), new Vector3(k.d / 2, k.d / 2, k.d / 2));
  const [a, b, c] = k.k === 'tru' ? [Math.max(k.d, k.d2 ?? 0), Math.max(k.d, k.d2 ?? 0), k.h] : k.s; return new Box3(new Vector3(-a / 2, -b / 2, 0), new Vector3(a / 2, b / 2, c));
};
const khoVat = new Map<string, { vat: Vat[]; hop: Box3 }>();
const khoaVat = (m: Pick<Mon, 'loai' | 'kt'>) => `${khoaHinh(m.loai, m.kt)}|${timLoai(m.loai)!.dong ? m.kt.mo : ''}`;
/** Các khối đặc của một món, kể cả phần cử động. */
export function vatCua(m: { loai: string; kt: KT }) {
  const khoa = khoaVat(m); let v = khoVat.get(khoa); if (v) return v;
  const l = timLoai(m.loai)!, vat: Vat[] = [], hop = new Box3();
  const them = (k: Khoi, ngoai?: Matrix4) => {
    if (k.mem) return;
    const mt = new Matrix4().compose(new Vector3(...(k.p ?? [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(k.r ?? [0, 0, 0]).map((g) => g * DO) as [number, number, number], 'ZYX')), MOT); if (ngoai) mt.premultiply(ngoai);
    const h = hopKhoi(k); vat.push({ k, m: mt, nguoc: mt.clone().invert(), hop: h }); hop.union(h.clone().applyMatrix4(mt));
  };
  l.hinh(m.kt).forEach((k) => them(k)); l.dong?.(m.kt).forEach((p) => { const n = maTranDong(p); p.hinh.forEach((k) => them(k, n)); });
  v = { vat, hop }; if (khoVat.size > 400) khoVat.delete(khoVat.keys().next().value!); khoVat.set(khoa, v); return v;
}

const khoDiem = new WeakMap<KT, ReturnType<typeof diemCua>>();
/** Điểm nối của một món, tính một lần cho mỗi bộ kích thước. */
const diemNho = (m: Mon) => { let d = khoDiem.get(m.kt); if (!d) khoDiem.set(m.kt, (d = diemCua(m))); return d; };
interface Ong { p: Vector3; n: Vector3; r: number }
/** Chỗ vốn phải lồng vào nhau: vít nằm trong lỗ, đai ốc quanh ren, trục trong lỗ trục. */
function choLong(a: Mon, b: Mon, wa: Matrix4, wb: Matrix4): Ong[] {
  const kq: Ong[] = [], da = diemNho(a), db = diemNho(b), wAo = wa.clone().invert().multiply(wb);
  const vit = (l: string) => l === 'than-vit' || l === 'ren-ngoai', lo = (l: string) => l === 'lo' || l === 'ren-trong' || l === 'truc';
  for (const x of da) {
    const kieu = vit(x.loai) ? 1 : x.loai === 'truc' ? 2 : x.loai === 'lo-truc' ? 3 : lo(x.loai) ? 4 : 0; if (!kieu) continue;
    const p = new Vector3(...x.p), n = new Vector3(...x.n);
    for (const y of db) {
      const hop = kieu === 1 ? lo(y.loai) : kieu === 2 ? y.loai === 'lo-truc' || y.loai === 'than-vit' : kieu === 3 ? y.loai === 'truc' : y.loai === 'than-vit' || y.loai === 'ren-ngoai'; if (!hop) continue;
      if (kieu !== 2 && kieu !== 3 && x.loai !== 'truc' && y.loai !== 'truc' && x.co !== y.co) continue;
      if ((kieu === 2 && y.loai === 'lo-truc') || kieu === 3) { if (Math.abs(x.co - y.co) > 0.35) continue; }
      const q = new Vector3(...y.p).applyMatrix4(wAo), m = new Vector3(...y.n).transformDirection(wAo); if (Math.abs(m.dot(n)) < 0.999) continue;
      const d = q.sub(p), doc = d.dot(n); if (d.addScaledVector(n, -doc).length() > 0.45) continue;
      kq.push({ p, n, r: Math.max(x.loai === 'truc' && vit(y.loai) ? y.co : vit(x.loai) && y.loai === 'truc' ? x.co : Math.max(x.co, y.co), 0) / 2 + 0.4 }); break;
    }
  }
  return kq;
}

/** Chỗ sâu nhất mà hai khối chung nhau. Trả về bề dày phần chung, 0 là không chạm. */
function sauKhoi(a: Vat, b: Vat, mb: Matrix4, long: Ong[]): number {
  const m = a.nguoc.clone().multiply(mb).multiply(b.m), vung = b.hop.clone().applyMatrix4(m).intersect(a.hop);
  if (vung.isEmpty()) return 0; const co = vung.getSize(new Vector3()); if (Math.min(co.x, co.y, co.z) < 2 * NAM) return 0;
  const nguoc = m.clone().invert(), v = new Vector3(), long2 = long.map((o) => ({ p: o.p.clone().applyMatrix4(a.nguoc), n: o.n.clone().transformDirection(a.nguoc), r: o.r }));
  const f = (x: number, y: number, z: number): number => {
    let s = xa(a.k, x, y, z); if (s > 4) return s;
    for (const o of long2) { const dx = x - o.p.x, dy = y - o.p.y, dz = z - o.p.z, t = dx * o.n.x + dy * o.n.y + dz * o.n.z; s = Math.max(s, o.r - Math.sqrt(Math.max(0, dx * dx + dy * dy + dz * dz - t * t))); }
    v.set(x, y, z).applyMatrix4(nguoc); return Math.max(s, xa(b.k, v.x, v.y, v.z));
  };
  const so = [co.x, co.y, co.z].map((l) => Math.min(13, Math.max(3, Math.ceil(l / 1.1)))), buoc = [co.x / so[0], co.y / so[1], co.z / so[2]]; let tot: [number, number, number, number][] = [];
  for (let i = 0; i < so[0]; i++) for (let j = 0; j < so[1]; j++) for (let k = 0; k < so[2]; k++) { const x = vung.min.x + (i + 0.5) * buoc[0], y = vung.min.y + (j + 0.5) * buoc[1], z = vung.min.z + (k + 0.5) * buoc[2], g = f(x, y, z); if (tot.length < 3 || g < tot[tot.length - 1][0]) { tot.push([g, x, y, z]); tot.sort((p, q) => p[0] - q[0]); tot = tot.slice(0, 3); } }
  let kq = 0;
  for (const [g0, ...p] of tot) { let g = g0, b2 = [...buoc].map((x) => x / 2); if (g > 2.5) continue; for (let lan = 0; lan < 6; lan++) { for (let t = 0; t < 3; t++) for (const d of [-1, 1]) { const c = [...p] as [number, number, number]; c[t] += d * b2[t]; const h = f(...c); if (h < g) { g = h; p.splice(0, 3, ...c); } } b2 = b2.map((x) => x * 0.6); } kq = Math.max(kq, -g * 2); }
  return kq > 2 * NAM ? kq : 0;
}

const nho = new Map<string, number>();
function sauMon(a: Mon, b: Mon, wa: Matrix4, wb: Matrix4): number {
  const m = wa.clone().invert().multiply(wb), khoa = `${khoaVat(a)}~${khoaVat(b)}~${m.elements.map((x) => Math.round(x * 500)).join()}`; let kq = nho.get(khoa); if (kq !== undefined) return kq;
  kq = sauDoi(a, b, wa, wb);
  if (nho.size > 6000) nho.clear(); nho.set(khoa, kq); return kq;
}
/** Hai món xuyên vào nhau sâu bao nhiêu mm, 0 là không. Tính thẳng, không ghi nhớ, dùng khi khớp đang quay. */
export function sauDoi(a: Mon, b: Mon, wa: Matrix4, wb: Matrix4): number {
  const m = wa.clone().invert().multiply(wb), [va, vb] = [vatCua(a), vatCua(b)], ha = va.hop; let kq = 0, long: Ong[] | null = null;
  for (const y of vb.vat) {
    const t = m.clone().multiply(y.m), hy = y.hop.clone().applyMatrix4(t); if (!hy.intersectsBox(ha)) continue;
    for (const x of va.vat) kq = Math.max(kq, sauKhoi(x, y, m, (long ??= choLong(a, b, wa, wb))));
  }
  return kq;
}
/** Xét mọi cặp món. Trả lượt lại giữa chừng để màn hình không bị khựng khi bàn có nhiều món. */
export function* timChamDan(ds: Mon[]): Generator<void, Cham[]> {
  const w = theGioi(ds), kq: Cham[] = [], hop = ds.map((m) => vatCua(m).hop.clone().applyMatrix4(w.get(m.id)!).expandByScalar(-NAM));
  const thu = ds.map((_, i) => i).sort((i, j) => hop[i].min.x - hop[j].min.x);
  for (let i = 0; i < thu.length; i++) for (let j = i + 1; j < thu.length; j++) {
    const [p, q] = [thu[i], thu[j]]; if (hop[q].min.x > hop[p].max.x) break; if (!hop[p].intersectsBox(hop[q])) continue;
    const [a, b] = p < q ? [ds[p], ds[q]] : [ds[q], ds[p]], sau = sauMon(a, b, w.get(a.id)!, w.get(b.id)!); if (sau) kq.push({ a: a.id, b: b.id, sau: Math.round(sau * 10) / 10 }); yield;
  }
  return kq.sort((x, y) => y.sau - x.sau);
}
export function timCham(ds: Mon[]): Cham[] { const g = timChamDan(ds); for (;;) { const r = g.next(); if (r.done) return r.value; } }

/** Servo đang kéo tay gắp này: đúng chỗ thì trả về món servo, chưa đúng thì nói lý do. */
export function servoKeo(ds: Mon[], tg: Mon): { servo: Mon } | { loi: string } {
  const noi = ds.find((m) => (m.gan?.cha === tg.id && m.gan.diemCha.startsWith('hoc-')) || (tg.gan?.cha === m.id && tg.gan.diemCon.startsWith('hoc-')));
  if (!noi) return { loi: 'Chưa có servo nào lắp vào tay gắp, nên bạn đang kéo ngón bằng tay.' };
  const t = diemCua(noi).find((d) => d.id === 'truc'), w = theGioi(ds); if (!t) return { loi: 'Món đang lắp không có trục quay.' };
  const p = new Vector3(...t.p).applyMatrix4(w.get(tg.id)!.clone().invert().multiply(w.get(noi.id)!));
  if (Math.hypot(p.x, p.y) > 0.6) return { loi: `Trục của ${noi.ten} chưa trùng tâm bánh răng. Hãy bấm “Xoay chỗ lắp 180°” trong Thông số của món đó.` };
  if (p.z < 12.5 || p.z > 17) return { loi: `Trục của ${noi.ten} chưa chạm tới bánh răng. Hãy lắp servo vào mặt dưới bàn tay, trục hướng lên.` };
  return { servo: noi };
}
export const gocTuMo = (mo: number) => (mo / 2 / BK / Math.PI) * 180;
export const moTuGoc = (goc: number) => ((goc * Math.PI) / 180) * BK * 2;

/** Những điểm có thể chạm bàn của một món: góc của khối hộp, điểm thấp nhất trên vành khối tròn, đáy quả cầu. */
export function diemThap(m: Mon, w: Matrix4): Vector3[] {
  const kq: Vector3[] = [], truc = new Vector3(), v = new Vector3();
  for (const x of vatCua(m).vat) {
    const t = w.clone().multiply(x.m), k = x.k, tron = k.k === 'tru' || (k.k === 'tam' && k.tron);
    if (k.k === 'bi') { const c = new Vector3().applyMatrix4(t); c.z -= k.d / 2; kq.push(c); continue; }
    if (!tron) { for (let i = 0; i < 8; i++) kq.push(new Vector3(i & 1 ? x.hop.max.x : x.hop.min.x, i & 2 ? x.hop.max.y : x.hop.min.y, i & 4 ? x.hop.max.z : x.hop.min.z).applyMatrix4(t)); continue; }
    truc.set(0, 0, 1).transformDirection(t); const cao = k.k === 'tru' ? k.h : k.s[2], [r0, r1] = k.k === 'tru' ? [k.d / 2, (k.d2 ?? k.d) / 2] : [k.s[0] / 2, k.s[0] / 2];
    for (const [z, r] of [[0, r0], [cao, r1]] as const) {
      const c = new Vector3(0, 0, z).applyMatrix4(t);
      // Mặt tròn nằm gần như bằng phẳng thì lấy cả vành, dựng đứng thì chỉ lấy điểm thấp nhất
      if (Math.abs(truc.z) > 0.999) for (let i = 0; i < 12; i++) kq.push(new Vector3(Math.cos(i * Math.PI / 6) * r, Math.sin(i * Math.PI / 6) * r, z).applyMatrix4(t));
      else { v.set(0, 0, -1).addScaledVector(truc, truc.z).normalize(); kq.push(c.addScaledVector(v, r)); }
    }
  }
  return kq;
}
