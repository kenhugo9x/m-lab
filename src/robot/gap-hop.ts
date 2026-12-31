import { Matrix4, Vector3 } from 'three';
import type { DongHoc } from './dong-hoc';
import { timCach, xepCach, xetCho, type BoiCanh, type Cach, type LoiDiem } from './giai-diem';
import type { Goc, HuongTay, Mon, V3 } from './kieu';
import { maTranRieng } from './lap-rap';
import { gocKep, HO } from './kep';

const vietSo = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
/** Tìm tư thế để hai ngón ôm khít hai bên hộp. Các tư thế trả về đều đã thử khép ngón và giữ được hộp. */
export function* timOm(c: BoiCanh, dh: DongHoc, p: V3, h: Mon, huong: HuongTay): Generator<void, { ds: Cach[]; loi: LoiDiem | null }> {
  const kep = c.xet.khop.find((k) => k.kieu === 'gap' && k.id === dh.tay.id)!, m = hopNay(c, h), den = new Vector3(...p), tu = dh.q(c.goc), ds: Cach[] = [], moNay = c.goc[kep.id] ?? kep.gt, be = [Number(h.kt.dai), Number(h.kt.rong)], vua = be.filter((b) => b + 2 <= kep.max);
  if (!vua.length) return { ds, loi: { loai: 'hop', chu: `${h.ten} rộng ${vietSo(Math.min(...be))} mm, tay gắp chỉ mở được ${vietSo(kep.max)} mm.`, goiY: 'Dùng hộp nhỏ hơn, hoặc tăng độ mở lớn nhất của tay gắp ở bảng Thông số.' } };
  for (const i of [0, 1]) if (be[i] + 2 <= kep.max) for (const s of [1, -1]) {
    const b = new Vector3(i ? 0 : s, i ? s : 0, 0).transformDirection(m), mo = Math.min(kep.max, Math.max(moNay, be[i] + HO)), dau = yield* dh.moiCach(den, tu, { huong, b }), qs = [...dau.ds];
    // Lệch vài mm thì hai ngón vẫn ôm được hộp, nên thử cả chỗ gần nhất. Có ôm được thật không thì phần khép ngón thử bên dưới quyết định.
    if (!qs.length && dau.gan.lech < 3) { const r = dh.giai(dau.gan.p, dau.gan.q, { huong, b }); if (r.dat) qs.push(r.q); }
    for (const q of qs) {
      const goc: Goc = { ...c.goc, ...dh.goc(q), [kep.id]: mo }, r = c.xet.gap(goc, c.vat), giu = c.xet.gap({ ...r.goc, ...gocKep(kep.id, be[i]) }, r.vat); if (giu.vat.kep[h.id]?.tay !== dh.tay.id) continue;
      ds.push({ q, goc: r.goc, vat: r.vat, quay: q.reduce((t, v, j) => t + Math.abs(v - tu[j]), 0), ...xetCho(c, r.goc, r.vat) }); yield;
    }
  }
  if (ds.length) { const x = xepCach(ds, dh.khop); return { ds: x, loi: x[0].loi }; }
  // Tới được nhưng hộp nằm xéo so với hai ngón
  for (const r of ['xuong', 'tu-chon'] as const) if (huong === 'tu-chon' || huong === r) {
    const { ds: qs } = yield* dh.moiCach(den, tu, { huong: r, bz: 0 }); if (!qs.length) continue; const q = qs.sort((x, y) => dh.xuoi(x).a.z - dh.xuoi(y).a.z)[0], b = dh.xuoi(q).b, nay = (Math.atan2(m.elements[1], m.elements[0]) * 180) / Math.PI; let lech = ((Math.atan2(b.y, b.x) * 180) / Math.PI - nay) % 90; if (lech > 45) lech -= 90; if (lech < -45) lech += 90; if (Math.abs(lech) < 1) break;
    return { ds, loi: { loai: 'hop', chu: `${h.ten} đang nằm xéo ${Math.round(Math.abs(lech))} độ so với tay gắp, hai ngón không ôm khít được.`, goiY: 'Xoay hộp cho vừa tay. Cánh tay từ 5 khớp trở lên thường tự xoay cổ tay được.', xoay: { id: h.id, goc: nay + lech } } };
  }
  const { loi } = yield* timCach(c, dh, p, huong); return { ds, loi: loi ?? { loai: 'hop', chu: `Tay gắp tới được chỗ này nhưng không ôm được ${h.ten}.`, goiY: 'Dời hộp gần thân robot hơn, hoặc để hộp nằm phẳng trên bàn.' } };
}
export const hopNay = (c: BoiCanh, h: Mon): Matrix4 => maTranRieng({ ...h, ...c.vat.cho[h.id] });
