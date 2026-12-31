import { Vector3, type Matrix4 } from 'three';
import { LA_SERVO, type ChoVat, type KhopDong } from './dieu-khien';
import type { Goc, HuongTay, Mon, V3 } from './kieu';
import type { XetDong } from './xet-dong';

/* Tính xuôi (góc khớp ra vị trí) và tính ngược (vị trí ra góc khớp) cho chuỗi khớp từ đế tới tay gắp. Không đụng tới bài hay màn hình. */
const RAD = Math.PI / 180;
/** Lệch hướng 1 rad được coi nặng ngang lệch chỗ chừng này mm. */
const NANG_HUONG = 60;
/** Tới nơi khi tâm kẹp lệch chưa tới 0,5 mm và tay lệch hướng chưa tới 1 độ. */
export const SAI = 0.5; const SAI_HUONG = 1;
/** Số tư thế xuất phát được thử cho mỗi điểm. */
const SO_MAU = 24;
/** Tâm kẹp: điểm ở giữa hai ngón, tính theo tọa độ của tay gắp. */
export const tamKep = (t: Mon) => new Vector3(16 + Number(t.kt.dai) / 2, 0, 10);
interface Truc { u: Vector3; p: Vector3; min: number; max: number; q0: number; dau: number }
export interface Nghiem { q: number[]; /** Tâm kẹp cách điểm cần tới, mm */ lech: number; dat: boolean; p: Vector3 }

/** Ràng buộc hướng dùng bên trong khi gắp hộp. `b`: phương nối hai ngón phải trùng phương này. `az`, `bz`: giữ độ nghiêng của tay, để hộp đang cầm không bị lật. */
export type Huong = HuongTay | { huong?: HuongTay; b?: Vector3; az?: number; bz?: number };
export class DongHoc {
  private truc: Truc[] = []; private p0 = new Vector3(); private a0 = new Vector3(); private b0 = new Vector3(); private mau: number[][] = [];
  private constructor(readonly khop: KhopDong[], readonly tay: Mon) {}
  /** Dựng từ robot đang có. Cách lắp chưa hỗ trợ thì trả về lý do. */
  static tao(xet: XetDong, cho: ChoVat = {}): DongHoc | { loi: string } {
    const tay = xet.mon.filter((m) => m.loai === 'tay-gap'); if (!tay.length) return { loi: 'Robot chưa có tay gắp, nên chưa biết phải đưa đầu nào tới điểm.' };
    if (tay.length > 1) return { loi: 'Robot có nhiều tay gắp. M-Lab chưa hỗ trợ trường hợp này.' };
    const { khung } = xet, chuoi: number[] = []; for (let i = xet.cua.get(tay[0].id)!; khung[i].cha; i = khung[i].cha!.khung) chuoi.unshift(i);
    if (!chuoi.length) return { loi: 'Giữa đế và tay gắp chưa có khớp servo nào. Nếu bạn lắp từ tay gắp xuống đế thì hãy tháo ra và lắp từ đế lên.' };
    const ds = chuoi.map((i) => xet.khop.find((k) => k.con === khung[i].goc.id && k.kieu !== 'gap')!), la = ds.find((k) => k.kieu !== 'xoay' || !LA_SERVO(k.dongCo?.loai));
    if (la) return { loi: `Khớp ${la.ten} không phải khớp xoay bằng servo. M-Lab chưa tự tính góc được cho kiểu khớp này.` };
    const x = new DongHoc(ds, tay[0]), w = xet.theGioi({}, cho), tam = tamKep(tay[0]), dat = (m: Matrix4) => tam.clone().applyMatrix4(m);
    x.p0 = dat(w.get(tay[0].id)!); x.a0 = new Vector3(1, 0, 0).transformDirection(w.get(tay[0].id)!); x.b0 = new Vector3(0, 1, 0).transformDirection(w.get(tay[0].id)!);
    x.truc = chuoi.map((i, j) => { const { khung: c, so, dc } = khung[i].cha!, m = w.get(khung[c].goc.id)!.clone().multiply(so), k = ds[j]; return { u: new Vector3(...dc.n).transformDirection(m), p: new Vector3(...dc.p).applyMatrix4(m), min: k.min, max: k.max, q0: k.gt, dau: 1 }; });
    // Chiều quay dương của khớp có thể ngược với trục, thử một góc rồi so với hình thật
    x.truc.forEach((t, j) => { const q = x.gocNghi(), v = t.q0 + 20 > t.max ? t.q0 - 20 : t.q0 + 20; q[j] = v; const m = xet.theGioi({ [ds[j].id]: v }, cho).get(tay[0].id)!, a = new Vector3(1, 0, 0).transformDirection(m), p = dat(m), sai = () => { const r = x.xuoi(q); return r.p.distanceTo(p) + r.a.distanceTo(a) * 100; }, s1 = sai(); t.dau = -1; if (sai() > s1) t.dau = 1; });
    const so = (i: number, co: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / co)) { f /= co; r += f * (i % co); } return r; };
    x.mau = Array.from({ length: SO_MAU - 1 }, (_, i) => x.truc.map((t, j) => t.min + (0.08 + 0.84 * so(i + 1, [2, 3, 5, 7, 11, 13, 17, 19][j % 8])) * (t.max - t.min)));
    return x;
  }
  gocNghi() { return this.truc.map((t) => t.q0); }
  q(goc: Goc) { return this.khop.map((k) => Math.min(k.max, Math.max(k.min, goc[k.id] ?? k.gt))); }
  goc(q: number[]): Goc { return Object.fromEntries(this.khop.map((k, i) => [k.id, q[i]])); }
  /** Vị trí tâm kẹp, hướng ngón tay (a), phương nối hai ngón (b), và chỗ hiện tại của từng trục khớp. */
  xuoi(q: number[]) {
    const p = this.p0.clone(), a = this.a0.clone(), b = this.b0.clone(), tr = this.truc.map((t) => ({ u: t.u.clone(), p: t.p.clone() }));
    for (let i = q.length - 1; i >= 0; i--) { const t = this.truc[i], g = (q[i] - t.q0) * RAD * t.dau, xoay = (v: Vector3) => v.sub(t.p).applyAxisAngle(t.u, g).add(t.p); xoay(p); a.applyAxisAngle(t.u, g); b.applyAxisAngle(t.u, g); for (let j = i + 1; j < q.length; j++) { xoay(tr[j].p); tr[j].u.applyAxisAngle(t.u, g); } }
    return { p, a, b, tr };
  }
  tam(goc: Goc): V3 { return this.xuoi(this.q(goc)).p.toArray(); }
  /** Dò dần có giảm chấn: mỗi vòng nhích cả bộ khớp cho lệch ít đi. Bước nào làm lệch nhiều hơn thì bỏ và nhích nhẹ lại. */
  giai(den: Vector3, tu: number[], rang: Huong = 'tu-chon', boHan = false, soVong = 60): Nghiem {
    const { huong = 'tu-chon', b, az, bz } = typeof rang === 'string' ? { huong: rang } as Exclude<Huong, string> : rang, n = tu.length, min = this.truc.map((t) => (boHan ? (t.min + t.max) / 2 - 180 : t.min)), max = this.truc.map((t) => (boHan ? (t.min + t.max) / 2 + 180 : t.max)); let q = tu.map((v, i) => Math.min(max[i], Math.max(min[i], v))), giam = 1;
    const do_ = (q: number[]) => { const f = this.xuoi(q), e = [den.x - f.p.x, den.y - f.p.y, den.z - f.p.z]; if (huong === 'xuong') e.push(-f.a.x * NANG_HUONG, -f.a.y * NANG_HUONG, (-1 - f.a.z) * NANG_HUONG); if (huong === 'ngang') e.push(-f.a.z * NANG_HUONG); if (b) e.push((b.x - f.b.x) * NANG_HUONG, (b.y - f.b.y) * NANG_HUONG, (b.z - f.b.z) * NANG_HUONG); if (az !== undefined) e.push((az - f.a.z) * NANG_HUONG); if (bz !== undefined) e.push((bz - f.b.z) * NANG_HUONG); return { f, e, s: e.reduce((a, x) => a + x * x, 0) }; };
    let c = do_(q);
    for (let vong = 0; vong < soVong && c.s > 0.0025; vong++) {
      // Khớp i nhích 1 rad thì tâm kẹp và hướng tay đổi bao nhiêu
      const J = c.f.tr.map((t, i) => { const v = t.u.clone().cross(c.f.p.clone().sub(t.p)), h = t.u.clone().cross(c.f.a).multiplyScalar(NANG_HUONG), l = t.u.clone().cross(c.f.b).multiplyScalar(NANG_HUONG), d = this.truc[i].dau; return [v.x * d, v.y * d, v.z * d, ...(huong === 'xuong' ? [h.x * d, h.y * d, h.z * d] : huong === 'ngang' ? [h.z * d] : []), ...(b ? [l.x * d, l.y * d, l.z * d] : []), ...(az !== undefined ? [h.z * d] : []), ...(bz !== undefined ? [l.z * d] : [])]; });
      const kep = new Set<number>(); let moi = q;
      for (let lan = 0; lan < n; lan++) {
        const ds = J.map((_, i) => i).filter((i) => !kep.has(i)); if (!ds.length) break;
        const d = giaiHe(ds.map((i) => [...ds.map((j) => J[i].reduce((s, x, k) => s + x * J[j][k], 0) + (i === j ? giam * giam * 40 : 0)), J[i].reduce((s, x, k) => s + x * c.e[k], 0)])); let them = false; moi = [...q];
        // Khớp đã chạm giới hạn mà còn muốn quay tiếp thì giữ yên, tính lại với các khớp kia
        ds.forEach((i, r) => { const v = q[i] + Math.max(-0.6, Math.min(0.6, d[r])) / RAD; moi[i] = Math.min(max[i], Math.max(min[i], v)); if (moi[i] === q[i] && v !== q[i]) { kep.add(i); them = true; } }); if (!them) break;
      }
      const m = do_(moi); if (m.s < c.s) { q = moi; c = m; giam = Math.max(0.02, giam * 0.4); } else { giam *= 3; if (giam > 1e4) break; }
    }
    const lech = c.f.p.distanceTo(den), lechHuong = Math.sqrt(Math.max(0, c.s - lech * lech)); return { q, lech, dat: lech < SAI && lechHuong < SAI_HUONG, p: c.f.p };
  }
  /** Mọi cách khác nhau để tới điểm, cộng cách tới gần nhất. Gần góc `tu` thì được thử trước. */
  *moiCach(den: Vector3, tu: number[], huong: Huong, boHan = false): Generator<void, { ds: number[][]; gan: Nghiem }> {
    const ds: number[][] = []; let gan: Nghiem | null = null;
    for (const m of [tu, ...this.mau]) { const r = this.giai(den, m, huong, boHan); if (!gan || r.lech < gan.lech) gan = r; if (r.dat && !ds.some((q) => q.every((v, i) => Math.abs(v - r.q[i]) < 8))) ds.push(r.q); yield; }
    return { ds, gan: gan! };
  }
}
/** Khử dần hệ phương trình bậc nhất, mỗi hàng có cột cuối là vế phải. */
function giaiHe(A: number[][]): number[] {
  const n = A.length;
  for (let i = 0; i < n; i++) { let b = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[b][i])) b = r; [A[i], A[b]] = [A[b], A[i]]; for (let r = 0; r < n; r++) if (r !== i) { const h = A[r][i] / A[i][i]; for (let k = i; k <= n; k++) A[r][k] -= h * A[i][k]; } }
  return A.map((h, i) => h[n] / h[i]);
}
/** Chạy một phép tính chia đoạn cho tới hết. */
export function het<T>(g: Generator<unknown, T>): T { for (;;) { const r = g.next(); if (r.done) return r.value; } }
