import type { NutLK } from '../kieu';
import { kichThuoc, timLinhKien, viTriChan } from '../linh-kien/danh-muc';

export interface ChanGan { lk: string; chan: string; ten: string; loai: string; xa: number }

/** Các chân nằm trong tầm ngón tay, gần nhất đứng trước. Khoảng cách tính bằng điểm ảnh trên màn hình. */
export function chanGan(nut: NutLK[], raManHinh: (p: { x: number; y: number }) => { x: number; y: number }, x: number, y: number, tam: number): ChanGan[] {
  const goc = raManHinh({ x: 0, y: 0 }), tiLe = raManHinh({ x: 1000, y: 0 }).x / 1000 - goc.x / 1000;
  const ds: ChanGan[] = [];
  // Lỗ đã có chân cắm vào thì chỉ tính chân đó, vì hai thứ là một
  const kin = new Set(nut.flatMap((n) => (n.data.cam ? Object.values(n.data.cam.lo).map((lo) => `${n.data.cam!.bang}/${lo}`) : [])));
  for (const n of nut) {
    const l = timLinhKien(n.data.loai)!, k = kichThuoc(l, n.data.xoay), le = tam / tiLe;
    const [px, py] = [(x - goc.x) / tiLe - n.position.x, (y - goc.y) / tiLe - n.position.y];
    if (px < -le || py < -le || px > k.rong + le || py > k.cao + le) continue;
    for (const c of l.chan) {
      if (kin.has(`${n.id}/${c.id}`)) continue;
      const v = viTriChan(l, c, n.data.xoay), xa = Math.hypot(v.x - px, v.y - py) * tiLe;
      if (xa <= tam) ds.push({ lk: n.id, chan: c.id, ten: `${n.data.ten}: ${c.ten}`, loai: c.loai, xa });
    }
  }
  return ds.sort((a, b) => a.xa - b.xa);
}

export const ChonChan = ({ ds, chon, dong }: { ds: ChanGan[]; chon(c: ChanGan): void; dong(): void }) => (
  <div className="chon-chan" role="group" aria-label="Chọn chân">
    <b>Bạn muốn chọn chân nào?</b>
    <small className="mo">Các chân này nằm sát nhau. Phóng to bàn thì bấm thẳng được.</small>
    {ds.map((c) => <button key={`${c.lk}/${c.chan}`} onClick={() => chon(c)}><i className={`cham ${c.loai}`} />{c.ten}</button>)}
    <button onClick={dong}>Hủy</button>
  </div>
);
