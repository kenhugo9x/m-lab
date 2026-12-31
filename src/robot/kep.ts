import { Quaternion, Vector3 } from 'three';
import type { KhopDong } from './dieu-khien';
import type { Goc, Mon } from './kieu';
import type { TrangThaiVat, XetDong } from './xet-dong';

/** Trước khi ôm hộp, hai ngón mở rộng hơn hộp chừng này mm. */
export const HO = 14;
/** Khép quá bề ngang hộp một chút để chắc chắn chạm hai bên. */
export const gocKep = (id: string, be: number): Goc => ({ [id]: Math.max(0, be - 6) });
/** Cạnh nào của hộp đang gần thẳng đứng nhất. Hộp nằm phẳng thì cạnh này trùng với phương thẳng đứng. */
export function canhDung(q: Mon['q']): Vector3 { const x = new Quaternion(...q), ds = [0, 1, 2].map((i) => new Vector3(+(i === 0), +(i === 1), +(i === 2)).applyQuaternion(x)); return ds.sort((a, b) => Math.abs(b.z) - Math.abs(a.z)).map((v) => (v.z < 0 ? v.negate() : v))[0]; }
/** Hộp nghiêng bao nhiêu độ so với mặt bàn. */
export const doNghieng = (q: Mon['q']) => (Math.acos(Math.min(1, canhDung(q).z)) * 180) / Math.PI;
/** Tay gắp lúc này làm được gì: đang cầm hộp nào, hoặc khép lại thì cầm được hộp nào. */
export function xemKep(xet: XetDong, goc: Goc, vat: TrangThaiVat): { k: KhopDong; hop: Mon; cam: boolean; den: Goc } | null {
  const ds = xet.khop.filter((k) => k.kieu === 'gap'); if (ds.length !== 1) return null; const k = ds[0], tim = (v: TrangThaiVat) => xet.mon.find((m) => v.kep[m.id]?.tay === k.id), mo = goc[k.id] ?? k.gt, cam = tim(vat);
  if (cam) return { k, hop: cam, cam: true, den: { [k.id]: Math.min(k.max, mo + HO) } };
  const r = xet.gap({ ...goc, [k.id]: 0 }, vat), hop = tim(r.vat); return hop ? { k, hop, cam: false, den: gocKep(k.id, r.goc[k.id]) } : null;
}
