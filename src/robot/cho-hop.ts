import type { Box3 } from 'three';
import { DongHoc } from './dong-hoc';
import { timDuong } from './duong-di';
import type { DieuKhien, Goc, Mon, V3 } from './kieu';
import { hopCum, theGioi } from './lap-rap';
import { SucNang } from './suc-nang';
import { XetDong, type TrangThaiVat } from './xet-dong';

/** Chỗ nằm của hộp: vị trí trên bàn và hướng xoay (độ). */
export interface ChoHop { p: V3; q: Mon['q'] }
const RAD = Math.PI / 180, KHE = 14;
const xoayZ = (g: number): Mon['q'] => [0, 0, Math.sin((g * RAD) / 2), Math.cos((g * RAD) / 2)];
const chamKhe = (a: Box3, b: Box3) => a.min.x < b.max.x + KHE && a.max.x > b.min.x - KHE && a.min.y < b.max.y + KHE && a.max.y > b.min.y - KHE && a.min.z < b.max.z && a.max.z > b.min.z;

/** Tìm chỗ gần chỗ đang nằm nhất mà tay gắp thật sự đi tới, ôm được hộp và không vướng. Mỗi chỗ đều được thử trọn đường đi. */
export function* timChoHop(mon: Mon[], dk: DieuKhien, goc: Goc, vat: TrangThaiVat, id: string, cao: number): Generator<void, ChoHop | null> {
  const h = mon.find((m) => m.id === id); if (!h) return null; const { [id]: nay, ...cho } = vat.cho, vat0 = { ...vat, cho }, dang: ChoHop = nay ?? h, goc0 = Math.atan2(dang.q[2], dang.q[3]) * 2 / RAD;
  // Khung bao của các món khác ở đúng chỗ hiện tại
  const xet0 = new XetDong(mon, goc, vat), dh0 = DongHoc.tao(xet0, vat.cho); if ('loi' in dh0) return null;
  const w = xet0.theGioi(goc, vat.cho), khac = mon.filter((m) => m.id !== id).map((m) => hopCum([m], [m.id], w)), nam = (c: ChoHop) => { const m = { ...h, ...c }; return hopCum([m], [id], theGioi([m])); }, z = h.p[2] - hopCum([{ ...h }], [id], theGioi([{ ...h }])).min.z;
  const thu = function* (c: ChoHop) {
    const ds = mon.map((m) => (m.id === id ? { ...m, ...c } : m)), xet = new XetDong(ds, goc, vat0), dh = DongHoc.tao(xet, cho); if ('loi' in dh) return null; const b = nam(c);
    return yield* timDuong({ xet, suc: new SucNang(ds, dk), dk, goc, vat: vat0 }, dh, [c.p[0], c.p[1], Math.max(cao, Math.round((b.min.z + b.max.z) / 2))], 'tu-chon', 'khop', ds.find((m) => m.id === id));
  };
  const chan = dh0.xuoi(dh0.q(goc)).tr[0].p, o: ChoHop[] = [];
  for (let r = 110; r <= 230; r += 20) for (let g = 0; g < 360; g += 20) o.push({ p: [Math.round(chan.x + r * Math.cos(g * RAD)), Math.round(chan.y + r * Math.sin(g * RAD)), z], q: xoayZ(goc0) });
  const xa = (c: ChoHop) => Math.hypot(c.p[0] - dang.p[0], c.p[1] - dang.p[1]); o.sort((a, b) => xa(a) - xa(b));
  for (const c of [{ p: [dang.p[0], dang.p[1], z] as V3, q: dang.q }, ...o]) {
    if (khac.some((k) => chamKhe(nam(c), k))) continue;
    const r = yield* thu(c); if (!r) return null; if (!r.loi) return c; yield;
    if (r.loi.xoay) { const x = { p: c.p, q: xoayZ(r.loi.xoay.goc) }; if (!khac.some((k) => chamKhe(nam(x), k)) && !(yield* thu(x))?.loi) return x; }
  }
  return null;
}
