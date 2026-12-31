import type { NutLK } from '../kieu';
import { kichThuoc, timLinhKien } from './danh-muc';

export interface Khung { x: number; y: number; rong: number; cao: number }
/** Khoảng hở giữa hai món, và chỗ chừa cho dòng tên ở dưới mỗi món. */
const HO = 20, TEN = 46, BUOC = 20, VONG = 80;
export const khungNut = (n: Pick<NutLK, 'position' | 'data'>): Khung => { const k = kichThuoc(timLinhKien(n.data.loai)!, n.data.xoay); return { x: n.position.x, y: n.position.y, rong: k.rong, cao: k.cao }; };
export const chongNhau = (a: Khung, b: Khung) => a.x < b.x + b.rong + HO && b.x < a.x + a.rong + HO && a.y < b.y + b.cao + TEN && b.y < a.y + a.cao + TEN;
/** Phải dời `moi` đi bao nhiêu để không đè lên món nào. Chọn chỗ trống gần nhất. */
export function doiChoTrong(cu: Khung[], moi: Khung[]): { x: number; y: number } {
  const trong = (dx: number, dy: number) => moi.every((m) => cu.every((c) => !chongNhau({ ...m, x: m.x + dx, y: m.y + dy }, c)));
  if (trong(0, 0)) return { x: 0, y: 0 };
  let tot: { x: number; y: number; xa: number } | null = null;
  for (let v = 1; v <= VONG && !(tot && tot.xa <= v * BUOC); v++) for (let i = -v; i <= v; i++) for (const [a, b] of [[i, -v], [i, v], [-v, i], [v, i]]) { const x = a * BUOC, y = b * BUOC, xa = Math.hypot(x, y); if ((!tot || xa < tot.xa) && trong(x, y)) tot = { x, y, xa }; }
  return tot ?? { x: 30, y: 30 };
}
