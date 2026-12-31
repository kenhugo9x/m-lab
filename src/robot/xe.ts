import { Matrix4, Quaternion, Vector3 } from 'three';
import { dsKhop, type KhopDong } from './dieu-khien';
import type { Goc, KT, Mon } from './kieu';
import { theGioi, timDiem } from './lap-rap';
import { diemThap, type Cham } from './va-cham';
import { XetDong, type TrangThaiVat } from './xet-dong';

/** Bánh đang quay thì đẩy xe về đâu. Chỉ suy từ chiều quay và chỗ lắp bánh. */
export function huongXe(mon: Mon[], rpm: Record<string, number>, motBanh = false): string {
  const w = theGioi(mon), banh = dsKhop(mon).filter((k) => k.kieu === 'quay').flatMap((k) => {
    const m = mon.find((x) => x.id === k.con)!, b = m.loai.startsWith('banh-xe') ? m : mon.find((x) => x.id === m.gan!.cha && x.loai.startsWith('banh-xe')); if (!b) return [];
    const cha = mon.find((x) => x.id === m.gan!.cha)!, truc = new Vector3(...timDiem(cha, m.gan!.diemCha)!.n).transformDirection(w.get(cha.id)!); if (Math.abs(truc.z) > 0.3) return [];
    // Trục quay chiều dương nhìn từ đầu trục là ngược kim đồng hồ. Bánh lăn trên bàn thì tâm bánh đi theo trục nhân có hướng với phương đứng
    return [{ k, tam: new Vector3().setFromMatrixPosition(w.get(b.id)!), v: truc.cross(new Vector3(0, 0, 1)).multiplyScalar(((rpm[k.id] ?? 0) / 60) * Math.PI * Number(b.kt.dk)) }];
  });
  if (banh.length < 2) return '';
  const giua = banh.reduce((s, b) => s.add(b.tam), new Vector3()).divideScalar(banh.length), bi = mon.find((m) => m.loai === 'bi-cau'), ngang = banh[1].tam.clone().sub(banh[0].tam).setZ(0).normalize(), truoc = new Vector3(0, 0, 1).cross(ngang).normalize();
  // Phía có bánh bi là đầu xe, không có thì lấy chiều X dương
  const dau = bi ? new Vector3().setFromMatrixPosition(w.get(bi.id)!).sub(giua) : new Vector3(1, 0.001, 0); if (truoc.dot(dau) < 0) truoc.negate();
  const v = banh.map((b) => b.v.dot(truoc)), chay = v.filter((x) => Math.abs(x) > 0.5);
  if (!chay.length) return ''; if (motBanh) return chay[0] > 0 ? 'Tiến' : 'Lùi';
  const trai = new Vector3(0, 0, 1).cross(truoc), ben = (s: number) => { const d = v.filter((_, i) => Math.sign(banh[i].tam.clone().sub(giua).dot(trai)) === s); return d.length ? d.reduce((a, x) => a + x, 0) / d.length : 0; }, [l, r] = [ben(1), ben(-1)], lon = Math.max(Math.abs(l), Math.abs(r));
  if (Math.abs(l - r) < 0.1 * lon) return l > 0 ? 'Xe tiến' : 'Xe lùi';
  if (Math.abs(l + r) < 0.1 * lon) return l < r ? 'Xe quay tại chỗ sang trái' : 'Xe quay tại chỗ sang phải';
  return `Xe ${l + r > 0 ? 'tiến' : 'lùi'}, ${(l < r) === (l + r > 0) ? 'rẽ trái' : 'rẽ phải'}`;
}

/** Đổi tỉ số hộp số thì số vòng ở trục ra đổi theo, coi động cơ bên trong giữ nguyên. */
export const doiTiSo = (kt: KT, moi: number): KT => ({ tiSo: moi, rpm: Math.min(30_000, Math.max(1, Math.round(((Number(kt.rpm) * Number(kt.tiSo)) / moi) * 10) / 10)) });
/** Bánh nằm bên trái hay bên phải khi nhìn theo hướng xe tiến. */
export function benBanh(mon: Mon[], k: KhopDong): 'trai' | 'phai' { const c = huongXe(mon, { [k.id]: 100 }, true) === 'Tiến' ? 1 : -1; return /sang trái|rẽ trái/.test(huongXe(mon, { [k.id]: c * 100 })) ? 'phai' : 'trai'; }
/** Số hiện trên bảng: tốc độ, tốc độ quay, chỗ đứng và khoảng cách hai bánh ngoài cùng. */
export function tinhXe(mon: Mon[], goc: Goc, vat: TrangThaiVat, rpm: Record<string, number>) {
  const xet = boXet(mon), xe = new XeChay(xet, goc, vat); if (!xe.goc) return null; const m = xet.theGioi(goc, vat.cho).get(xe.goc.id)!, { vx, vy, o } = xe.vanToc(m, rpm), g = xe.giuaBanh(m), p = new Vector3().setFromMatrixPosition(m);
  return { x: g.x, y: g.y, toc: Math.hypot(vx - o * (g.y - p.y), vy + o * (g.x - p.x)), quay: (o * 180) / Math.PI, rong: xe.rong };
}
let nhoXet: XetDong | null = null; const boXet = (mon: Mon[]) => (nhoXet?.mon === mon ? nhoXet : (nhoXet = new XetDong(mon)));

/* ---------- Xe đi thật trên mặt bàn ---------- */
/** Mặt bàn cho xe chạy: hình vuông, mỗi phía cách tâm chừng này mm. M-Lab tự chọn, tức bàn 2,4 × 2,4 m. */
export const MEP = 1200;
export interface DuongDi { /** Quãng đường, mm */ quang: number; /** Góc đã quay, độ, dương là sang trái */ goc: number; vet: [number, number][] }
export const DI_TRONG: DuongDi = { quang: 0, goc: 0, vet: [] };
interface Banh { id: string; tam: Vector3; truc: Vector3; chuVi: number }
/** Hai bánh lăn không trượt thì thân xe đi đâu: mỗi bánh đi dọc hướng lăn đúng quãng nó lăn được, và không đi ngang. Giải ra vận tốc và tốc độ quay của xe. */
export class XeChay {
  dung: { chu: string; cham: Cham[] } | null = null; di: DuongDi; readonly goc: Mon | null = null; private banh: Banh[] = []; private cham0: Vector3[] = []; private ids = new Set<string>(); private giua = new Vector3();
  constructor(private xet: XetDong, goc: Goc, vat: TrangThaiVat, di: DuongDi = DI_TRONG) {
    this.di = di; const { mon } = xet, khop = xet.khop.filter((k) => k.kieu === 'quay'); if (khop.length < 2) return;
    const tim = (id: string) => mon.find((m) => m.id === id)!, dinh = (id: string) => { let m = tim(id); while (m.gan) m = tim(m.gan.cha); return m; }, g = dinh(khop[0].con), w = xet.theGioi(goc, vat.cho), nguoc = w.get(g.id)!.clone().invert();
    const banh = khop.flatMap((k): Banh[] => {
      const con = tim(k.con), b = con.loai.startsWith('banh-xe') ? con : tim(con.gan!.cha), cha = tim(con.gan!.cha); if (!b.loai.startsWith('banh-xe') || dinh(con.id) !== g) return [];
      const truc = new Vector3(...timDiem(cha, con.gan!.diemCha)!.n).transformDirection(w.get(cha.id)!), tam = new Vector3(0, 0, Number(b.kt.rong) / 2).applyMatrix4(w.get(b.id)!); if (con !== b) truc.negate();
      // Chỉ bánh đang chạm bàn mới đẩy được xe
      if (Math.abs(truc.z) > 0.3 || Math.abs(tam.z - Number(b.kt.dk) / 2) > 1.5) return [];
      return [{ id: k.id, tam: tam.applyMatrix4(nguoc), truc: truc.transformDirection(nguoc), chuVi: Math.PI * Number(b.kt.dk) }];
    });
    if (banh.length < 2) return;
    this.goc = g; this.banh = banh; this.giua = banh.reduce((s, b) => s.add(b.tam), new Vector3()).divideScalar(banh.length); mon.forEach((m) => { if (m.loai !== 'hop-gap' && dinh(m.id) === g) this.ids.add(m.id); });
    this.cham0 = [...this.ids].flatMap((id) => diemThap(tim(id), w.get(id)!)).filter((p) => p.z < 1).map((p) => p.applyMatrix4(nguoc));
  }
  giuaBanh(m: Matrix4) { return this.giua.clone().applyMatrix4(m); }
  /** Khoảng cách giữa hai bánh, đo dọc theo trục, mm */
  get rong() { const t = this.banh[0].truc, d = this.banh.map((b) => b.tam.dot(t)); return Math.max(...d) - Math.min(...d); }
  /** Vận tốc của gốc xe (mm/s) và tốc độ quay (rad/s) theo số vòng của từng bánh. */
  vanToc(m: Matrix4, rpm: Record<string, number>): { vx: number; vy: number; o: number } {
    const A = [0, 0, 0, 0, 0, 0, 0, 0, 0], B = [0, 0, 0], g = new Vector3().setFromMatrixPosition(m), them = (nx: number, ny: number, r: Vector3, v: number) => { const h = [nx, ny, -nx * r.y + ny * r.x]; for (let i = 0; i < 3; i++) { B[i] += h[i] * v; for (let j = 0; j < 3; j++) A[i * 3 + j] += h[i] * h[j]; } };
    for (const b of this.banh) { const t = b.truc.clone().transformDirection(m), r = b.tam.clone().applyMatrix4(m).sub(g), l = Math.hypot(t.x, t.y); them(t.y / l, -t.x / l, r, ((rpm[b.id] ?? 0) / 60) * b.chuVi); them(t.x / l, t.y / l, r, 0); }
    // Bốn bánh trở lên thì không khớp tuyệt đối, lấy chuyển động trượt ít nhất
    const d = (a: number[]) => a[0] * (a[4] * a[8] - a[5] * a[7]) - a[1] * (a[3] * a[8] - a[5] * a[6]) + a[2] * (a[3] * a[7] - a[4] * a[6]), D = d(A); if (Math.abs(D) < 1e-6) return { vx: 0, vy: 0, o: 0 };
    const cot = (c: number) => d(A.map((x, i) => (i % 3 === c ? B[Math.floor(i / 3)] : x))) / D; return { vx: cot(0), vy: cot(1), o: cot(2) };
  }
  /** Đi tiếp `giay` giây. Sắp tới mép bàn hoặc sắp đụng vật thì dừng ở chỗ còn an toàn. Không ghi gì vào bài. */
  buoc(goc: Goc, vat: TrangThaiVat, rpm: Record<string, number>, giay: number): TrangThaiVat {
    this.dung = null; const g = this.goc; if (!g || !this.banh.some((b) => rpm[b.id])) return vat;
    const p = new Vector3(), q = new Quaternion(), luu = (m: Matrix4) => { m.decompose(p, q, new Vector3()); return { p: p.toArray(), q: [q.x, q.y, q.z, q.w] as Mon['q'] }; };
    let w = this.xet.theGioi(goc, vat.cho), m = w.get(g.id)!.clone(); const { vx, vy, o } = this.vanToc(m, rpm), nhanh = Math.hypot(vx, vy) + Math.abs(o) * 80, n = Math.max(1, Math.ceil((nhanh * giay) / 2)), h = giay / n, quay = new Matrix4().makeRotationZ(o * h);
    const cho = this.xet.hopTren(this.ids, w), ids = new Set([...this.ids, ...cho.map((x) => x.id), ...Object.keys(vat.kep)]); let v = new Vector3(vx, vy, 0).applyMatrix4(new Matrix4().makeRotationZ((o * h) / 2)), { quang, goc: gocQuay, vet } = this.di;
    for (let i = 0; i < n; i++) {
      const g0 = new Vector3().setFromMatrixPosition(m), D = new Matrix4().makeTranslation(g0.x + v.x * h, g0.y + v.y * h, 0).multiply(quay).multiply(new Matrix4().makeTranslation(-g0.x, -g0.y, 0)), moi = D.clone().multiply(m);
      if (this.cham0.some((c) => { const x = c.clone().applyMatrix4(moi), t = Math.max(Math.abs(x.x), Math.abs(x.y)), cu = c.clone().applyMatrix4(m); return t > MEP && t > Math.max(Math.abs(cu.x), Math.abs(cu.y)); })) { this.dung = { chu: 'Xe đã tới mép bàn nên dừng lại, đi tiếp là rơi.', cham: [] }; break; }
      let vatMoi: TrangThaiVat = { ...vat, cho: { ...vat.cho, [g.id]: luu(moi) } }; for (const x of cho) vatMoi = { ...vatMoi, cho: { ...vatMoi.cho, [x.id]: luu(D.clone().multiply(w.get(x.id)!)) } };
      if (Object.keys(vat.kep).length) vatMoi = this.xet.gap(goc, vatMoi).vat;
      const w2 = this.xet.theGioi(goc, vatMoi.cho), c = this.xet.chamNgoai(ids, w2);
      if (c.length) { const w1 = this.xet.chamNgoai(ids, w); if (c.some((x) => x.sau > (w1.find((y) => y.a === x.a && y.b === x.b)?.sau ?? 0) + 0.05)) { this.dung = { chu: '', cham: c }; break; } }
      const a = this.giua.clone().applyMatrix4(m), b = this.giua.clone().applyMatrix4(moi); quang += a.distanceTo(b); gocQuay += (o * h * 180) / Math.PI;
      if (!vet.length) vet = [[a.x, a.y]]; const c0 = vet[vet.length - 1]; if (Math.hypot(b.x - c0[0], b.y - c0[1]) >= 5) vet = [...vet.slice(-1999), [b.x, b.y]];
      vat = vatMoi; w = w2; m = moi; v = v.applyMatrix4(quay);
    }
    this.di = { quang, goc: gocQuay, vet }; return vat;
  }
}
