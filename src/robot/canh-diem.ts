import { BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Group, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial, SphereGeometry, Vector3, type PerspectiveCamera, type Ray, type Scene } from 'three';
import type { V3 } from './kieu';

const MAU: [string, V3][] = [['#c8372d', [1, 0, 0]], ['#1f8a4c', [0, 1, 0]], ['#2563b8', [0, 0, 1]]];
/** Mũi tên dài chừng này phần chiều cao màn hình, xa hay gần cũng thấy như nhau. */
const DAI = 0.17;
export type TruKeo = 0 | 1 | 2 | 'tam';
/** Phần vẽ của mục Đi tới điểm: chấm đích, ba mũi tên để kéo, robot mờ ở tư thế đích, đường tay gắp sẽ đi. */
export class LopDiem {
  private nhom = new Group(); private ten: Group[] = []; private bi: Mesh; private bo: Mesh; private moc = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ color: '#40504a', depthTest: false, transparent: true, opacity: 0.7 }));
  private vlMo = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false }); private ma: InstancedMesh[] = []; private duong = new LineSegments(new BufferGeometry(), new LineBasicMaterial({ vertexColors: true, depthTest: false }));
  private hat = new Points(new BufferGeometry(), new PointsMaterial({ size: 5 * Math.min(devicePixelRatio, 2), sizeAttenuation: false, vertexColors: true, depthTest: false }));
  p: Vector3 | null = null; private keoDuoc = false; private rac: { dispose(): void }[] = [];
  constructor(private s: Scene, private may: PerspectiveCamera) {
    const vl = (mau: string) => { const m = new MeshBasicMaterial({ color: mau, depthTest: false, transparent: true }); this.rac.push(m); return m; }, hinh = <T extends BufferGeometry>(g: T) => { this.rac.push(g); return g; };
    this.bi = new Mesh(hinh(new SphereGeometry(0.1, 20, 14)), vl('#e08a00')); this.bo = new Mesh(hinh(new SphereGeometry(0.13, 20, 14)), vl('#ffffff')); this.bo.renderOrder = 8; this.bi.renderOrder = 9;
    const than = hinh(new CylinderGeometry(0.022, 0.022, 0.72, 10)), mui = hinh(new ConeGeometry(0.075, 0.22, 16));
    for (const [mau, h] of MAU) { const g = new Group(), v = vl(mau), a = new Mesh(than, v), b = new Mesh(mui, v); a.position.y = 0.44; b.position.y = 0.89; a.renderOrder = b.renderOrder = 8; g.add(a, b); g.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...h)); this.ten.push(g); this.nhom.add(g); }
    this.nhom.add(this.bo, this.bi); this.nhom.visible = this.moc.visible = this.duong.visible = false; this.moc.renderOrder = this.duong.renderOrder = 7; this.moc.frustumCulled = this.duong.frustumCulled = false; this.hat.renderOrder = 7; this.hat.frustumCulled = false; this.hat.visible = false; s.add(this.nhom, this.moc, this.duong, this.hat);
  }
  huy() { this.boMo(); this.rac.forEach((x) => x.dispose()); this.vlMo.dispose(); }
  private dat(o: LineSegments | Points, vi: number[], mau?: number[]) { o.geometry.dispose(); o.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(vi), 3)); if (mau) o.geometry.setAttribute('color', new BufferAttribute(new Float32Array(mau), 3)); o.visible = vi.length > 0; }
  datDiem(p: V3 | null, keoDuoc: boolean) {
    this.p = p && new Vector3(...p); this.keoDuoc = keoDuoc; this.nhom.visible = !!p; this.ten.forEach((g) => (g.visible = keoDuoc)); if (p) this.nhom.position.set(...p);
    // Đường dóng xuống bàn để thấy điểm nằm ở đâu, cao bao nhiêu
    this.dat(this.moc, p ? [...p, p[0], p[1], 0.4, p[0] - 9, p[1], 0.4, p[0] + 9, p[1], 0.4, p[0], p[1] - 9, 0.4, p[0], p[1] + 9, 0.4] : []); this.canhCo();
  }
  private co() { return this.p ? 2 * Math.tan((this.may.fov * Math.PI) / 360) * this.may.position.distanceTo(this.p) * DAI : 1; }
  /** Gọi trước mỗi lần vẽ, vì phóng to thu nhỏ làm đổi cỡ mũi tên. */
  canhCo() { if (this.p) this.nhom.scale.setScalar(this.co()); }
  /** Chỗ của đầu mũi tên trên bàn. */
  dau(i: 0 | 1 | 2) { return this.p!.clone().addScaledVector(new Vector3(...MAU[i][1]), this.co() * 0.85); }
  /** Ngón tay hoặc chuột đang ở trên mũi tên nào. Kéo chấm giữa thì điểm trượt ngang, giữ nguyên độ cao. */
  trung(x: number, y: number, xa: number, raMan: (v: Vector3) => { x: number; y: number }): TruKeo | null {
    if (!this.p || !this.keoDuoc) return null; const t = raMan(this.p), kq: [TruKeo, number][] = [['tam', Math.hypot(t.x - x, t.y - y) + 2]];
    ([0, 1, 2] as const).forEach((i) => { const d = raMan(this.dau(i)), dx = d.x - t.x, dy = d.y - t.y, l = dx * dx + dy * dy; if (l < 200) return; const u = Math.min(1.15, ((x - t.x) * dx + (y - t.y) * dy) / l); if (u > 0.3) kq.push([i, Math.hypot(t.x + dx * u - x, t.y + dy * u - y)]); });
    kq.sort((a, b) => a[1] - b[1]); return kq[0][1] < xa ? kq[0][0] : null;
  }
  /** Con trỏ ứng với chỗ nào trên trục hoặc trên mặt phẳng ngang qua điểm `goc`. */
  static theo(tia: Ray, truc: TruKeo, goc: Vector3): Vector3 | null {
    if (truc === 'tam') { if (Math.abs(tia.direction.z) < 0.02) return null; const t = (goc.z - tia.origin.z) / tia.direction.z; return t > 0 ? tia.at(t, new Vector3()) : null; }
    const u = new Vector3(...MAU[truc][1]), w = goc.clone().sub(tia.origin), b = u.dot(tia.direction), d = 1 - b * b; if (d < 0.002) return null; return goc.clone().addScaledVector(u, (b * w.dot(tia.direction) - w.dot(u)) / d);
  }
  private boMo() { this.ma.forEach((m) => { this.s.remove(m); m.dispose(); }); this.ma = []; }
  /** Robot mờ: chỉ vẽ những món sẽ đổi chỗ. Món có vấn đề thì màu đỏ. */
  datMo(ds: { hinh: BufferGeometry; w: Matrix4[]; do_: boolean[] }[]) {
    this.boMo(); const do_ = new Color(4, 0.3, 0.25), thuong = new Color(1, 1, 1);
    for (const g of ds) if (g.w.length) { const m = new InstancedMesh(g.hinh, this.vlMo, g.w.length); g.w.forEach((w, i) => { m.setMatrixAt(i, w); m.setColorAt(i, g.do_[i] ? do_ : thuong); }); m.renderOrder = 4; m.frustumCulled = false; this.s.add(m); this.ma.push(m); }
  }
  /** Đường tâm kẹp sẽ đi. Từ chỗ `chan` trở đi là màu đỏ. */
  duongCu: V3[] = [];
  datDuong(ds: V3[], chan = Infinity) { if (ds === this.duongCu && ds.length) return; this.duongCu = ds; const vi: number[] = [], mau: number[] = [], xanh = new Color('#2563b8'), do_ = new Color('#d3241a'); for (let i = 1; i < ds.length; i++) { vi.push(...ds[i - 1], ...ds[i]); const c = i >= chan ? do_ : xanh; mau.push(c.r, c.g, c.b, c.r, c.g, c.b); } this.dat(this.duong, vi, mau);
    // Chấm cách nhau 10 mm cho dễ thấy đường
    const hv: number[] = [], hm: number[] = []; let xa = 10; for (let i = 1; i < ds.length; i++) { xa += Math.hypot(...ds[i].map((v, j) => v - ds[i - 1][j])); if (xa >= 10) { xa = 0; const c = i >= chan ? do_ : xanh; hv.push(...ds[i]); hm.push(c.r, c.g, c.b); } } this.dat(this.hat, hv, hm); }
  thongKe() { return { mo: this.ma.reduce((s, m) => s + m.count, 0), diem: this.p?.toArray() ?? null, duong: this.duong.visible ? this.duong.geometry.getAttribute('position').count / 2 : 0 }; }
}
