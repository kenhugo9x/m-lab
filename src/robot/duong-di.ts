import { Vector3 } from 'three';
import { doanKhop, doanThang, type DoanDi } from './doan';
import type { DongHoc } from './dong-hoc';
import { keCham, timCach, type BoiCanh, type Cach, type KetQuaDiem, type LoiDiem } from './giai-diem';
import type { Goc, HuongTay, V3 } from './kieu';
import type { TrangThaiVat } from './xet-dong';

/* Từ chỗ đang đứng tới tư thế đích: xét cả đường đi, vướng thì đổi tư thế đích hoặc nhấc tay lên cao rồi mới sang. */
export type KieuDi = 'khop' | 'thang';
export interface Chang { goc: Goc; thang: boolean }
export interface KetQuaDi extends KetQuaDiem { /** Các chặng phải đi, chặng cuối là đích */ chang: Chang[]; /** Đường tâm kẹp đi qua */ duong: V3[]; /** Từ nấc này trở đi bị vướng */ chan?: number; /** Phải nhấc tay lên cao trước */ nhac: boolean }
interface Thu { duong: V3[]; loi: LoiDiem | null; chan?: number }
const GOI_Y = 'Đi tới một điểm cao hơn ở phía trên trước, rồi mới tới điểm này.';

/** Đi thử từng nấc như lúc chạy thật: va chạm, quá tải, đổ. */
function* diThu(c: BoiCanh, dh: DongHoc, chang: Chang[], huong: HuongTay): Generator<void, Thu> {
  let goc = c.goc, vat: TrangThaiVat = c.vat; const duong: V3[] = [dh.tam(goc)], dau = c.suc.do(goc, vat), xetDo = !c.dk.batChat && !c.dk.tatCanh;
  for (const x of chang) {
    const d: DoanDi | { loi: string } = x.thang ? doanThang(dh, c.xet.khop, goc, x.goc, huong) : doanKhop(c.xet.khop, goc, x.goc); if ('loi' in d) return { duong, loi: { loai: 'duong', chu: d.loi, goiY: 'Chọn kiểu “Quay khớp”, hoặc chọn điểm gần hơn.' } };
    let r = { goc, vat };
    for (let i = 1; i <= d.n; i++) {
      r = c.xet.gap(d.noi(i / d.n), vat); vat = r.vat; duong.push(dh.tam(r.goc)); const cham = c.xet.cham(r.goc, vat), chan = duong.length - 1, bao = (chu: string, them: Partial<LoiDiem> = {}): Thu => ({ duong, chan, loi: { loai: 'duong', chu: `Tới được đích nhưng giữa đường ${chu}.`, goiY: GOI_Y, ...them } });
      if (cham.length) return bao(keCham(c, cham), { cham });
      const nang = c.dk.tatCanh ? null : c.suc.quaTai(r.goc, vat); if (nang) return bao(`servo ${nang.servo.ten} quá tải ${Math.ceil(nang.pct!)}%`);
      if (xetDo && i % 3 === 0) { const v = c.suc.do(r.goc, vat); if (v?.viec === 'do' && !(dau?.viec === 'do' && v.cach >= dau.cach - 0.5)) return bao(`robot dễ đổ về phía ${v.phia}`, { goiY: 'Bắt chặt đế vào bàn rồi bật “Đế bắt chặt vào bàn”, hoặc chọn điểm gần thân robot hơn.' }); }
      yield;
    }
    goc = r.goc;
  }
  return { duong, loi: null };
}
/** Nhấc tay lên trên cả hai đầu rồi sang ngang, sau đó mới hạ xuống. */
function* quaTren(c: BoiCanh, dh: DongHoc, x: Cach, huong: HuongTay): Generator<void, Goc[][]> {
  const tu = dh.q(c.goc), a = dh.xuoi(tu).p, b = dh.xuoi(x.q).p, kq: Goc[][] = [];
  for (const them of [50, 100]) {
    const z = Math.max(a.z, b.z) + them, len = dh.giai(new Vector3(a.x, a.y, z), tu), sang = [huong, 'tu-chon' as const].map((h) => dh.giai(new Vector3(b.x, b.y, z), x.q, h)).find((r) => r.dat);
    if (sang) { if (len.dat) kq.push([dh.goc(len.q), dh.goc(sang.q)]); kq.push([dh.goc(sang.q)]); } yield;
  }
  return kq;
}
export function* timDuong(c: BoiCanh, dh: DongHoc, p: V3, huong: HuongTay, kieu: KieuDi): Generator<void, KetQuaDi> {
  const { ds, ...kq } = yield* timCach(c, dh, p, huong), thang = kieu === 'thang'; if (kq.loi || !kq.cach) return { ...kq, chang: [], duong: [], nhac: false };
  const an = ds.filter((x) => !x.loi), dich = (x: Cach): Chang => ({ goc: dh.goc(x.q), thang }); let dau: Thu | null = null;
  for (const x of an.slice(0, 6)) { const chang = [dich(x)], r = yield* diThu(c, dh, chang, huong); if (!r.loi) return { ...kq, cach: x, chang, duong: r.duong, nhac: false }; dau ??= r; }
  for (const x of an.slice(0, 3)) for (const g of yield* quaTren(c, dh, x, huong)) { const chang = [...g.map((goc) => ({ goc, thang })), dich(x)], r = yield* diThu(c, dh, chang, huong); if (!r.loi) return { ...kq, cach: x, chang, duong: r.duong, nhac: true }; }
  return { ...kq, loi: dau!.loi, chang: [], duong: dau!.duong, chan: dau!.chan, nhac: false };
}
