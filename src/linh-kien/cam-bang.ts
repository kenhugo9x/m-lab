import type { NutLK } from '../kieu';
import { SO_COT, kichThuoc, timLinhKien, toaDoLo, viTriChan } from './danh-muc';

/** Những món có chân kim loại cắm được vào lỗ breadboard. */
export const CAM_DUOC = new Set(['on-ap', 'dien-tro', 'tu-dien', 'diode', 'led', 'cong-tac', 'nut-nhan', 'cau-chi', 'cam-bien-nhiet', 'cam-bien-sang', 'cam-bien-khoang-cach', 'cam-bien-chuyen-dong', 'coi']);
const HANG = 'abcdefghij', B = 14;
type Diem = { x: number; y: number };

/** Vị trí một lỗ trên bàn thiết kế. */
export function viTriLo(bang: NutLK, lo: string): Diem {
  const p = viTriChan(timLinhKien('breadboard')!, timLinhKien('breadboard')!.chan.find((c) => c.id === lo)!, bang.data.xoay);
  return { x: bang.position.x + p.x, y: bang.position.y + p.y };
}
/** Đổi điểm trên bàn thiết kế về tọa độ của bảng khi chưa xoay. */
function veBang(bang: NutLK, p: Diem): Diem {
  const l = timLinhKien('breadboard')!, [x, y] = [p.x - bang.position.x, p.y - bang.position.y];
  return bang.data.xoay === 90 ? { x: y, y: l.cao - x } : bang.data.xoay === 180 ? { x: l.rong - x, y: l.cao - y } : bang.data.xoay === 270 ? { x: l.rong - y, y: x } : { x, y };
}
const hangGan = (y: number) => Math.round((y < 24 + 4.75 * B ? y - 24 : y - 24 - B) / B);

/** Các lỗ mà chân linh kiện sẽ rơi vào, hoặc null nếu không nằm gọn trên bảng. */
function timLo(n: NutLK, bang: NutLK): Record<string, string> | null {
  const l = timLinhKien(n.data.loai)!;
  const ds = l.chan.map((c) => { const p = viTriChan(l, c, n.data.xoay); return { id: c.id, ...veBang(bang, { x: n.position.x + p.x, y: n.position.y + p.y }) }; });
  // Chân thật của module cách nhau đúng một lỗ, còn trong hình thì sát hơn: giãn ra quanh tâm
  for (const [doc, ngang] of [['x', 'y'], ['y', 'x']] as const) {
    if (ds.length < 2 || ds.some((p) => Math.abs(p[ngang] - ds[0][ngang]) > 3)) continue;
    const thu = [...ds].sort((a, b) => a[doc] - b[doc]);
    if (thu.some((p, i) => i && p[doc] - thu[i - 1][doc] > B)) continue;
    const tam = (thu[0][doc] + thu[thu.length - 1][doc]) / 2, dau = Math.round((tam - (doc === 'x' ? 26 : 24)) / B - (thu.length - 1) / 2);
    thu.forEach((p, i) => { p[doc] = (doc === 'x' ? 26 : 24) + (dau + i) * B; });
    if (doc === 'y' && hangGan(thu[0].y) <= 4 && hangGan(thu[thu.length - 1].y) >= 5) return null; // vắt qua rãnh giữa
  }
  const lo: Record<string, string> = {};
  for (const p of ds) {
    const [h, c] = [hangGan(p.y), Math.round((p.x - 26) / B) + 1];
    if (h < 0 || h > 9 || c < 1 || c > SO_COT || Object.values(lo).includes(HANG[h] + c)) return null;
    const { x, y } = toaDoLo(h, c);
    if (Math.hypot(x - p.x, y - p.y) > 15) return null;
    lo[p.id] = HANG[h] + c;
  }
  return lo;
}

/** Thử cắm lại các linh kiện vừa được đặt, dời hoặc xoay. Trả về danh sách mới và lời nhắn cho người dùng. */
export function camVao(nut: NutLK[], ids: Set<string>): { nut: NutLK[]; nhan: string } {
  let nhan = '';
  const ra = [...nut], bangs = nut.filter((n) => n.data.loai === 'breadboard');
  ra.forEach((n, i) => {
    if (!ids.has(n.id) || !CAM_DUOC.has(n.data.loai)) return;
    const { cam: cu, ...data } = n.data;
    let moi: NutLK = cu ? { ...n, data } : n;
    for (const b of bangs) {
      const lo = timLo(n, b);
      if (!lo) continue;
      const ban = ra.find((x) => x.id !== n.id && x.data.cam?.bang === b.id && Object.values(x.data.cam.lo).some((v) => Object.values(lo).includes(v)));
      if (ban) { nhan = `Lỗ này đang có chân của ${ban.data.ten}. Hãy dời ${n.data.ten} sang lỗ trống.`; break; }
      const l = timLinhKien(n.data.loai)!, lech = l.chan.map((c) => { const p = viTriChan(l, c, n.data.xoay), q = viTriLo(b, lo[c.id]); return [q.x - n.position.x - p.x, q.y - n.position.y - p.y]; });
      const tb = (k: number) => lech.reduce((s, d) => s + d[k], 0) / lech.length;
      moi = { ...n, position: { x: n.position.x + tb(0), y: n.position.y + tb(1) }, data: { ...data, cam: { bang: b.id, lo } } };
      if (JSON.stringify(cu) !== JSON.stringify(moi.data.cam)) nhan = `Đã cắm ${n.data.ten} vào lỗ ${Object.values(lo).join(', ')}.`;
      break;
    }
    ra[i] = moi;
  });
  return { nut: ra, nhan };
}

/** Bảng xoay 90° thì các món cắm trên đó xoay theo. */
export function xoayTheo(n: NutLK, cu: NutLK, moi: NutLK): NutLK {
  const l = timLinhKien(n.data.loai)!, kb = kichThuoc(timLinhKien('breadboard')!, cu.data.xoay), kbm = kichThuoc(timLinhKien('breadboard')!, moi.data.xoay);
  const a = kichThuoc(l, n.data.xoay), xoay = ((n.data.xoay + 90) % 360) as NutLK['data']['xoay'], b = kichThuoc(l, xoay);
  const [dx, dy] = [n.position.x + a.rong / 2 - cu.position.x - kb.rong / 2, n.position.y + a.cao / 2 - cu.position.y - kb.cao / 2];
  return { ...n, position: { x: moi.position.x + kbm.rong / 2 - dy - b.rong / 2, y: moi.position.y + kbm.cao / 2 + dx - b.cao / 2 }, data: { ...n.data, xoay } };
}
