import { AmbientLight, BufferAttribute, BufferGeometry, CanvasTexture, Color, DirectionalLight, DynamicDrawUsage, HemisphereLight, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, MeshLambertMaterial, PerspectiveCamera, Plane, Points, PointsMaterial, Raycaster, Scene, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, Matrix4 as M4 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { timLoai } from './danh-muc';
import { hopBao, layHinh, maTranDong } from './hinh';
import { bao, dungRobot, monHien, type DangLap } from './kho';
import { LopDiem, type TruKeo } from './canh-diem';
import { boDiem, chamDiem, datDiem, dungDiem, kepNay, thaDiem } from './diem';
import { dungThu, dungXem } from './thu';
import { boSuc, type SucNang, type Muc } from './suc-nang';
import { MEP } from './xe';
import { vatCua } from './va-cham';
import { XetDong } from './xet-dong';
import { cum, diemCua, diemVaoTruc, gocCum, hopCum, theGioi, xetHop, type Dau } from './lap-rap';
import type { Diem, Mon, V3 } from './kieu';

const NEN = '#eef2ee';
const MAU_MUC: Record<Muc, string> = { xanh: '#17935a', vang: '#e0ac00', cam: '#e8700f', do: '#d3241a', thieu: '#6b7a73' };
export const vatLieu = () => new MeshLambertMaterial({ vertexColors: true });
export function denSang(s: Scene) { s.add(new HemisphereLight('#ffffff', '#9aa8a0', 2.1), new AmbientLight('#ffffff', 0.35)); const d = new DirectionalLight('#ffffff', 1.9); d.position.set(-120, -220, 320); s.add(d); }
function duong(ds: V3[], mau: string, mo = 1) { const g = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(ds.flat()), 3)); return new LineSegments(g, new LineBasicMaterial({ color: mau, transparent: mo < 1, opacity: mo })); }
function chuNoi(chu: string, mau: string, co: number) {
  const c = document.createElement('canvas'), r = Math.max(64, chu.length * 30 + 16); c.width = r; c.height = 64;
  const x = c.getContext('2d')!; x.font = 'bold 46px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = '#fff'; x.strokeText(chu, r / 2, 34); x.fillStyle = mau; x.fillText(chu, r / 2, 34);
  const anh = new CanvasTexture(c); anh.colorSpace = SRGBColorSpace;
  const s = new Sprite(new SpriteMaterial({ map: anh, alphaTest: 0.2, sizeAttenuation: false })); s.scale.set((co * r) / 64, co, 1); return s;
}
export const TRUC = [['X', '#c8372d', [1, 0, 0]], ['Y', '#1f8a4c', [0, 1, 0]], ['Z', '#2563b8', [0, 0, 1]]] as [string, string, V3][];
interface ChamManHinh { x: number; y: number; w: Vector3; n: Vector3; d: Diem; mon: string }
export interface NhanDiem { mon: string; diem: Diem; hop: string | null }

/** Bàn 3D. Chỉ vẽ lại khi có gì thay đổi, để máy không nóng. */
export class Canh {
  private r: WebGLRenderer; private s = new Scene(); private may = new PerspectiveCamera(40, 1, 5, 12000); private dk: OrbitControls;
  /** Vừa canh cả robot xong mà người dùng chưa đổi góc nhìn: khung đổi cỡ thì canh lại. */
  private tuVua = false;
  private luoi = new Map<string, InstancedMesh>(); private aiO = new Map<InstancedMesh, string[]>(); private phan = new Map<InstancedMesh, number>(); private bo: XetDong | null = null; private vl = vatLieu();
  private vien = duong([], '#e08a00'); private cham: Points; private dsCham: NhanDiem[] = [];
  private w = new Map<string, Matrix4>(); private hen = 0; private tia = new Raycaster(); private go: (() => void)[] = [];
  private chamCu: { x: number; y: number; id: number; trung: string | null; keo: null | { z: Plane; dau: Vector3; goc: Map<string, V3>; dong: ChamManHinh[]; cum: Set<string>; da: boolean }; loai: string } | null = null;
  private ngon = new Set<number>(); private goiY: { a: Dau; b: Dau; hop: string | null } | null = null;
  /** Trọng tâm, vùng chân đế, màu tải của từng khớp, vệt đường xe đi. Bộ tính chỉ dựng lại khi robot đổi. */
  private diem: LopDiem; private keoDiem: { id: number; truc: TruKeo; lech: Vector3; goc: Vector3; x: number; y: number; da: boolean } | null = null;
  private suc: SucNang | null = null; private net = duong([], '#fff'); private cham3 = new Points(); private vetXe = duong([], '#7a45b0'); private sanXe: LineSegments; private xeCu: Vector3 | null = null;
  /** Số lần đã vẽ, dùng khi kiểm thử để chắc bàn đứng yên thì không vẽ */
  lanVe = 0;

  constructor(private khung: HTMLElement, private bamDiem: (ds: NhanDiem[]) => void, private noi: (chu: string) => void) {
    this.r = new WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setClearColor(NEN);
    const c = this.r.domElement; c.className = 'canh-3d'; c.tabIndex = 0; c.setAttribute('aria-label', 'Bàn thiết kế robot 3D'); c.setAttribute('role', 'application'); khung.prepend(c);
    this.may.up.set(0, 0, 1); denSang(this.s);
    const nho: V3[] = [], to: V3[] = [];
    for (let i = -30; i <= 30; i++) (i % 5 ? nho : to).push([i * 10, -300, 0], [i * 10, 300, 0], [-300, i * 10, 0], [300, i * 10, 0]);
    this.s.add(duong(nho, '#d3ddd5'), duong(to, '#a9bab0'));
    for (const [ten, mau, h] of TRUC) { const d = duong([[0, 0, 0.1], [h[0] * 100, h[1] * 100, h[2] * 100 + 0.1]], mau), t = chuNoi(ten, mau, 0.045); (d.material as LineBasicMaterial).linewidth = 2; t.position.set(h[0] * 108, h[1] * 108, h[2] * 108); this.s.add(d, t); }
    for (const x of [50, 100, 150, 200, 250, 300]) for (const [px, py] of [[x, -8], [-8, x]]) { const t = chuNoi(String(x), '#6b7a73', 0.026); t.position.set(px, py, 0); this.s.add(t); }
    this.diem = new LopDiem(this.s, this.may);
    this.vien.visible = false; (this.vien.material as LineBasicMaterial).depthTest = false; this.vien.renderOrder = 5; this.vien.frustumCulled = false; this.s.add(this.vien);
    const tron = document.createElement('canvas'); tron.width = tron.height = 32; const v = tron.getContext('2d')!; v.fillStyle = '#fff'; v.beginPath(); v.arc(16, 16, 15, 0, 7); v.fill(); v.fillStyle = '#000'; v.globalCompositeOperation = 'source-atop'; v.lineWidth = 4; v.strokeStyle = '#ffffff'; v.stroke();
    this.cham = new Points(new BufferGeometry(), new PointsMaterial({ size: 15 * Math.min(devicePixelRatio, 2), sizeAttenuation: false, vertexColors: true, map: new CanvasTexture(tron), transparent: true, alphaTest: 0.4, depthTest: false }));
    this.cham.frustumCulled = false; this.cham.renderOrder = 6; this.cham.visible = false; this.s.add(this.cham);

    // Chạm của mình phải xét trước phần xoay góc nhìn, nên bắt ở khung ngoài, pha đi xuống
    const nghe = <K extends keyof HTMLElementEventMap>(o: HTMLElement | Window, t: K, f: (e: HTMLElementEventMap[K]) => void, capture = false) => { o.addEventListener(t, f as EventListener, { capture }); this.go.push(() => o.removeEventListener(t, f as EventListener, { capture })); };
    nghe(khung, 'pointerdown', (e) => e.target === c && this.xuong(e), true);
    nghe(window, 'pointermove', (e) => this.di(e)); nghe(window, 'pointerup', (e) => this.len(e)); nghe(window, 'pointercancel', (e) => this.len(e, true));
    this.dk = new OrbitControls(this.may, c); this.dk.enableDamping = false; this.dk.minDistance = 25; this.dk.maxDistance = 1800; this.dk.maxPolarAngle = Math.PI * 0.98; this.dk.zoomToCursor = true;
    this.dk.addEventListener('change', () => this.ve()); this.dk.addEventListener('start', () => { this.tuVua = false; });
    (this.net.material as LineBasicMaterial).color.set('#ffffff'); (this.net.material as LineBasicMaterial).vertexColors = true; (this.net.material as LineBasicMaterial).depthTest = false; this.cham3.material = new PointsMaterial({ size: 13 * Math.min(devicePixelRatio, 2), sizeAttenuation: false, vertexColors: true, map: new CanvasTexture(tron), transparent: true, alphaTest: 0.4, depthTest: false });
    const san: V3[] = []; for (let i = -12; i <= 12; i++) if (Math.abs(i) > 3) san.push([i * 100, -MEP, 0], [i * 100, MEP, 0], [-MEP, i * 100, 0], [MEP, i * 100, 0]); else san.push(...([[-MEP, -300], [300, MEP]] as const).flatMap(([a, b]): V3[] => [[i * 100, a, 0], [i * 100, b, 0], [a, i * 100, 0], [b, i * 100, 0]]));
    this.sanXe = duong(san, '#c8d4cb'); const mep = duong([[-MEP, -MEP, 0], [MEP, -MEP, 0], [MEP, -MEP, 0], [MEP, MEP, 0], [MEP, MEP, 0], [-MEP, MEP, 0], [-MEP, MEP, 0], [-MEP, -MEP, 0]], '#b3352d'); this.sanXe.add(mep); this.sanXe.visible = false;
    for (const x of [this.net, this.cham3, this.vetXe]) { x.frustumCulled = false; x.renderOrder = 7; } this.s.add(this.net, this.cham3, this.vetXe, this.sanXe);
    const ro = new ResizeObserver(() => this.doiCo()); ro.observe(khung); this.go.push(() => ro.disconnect());
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.noi('Bàn 3D tạm mất hình vì máy thiếu bộ nhớ. Hãy đóng bớt ứng dụng khác rồi chờ một chút.'); }); c.addEventListener('webglcontextrestored', () => { this.noi(''); this.ve(); });
    this.doiCo(); this.datLaiGoc();
    this.go.push(dungRobot.subscribe((s, cu) => { if (s.mon !== cu.mon || s.chon !== cu.chon || s.lap !== cu.lap || s.cham !== cu.cham) this.capNhat(); if (s.id !== cu.id) { this.datLaiGoc(); this.vua(); } else if (s.dk !== cu.dk) { this.veSuc(); this.ve(); } }));
    this.go.push(dungXem.subscribe((s, cu) => { if (s.dauHieu !== cu.dauHieu) { this.veSuc(); this.ve(); } }));
    this.go.push(dungThu.subscribe((s, cu) => { if (s.xe !== cu.xe && !s.xe.vet.length) { this.capNhat(); if (dungXem.getState().theoXe) this.vua(); } else if (s.chamDong !== cu.chamDong) this.capNhat(); else if (s.goc !== cu.goc || s.vat !== cu.vat) this.capNhatGoc(); }));
    this.go.push(dungDiem.subscribe((s, cu) => { if (s.mo !== cu.mo) this.chuaCho(); if (s.p !== cu.p || s.mo !== cu.mo || s.mo3 !== cu.mo3 || s.kq !== cu.kq) { this.veDiem(); this.ve(); } }));
    this.capNhat(); if (dungRobot.getState().mon.length) this.vua();
  }
  huy() { cancelAnimationFrame(this.hen); this.go.forEach((f) => f()); this.diem.huy(); this.dk.dispose(); this.luoi.forEach((m) => m.dispose()); this.vl.dispose(); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove(); }
  /** Trên điện thoại, dải Đi tới điểm che phần dưới bàn, nên đẩy hình lên để điểm và mũi tên không nằm khuất. */
  private chuaCho() { const { clientWidth: w, clientHeight: h } = this.khung; if (dungDiem.getState().mo && w < 900) this.may.setViewOffset(w, h, 0, Math.min(70, h * 0.11), w, h); else this.may.clearViewOffset(); }
  private doiCo() { const { clientWidth: w, clientHeight: h } = this.khung; if (!w || !h) return; this.r.setSize(w, h); this.may.aspect = w / h; this.chuaCho(); this.may.updateProjectionMatrix(); if (this.tuVua) this.vua(); this.diem.canhCo(); this.r.render(this.s, this.may); }
  ve() { if (!this.hen) this.hen = requestAnimationFrame(() => { this.hen = 0; this.lanVe++; this.diem.canhCo(); this.r.render(this.s, this.may); }); }
  thongKe() { return { lanVe: this.lanVe, lanGoi: this.r.info.render.calls, tamGiac: this.r.info.render.triangles }; }

  /* ---------- Góc nhìn ---------- */
  datLaiGoc() { this.nhin(new Vector3(-0.62, -1, 0.72), new Vector3(20, 10, 20), 330); }
  private nhin(huong: Vector3, tam: Vector3, xa: number) { this.tuVua = false; this.dk.target.copy(tam); this.may.position.copy(tam).addScaledVector(huong.normalize(), xa); this.dk.update(); this.ve(); }
  /** Đưa cả robot vào giữa màn hình, giữ hướng nhìn. */
  vua() {
    const { mon } = dungRobot.getState(); if (!mon.length) return this.datLaiGoc();
    const h = hopCum(monHien(), mon.map((m) => m.id), this.w); for (const m of monHien()) if (timLoai(m.loai)?.dong) h.union(vatCua(m).hop.clone().applyMatrix4(this.w.get(m.id)!));
    const tam = h.getCenter(new Vector3()), bk = h.getSize(new Vector3()).length() / 2, goc = (this.may.fov * Math.PI) / 360;
    this.nhin(this.may.position.clone().sub(this.dk.target), tam, Math.max(110, (bk * 1.12) / Math.sin(Math.min(goc, Math.atan(Math.tan(goc) * this.may.aspect))))); this.tuVua = true;
  }
  nhinTu(huong: 'truoc' | 'tren' | 'phai') { const xa = this.may.position.distanceTo(this.dk.target); this.nhin(new Vector3(...({ truoc: [0, -1, 0.0001], tren: [0, -0.0001, 1], phai: [1, 0, 0.0001] } as const)[huong]), this.dk.target.clone(), xa); }
  phong(he: number) { const v = this.may.position.clone().sub(this.dk.target), d = Math.min(this.dk.maxDistance, Math.max(this.dk.minDistance, v.length() * he)); this.nhin(v, this.dk.target.clone(), d); }
  gocNhin() { return { may: this.may.position.toArray(), tam: this.dk.target.toArray() }; }

  /** Trọng tâm, vùng chân đế và màu tải. Gọi sau khi `w` đã đúng với góc hiện tại. */
  private veSuc() {
    const { mon, dk } = dungRobot.getState(), { goc, vat, ap, xe } = dungThu.getState(); this.suc = boSuc(mon, dk);
    const d: number[] = [], m: number[] = [], p: number[] = [], pm: number[] = [], c = new Color(), net = (a: V3, b: V3, mau: string) => { d.push(...a, ...b); c.set(mau).toArray(m, m.length); c.toArray(m, m.length); }, cham = (a: V3, mau: string) => { p.push(...a); c.set(mau).toArray(pm, pm.length); }, coXe = mon.some((x) => x.loai.startsWith('banh-xe'));
    if (dungXem.getState().dauHieu && (coXe || mon.some((x) => x.gan && x.gan.khop.kieu !== 'co-dinh'))) {
      const v = this.suc.do(goc, vat, this.w), Z = 0.4;
      if (v) {
        const [x, y, z] = v.tam, mau = dk.batChat || v.viec === 'vung' ? '#17935a' : v.viec === 'sat-mep' ? '#c98a00' : '#d3241a';
        if (!dk.batChat) v.vung.forEach((a, i) => { const b = v.vung[(i + 1) % v.vung.length]; net([a[0], a[1], Z], [b[0], b[1], Z], mau); });
        // Đường dóng từ trọng tâm xuống bàn, dấu cộng ở chân đường
        net([x, y, z], [x, y, Z], mau); net([x - 7, y, Z], [x + 7, y, Z], mau); net([x, y - 7, Z], [x, y + 7, Z], mau); cham([x, y, z], '#1f2a28');
        if (!dk.batChat && (v.viec === 'do' || v.viec === 'sat-mep')) { const [hx, hy] = v.huong, dau: V3 = [x + hx * 60, y + hy * 60, Z]; net([x, y, Z], dau, mau); for (const s of [-1, 1]) net(dau, [dau[0] - hx * 14 + s * hy * 9, dau[1] - hy * 14 - s * hx * 9, Z], mau); }
      }
      if (!dk.tatCanh) for (const t of this.suc.tai(goc, vat, ap, this.w)) { const q = new Vector3().setFromMatrixPosition(this.w.get(this.suc.xet.khop.find((k) => k.id === t.id)!.con)!); cham(q.toArray(), MAU_MUC[t.muc]); }
    }
    const dat = (o: LineSegments | Points, vi: number[], ma?: number[]) => { o.geometry.dispose(); o.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(vi), 3)); if (ma) o.geometry.setAttribute('color', new BufferAttribute(new Float32Array(ma), 3)); o.visible = vi.length > 0; };
    dat(this.net, d, m); dat(this.cham3, p, pm); dat(this.vetXe, xe.vet.slice(1).flatMap((b, i) => [xe.vet[i][0], xe.vet[i][1], 0.3, b[0], b[1], 0.3])); this.sanXe.visible = coXe;
    // Góc nhìn đi theo xe
    const nay = v3Xe(this.suc, this.w), { theoXe } = dungXem.getState(); if (nay && this.xeCu && theoXe && xe.vet.length) { const doi = nay.clone().sub(this.xeCu).setZ(0); if (doi.lengthSq() > 1e-6) { this.tuVua = false; /* kéo dần xe vào giữa màn hình */ doi.add(this.xeCu.clone().sub(this.dk.target).setZ(0).multiplyScalar(0.06)); this.dk.target.add(doi); this.may.position.add(doi); this.dk.update(); } } this.xeCu = nay;
  }

  /** Chấm đích, mũi tên, robot mờ của mục Đi tới điểm. */
  private veDiem() {
    const { mo, p, mo3, kq } = dungDiem.getState(), chay = dungThu.getState().viec !== 'nghi'; this.diem.datDiem(mo ? p : null, !chay);
    this.diem.datDuong(mo && !chay ? kq?.duong ?? [] : mo ? this.diem.duongCu : [], kq?.chan);
    if (!mo || !mo3) { this.diem.datMo([]); return; }
    const vat = kq?.cach?.vat ?? dungThu.getState().vat, w = boDiem().c.xet.theGioi(mo3, vat.cho), tay = new Map(monHien().filter((m) => m.loai === 'tay-gap').map((m) => [m.id, timLoai(m.loai)!.dong!(m.kt)])), do_ = new Set([...(kq?.loi?.cham ?? []).flatMap((c) => [c.a, c.b]), ...(kq?.loi?.loai === 'qua-tai' ? kq.cach!.tai.filter((t) => t.pct !== null && t.pct > 100).map((t) => t.servo.id) : [])]);
    this.diem.datMo([...this.aiO].map(([l, ids]) => { const i = this.phan.get(l) ?? -1, ds = ids.filter((id) => w.has(id) && this.w.has(id) && (do_.has(id) || w.get(id)!.elements.some((x, j) => Math.abs(x - this.w.get(id)!.elements[j]) > 0.05))); return { hinh: l.geometry, w: ds.map((id) => (i >= 0 ? w.get(id)!.clone().multiply(maTranDong(tay.get(id)![i])) : w.get(id)!)), do_: ds.map((id) => do_.has(id)) }; }));
  }
  /** Chỗ của điểm đích hoặc đầu mũi tên trên màn hình, và những gì đang vẽ. Dùng khi kiểm thử. */
  xemDiem() { this.may.updateMatrixWorld(); const co = this.diem.p; return { ...this.diem.thongKe(), man: co ? this.raMan(co) : null, ten: co ? ([0, 1, 2] as const).map((i) => this.raMan(this.diem.dau(i))) : [] }; }

  /* ---------- Vẽ món ---------- */
  /** Khớp đang quay: hình không đổi, chỉ đặt lại chỗ của từng món. */
  private capNhatGoc() {
    const { mon, chon } = dungRobot.getState(), { goc, vat } = dungThu.getState(); if (this.bo?.mon !== mon) this.bo = new XetDong(mon);
    this.w = this.bo.theGioi(goc, vat.cho); const tay = new Map(monHien().filter((m) => m.loai === 'tay-gap').map((m) => [m.id, timLoai(m.loai)!.dong!(m.kt)])), t = new Matrix4();
    for (const [l, ids] of this.aiO) {
      const i = this.phan.get(l) ?? -1; let doi = false;
      ids.forEach((id, k) => { let w = this.w.get(id)!; if (i >= 0) w = w.clone().multiply(maTranDong(tay.get(id)![i])); l.getMatrixAt(k, t); if (w.elements.some((x, j) => Math.abs(x - t.elements[j]) > 1e-4)) { l.setMatrixAt(k, w); doi = true; } });
      if (doi) { l.instanceMatrix.needsUpdate = true; l.computeBoundingSphere(); }
    }
    if (chon.length) { const ch = new Set(chon); this.veVien(mon.filter((m) => ch.has(m.id))); } if (this.dsCham.length) this.veCham(mon, dungRobot.getState().lap); this.veSuc(); this.diem.datDiem(dungDiem.getState().mo ? dungDiem.getState().p : null, dungThu.getState().viec === 'nghi'); this.ve();
  }
  capNhat() {
    const { chon, lap } = dungRobot.getState(), mon = monHien(), dong = dungThu.getState().chamDong, cham = dong.length ? dong : dungRobot.getState().cham;
    this.w = theGioi(mon);
    // Các món cùng hình được gộp thành một lần vẽ
    const nhom = new Map<string, { hinh: BufferGeometry; ds: [string, Matrix4][]; phan: number }>(), themVao = (khoa: string, hinh: BufferGeometry, id: string, w: Matrix4, phan = -1) => { const g = nhom.get(khoa) ?? { hinh, ds: [], phan }; g.ds.push([id, w]); nhom.set(khoa, g); };
    for (const m of mon) {
      const w = this.w.get(m.id)!, h = layHinh(m.loai, m.kt); themVao(h.khoa, h.hinh, m.id, w);
      timLoai(m.loai)!.dong?.(m.kt).forEach((p, i) => { const g = layHinh(m.loai, m.kt, i); themVao(g.khoa, g.hinh, m.id, w.clone().multiply(maTranDong(p)), i); });
    }
    for (const [k, l] of this.luoi) if (!nhom.has(k)) { this.s.remove(l); this.aiO.delete(l); this.phan.delete(l); l.dispose(); this.luoi.delete(k); }
    const ch = new Set(chon), sang = new Color(1.35, 1.2, 0.75), thuong = new Color(1, 1, 1), mo = new Color(0.82, 0.86, 0.84), do_ = new Color(16, 0.35, 0.3), dinh = new Set(cham.flatMap((c) => [c.a, c.b]));
    for (const [k, g] of nhom) {
      let l = this.luoi.get(k);
      if (!l || l.instanceMatrix.count < g.ds.length || l.geometry !== g.hinh) { if (l) { this.s.remove(l); this.aiO.delete(l); l.dispose(); } l = new InstancedMesh(g.hinh, this.vl, Math.max(4, Math.ceil(g.ds.length * 1.5))); l.instanceMatrix.setUsage(DynamicDrawUsage); this.luoi.set(k, l); this.s.add(l); }
      l.count = g.ds.length; g.ds.forEach(([id, w], i) => { l!.setMatrixAt(i, w); l!.setColorAt(i, dinh.has(id) ? do_ : ch.has(id) ? sang : lap && lap.mon !== id ? mo : thuong); });
      l.instanceMatrix.needsUpdate = true; l.instanceColor!.needsUpdate = true; l.computeBoundingSphere(); this.aiO.set(l, g.ds.map(([id]) => id)); this.phan.set(l, g.phan);
    }
    this.veVien(mon.filter((m) => ch.has(m.id))); this.veCham(mon, lap); this.veSuc(); if (dungDiem.getState().mo) this.veDiem(); this.ve();
  }
  private veVien(ds: Mon[]) {
    const d: number[] = [], v = new Vector3();
    for (const m of ds) { const h = hopBao(m.loai, m.kt), g = [h.min, h.max], w = this.w.get(m.id)!; for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) for (const i of [a, b]) v.set(g[i & 1].x, g[(i >> 1) & 1].y, g[i >> 2].z).applyMatrix4(w).toArray(d, d.length); }
    this.vien.geometry.dispose(); this.vien.geometry = new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(d), 3)); this.vien.visible = d.length > 0;
  }
  /** Các điểm nối còn trống: bước 1 của món đang lắp, bước 2 của mọi món khác, xanh là vừa, đỏ là không. */
  private veCham(mon: Mon[], lap: DangLap | null) {
    this.dsCham = [];
    if (lap) {
      const goc = mon.find((m) => m.id === lap.mon), dung = new Set(mon.flatMap((m) => (m.gan ? [`${m.id}/${m.gan.diemCon}`, `${m.gan.cha}/${m.gan.diemCha}`] : [])));
      const tu = goc && lap.tu ? diemCua(goc).find((d) => d.id === lap.tu) : undefined;
      if (goc && !tu) this.dsCham = diemCua(goc).filter((d) => !dung.has(`${goc.id}/${d.id}`)).map((d) => ({ mon: goc.id, diem: d, hop: null }));
      else if (goc && tu) { const c = cum(mon, goc.id); this.dsCham = [...mon.filter((m) => !c.has(m.id)).flatMap((m) => diemCua(m).filter((d) => !dung.has(`${m.id}/${d.id}`)).map((d) => ({ mon: m.id, diem: d, hop: xetHop(diemVaoTruc(mon, goc, tu, d), d) }))), { mon: goc.id, diem: tu, hop: null }]; }
    }
    const g = new BufferGeometry(), p = new Float32Array(this.dsCham.length * 3), m = new Float32Array(p.length);
    this.dsCham.forEach((c, i) => { new Vector3(...c.diem.p).applyMatrix4(this.w.get(c.mon)!).toArray(p, i * 3); new Color(c.mon === lap?.mon ? (lap.tu ? '#e08a00' : '#2563b8') : c.hop ? '#d9a7a2' : '#17935a').toArray(m, i * 3); });
    g.setAttribute('position', new BufferAttribute(p, 3)).setAttribute('color', new BufferAttribute(m, 3)); this.cham.geometry.dispose(); this.cham.geometry = g; this.cham.visible = this.dsCham.length > 0;
  }

  /* ---------- Chuyển đổi tọa độ ---------- */
  private ndc(x: number, y: number) { const r = this.r.domElement.getBoundingClientRect(); return new Vector2(((x - r.x) / r.width) * 2 - 1, 1 - ((y - r.y) / r.height) * 2); }
  private raMan(v: Vector3) { const r = this.r.domElement.getBoundingClientRect(), p = v.clone().project(this.may); return { x: r.x + ((p.x + 1) / 2) * r.width, y: r.y + ((1 - p.y) / 2) * r.height }; }
  trenBan(x: number, y: number): [number, number] { this.may.updateMatrixWorld(); this.tia.setFromCamera(this.ndc(x, y), this.may); const v = this.tia.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), 0), new Vector3()); return v && v.length() < 600 ? [v.x, v.y] : [0, 0]; }
  /** Chỗ của một món hoặc một điểm nối trên màn hình. */
  viTriMan(id: string, diem?: string) { this.may.updateMatrixWorld(); const m = dungRobot.getState().mon.find((x) => x.id === id || x.ten === id)!, d = diem && diemCua(m).find((x) => x.id === diem); return this.raMan((d ? new Vector3(...d.p) : hopBao(m.loai, m.kt).getCenter(new Vector3())).applyMatrix4(this.w.get(m.id)!)); }
  private trung(x: number, y: number): { id: string; p: Vector3 } | null { this.may.updateMatrixWorld(); this.tia.setFromCamera(this.ndc(x, y), this.may); const t = this.tia.intersectObjects([...this.luoi.values()], false)[0]; return t ? { id: this.aiO.get(t.object as InstancedMesh)![t.instanceId!], p: t.point } : null; }
  /** Món nhỏ như ốc khó chạm trúng: dò thêm quanh ngón tay. */
  private trungGan(x: number, y: number, camUng: boolean) { const t = this.trung(x, y); if (t || !camUng) return t; for (const r of [7, 14]) for (let i = 0; i < 8; i++) { const k = this.trung(x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r); if (k) return k; } return null; }

  /* ---------- Chuột và ngón tay ---------- */
  private xuong(e: PointerEvent) {
    this.r.domElement.focus({ preventScroll: true });
    this.ngon.add(e.pointerId);
    if (this.ngon.size > 1) { if (this.keoDiem) { this.keoDiem = null; thaDiem(); } this.boKeo(); this.chamCu = null; this.dk.enabled = true; return; }
    if (e.button > 0) return;
    if (dungDiem.getState().mo) {
      this.may.updateMatrixWorld(); const cu = e.pointerType === 'touch', truc = this.diem.trung(e.clientX, e.clientY, cu ? 26 : 13, (v) => this.raMan(v)), goc = this.diem.p?.clone();
      if (truc !== null && goc) { this.tia.setFromCamera(this.ndc(e.clientX, e.clientY), this.may); const v = LopDiem.theo(this.tia.ray, truc, goc); if (v) { this.dk.enabled = false; this.keoDiem = { id: e.pointerId, truc, goc, lech: goc.clone().sub(v), x: e.clientX, y: e.clientY, da: false }; return; } }
      this.chamCu = { x: e.clientX, y: e.clientY, id: e.pointerId, trung: null, keo: null, loai: e.pointerType }; return;
    }
    const { chon, mon, lap, chonNhieu } = dungRobot.getState(), t = lap ? null : this.trungGan(e.clientX, e.clientY, e.pointerType === 'touch');
    this.chamCu = { x: e.clientX, y: e.clientY, id: e.pointerId, trung: t?.id ?? null, keo: null, loai: e.pointerType };
    // Chỉ kéo được món đang chọn, để kéo ở chỗ khác luôn là xoay góc nhìn
    if (t && chon.length && !e.shiftKey && chon.some((c) => cum(mon, c).has(t.id)) && (chonNhieu || chon.includes(t.id))) {
      this.dk.enabled = false;
      const goc = new Set(chon.map((c) => gocCum(mon, c))), ca = new Set([...goc].flatMap((g) => [...cum(mon, g)]));
      this.chamCu.keo = { z: new Plane(new Vector3(0, 0, 1), -t.p.z), dau: t.p, goc: new Map(mon.filter((m) => goc.has(m.id)).map((m) => [m.id, m.p])), dong: this.diemMan(mon.filter((m) => !ca.has(m.id))), cum: ca, da: false };
    }
  }
  private diemMan(ds: Mon[]): ChamManHinh[] {
    const { mon } = dungRobot.getState(), dung = new Set(mon.flatMap((m) => (m.gan ? [`${m.id}/${m.gan.diemCon}`, `${m.gan.cha}/${m.gan.diemCha}`] : [])));
    return ds.flatMap((m) => { const w = this.w.get(m.id)!; return diemCua(m).filter((d) => !dung.has(`${m.id}/${d.id}`)).map((d) => { const v = new Vector3(...d.p).applyMatrix4(w); return { ...this.raMan(v), w: v, n: new Vector3(...d.n).transformDirection(w), d, mon: m.id }; }); });
  }
  private di(e: PointerEvent) {
    const d = this.keoDiem; if (d && d.id === e.pointerId) { if (!d.da && Math.hypot(e.clientX - d.x, e.clientY - d.y) < (e.pointerType === 'touch' ? 9 : 4)) return; d.da = true; this.tia.setFromCamera(this.ndc(e.clientX, e.clientY), this.may); const v = LopDiem.theo(this.tia.ray, d.truc, d.goc)?.add(d.lech); if (v) datDiem(v.toArray(), true); return; }
    const c = this.chamCu, k = c?.keo; if (!c || c.id !== e.pointerId || !k) return;
    if (!k.da) { if (Math.hypot(e.clientX - c.x, e.clientY - c.y) < (c.loai === 'touch' ? 9 : 4)) return; k.da = true; dungRobot.getState().ghiNho(); }
    this.tia.setFromCamera(this.ndc(e.clientX, e.clientY), this.may);
    const v = this.tia.ray.intersectPlane(k.z, new Vector3()); if (!v) return;
    const dx = Math.round(v.x - k.dau.x), dy = Math.round(v.y - k.dau.y), han = (x: number) => Math.max(-600, Math.min(600, x));
    dungRobot.getState().datMon(dungRobot.getState().mon.map((m) => { const p = k.goc.get(m.id); return p ? { ...m, p: [han(p[0] + dx), han(p[1] + dy), p[2]] } : m; }));
    this.timGoiY(k);
  }
  /** Khi kéo gần, tìm cặp điểm nối gần nhau nhất trên màn hình. */
  private timGoiY(k: { dong: ChamManHinh[]; cum: Set<string> }) {
    const o = new Map<string, ChamManHinh[]>(), co = 22;
    for (const c of k.dong) { const kh = `${Math.floor(c.x / co)},${Math.floor(c.y / co)}`; const d = o.get(kh); d ? d.push(c) : o.set(kh, [c]); }
    let tot: { a: Dau; b: Dau; hop: string | null } | null = null, diemTot = 1e9, ten = '';
    const { mon } = dungRobot.getState();
    for (const a of this.diemMan(mon.filter((m) => k.cum.has(m.id)))) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of o.get(`${Math.floor(a.x / co) + i},${Math.floor(a.y / co) + j}`) ?? []) {
      const man = Math.hypot(a.x - b.x, a.y - b.y), xa = a.w.distanceTo(b.w); if (man > 20 || xa > 90) continue;
      const hop = xetHop(a.d, b.d), dacBiet = a.d.loai !== 'lo' && b.d.loai !== 'lo';
      if (hop && !dacBiet) continue;
      const cong = man + xa * 0.15 + (a.n.dot(b.n) < -0.5 ? 0 : 14) + (dacBiet ? -8 : 0) + (hop ? 12 : 0);
      if (cong < diemTot) { diemTot = cong; tot = { a: { mon: a.mon, diem: a.d.id }, b: { mon: b.mon, diem: b.d.id }, hop }; ten = `${mon.find((m) => m.id === a.mon)!.ten} (${a.d.ten.toLowerCase()}) vào ${mon.find((m) => m.id === b.mon)!.ten} (${b.d.ten.toLowerCase()})`; }
    }
    // Cánh servo ở gần trục vừa với nó thì luôn hiểu là muốn cắm vào trục, không bắt nhầm vào lỗ tai bên cạnh.
    // Cánh kéo sát mặt bàn còn trục ở trên cao, nên chỉ xét khoảng cách nhìn thấy trên màn hình
    const rang = (d: Diem) => !!d.kieu?.startsWith('rang'); let ganTruc = 45;
    for (const a of this.diemMan(mon.filter((m) => k.cum.has(m.id)))) if (rang(a.d)) for (const b of k.dong) {
      const man = Math.hypot(a.x - b.x, a.y - b.y); if (!rang(b.d) || man >= ganTruc || xetHop(a.d, b.d)) continue;
      ganTruc = man; tot = { a: { mon: a.mon, diem: a.d.id }, b: { mon: b.mon, diem: b.d.id }, hop: null }; ten = `${mon.find((m) => m.id === a.mon)!.ten} (${a.d.ten.toLowerCase()}) vào ${mon.find((m) => m.id === b.mon)!.ten} (${b.d.ten.toLowerCase()})`;
    }
    this.goiY = tot; this.noi(tot ? (tot.hop ? `Chưa vừa: ${tot.hop}` : `Thả tay để gắn ${ten}`) : '');
  }
  private boKeo() { const k = this.chamCu?.keo; if (k?.da) dungRobot.getState().hoanTac(); this.goiY = null; this.noi(''); }
  private len(e: PointerEvent, huy = false) {
    this.ngon.delete(e.pointerId);
    const kd = this.keoDiem; if (kd?.id === e.pointerId) {
      this.keoDiem = null; this.dk.enabled = true; if (kd.da) return thaDiem(); if (huy) return;
      // Chỉ chạm chứ không kéo: mũi tên che lên một hộp thì hiểu là muốn chọn hộp đó
      this.may.updateMatrixWorld(); const t = this.trung(e.clientX, e.clientY), m = t && dungRobot.getState().mon.find((x) => x.id === t.id); if (m?.loai === 'hop-gap' && kepNay()?.hop.id !== m.id) chamDiem(...t!.p.toArray(), m, hopBao(m.loai, m.kt).getCenter(new Vector3()).applyMatrix4(this.w.get(m.id)!).toArray()); return;
    }
    const c = this.chamCu; if (!c || c.id !== e.pointerId) { if (!this.ngon.size) this.dk.enabled = true; return; }
    this.chamCu = null; this.dk.enabled = true;
    if (huy) { if (c.keo?.da) dungRobot.getState().hoanTac(); this.goiY = null; this.noi(''); return; }
    const kho = dungRobot.getState();
    if (c.keo?.da) { const g = this.goiY; this.goiY = null; this.noi(''); if (g) { if (g.hop) bao(g.hop); else if (kho.gan(g.a, g.b)) dungRobot.setState((s) => ({ truoc: s.truoc.slice(0, -1) })); } return; }
    if (Math.hypot(e.clientX - c.x, e.clientY - c.y) > (c.loai === 'touch' ? 9 : 4)) return;
    if (dungDiem.getState().mo) { let t = this.trungGan(e.clientX, e.clientY, c.loai === 'touch'); /* Đang cầm hộp mà cánh tay che mất chỗ đặt thì lấy mặt bàn phía sau */ if (t && kepNay()?.cam && kho.mon.find((x) => x.id === t!.id)?.loai !== 'hop-gap') t = null; /* Dò quanh ngón tay làm lệch tia, phải ngắm lại đúng chỗ chạm */ if (!t) this.tia.setFromCamera(this.ndc(e.clientX, e.clientY), this.may); const m = t && kho.mon.find((x) => x.id === t!.id), tam = m ? hopBao(m.loai, m.kt).getCenter(new Vector3()).applyMatrix4(this.w.get(m.id)!).toArray() : ([0, 0, 0] as V3); if (t) return chamDiem(...t.p.toArray(), m ?? null, tam); const v = this.tia.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), 0), new Vector3()); if (v && Math.max(Math.abs(v.x), Math.abs(v.y)) <= 600) chamDiem(v.x, v.y, 0, null, tam); return; }
    if (kho.lap) return this.chamDiem(e.clientX, e.clientY, c.loai === 'touch' ? 26 : 14);
    kho.chonMot(c.trung, kho.chonNhieu || e.shiftKey);
  }
  private chamDiem(x: number, y: number, xa: number) {
    this.may.updateMatrixWorld();
    const { lap } = dungRobot.getState(), nhin = new Vector3();
    const ds = this.dsCham.filter((c) => !(lap?.tu && c.mon === lap.mon)).map((c) => { const w = this.w.get(c.mon)!, v = new Vector3(...c.diem.p).applyMatrix4(w), m = this.raMan(v); return { c, xa: Math.hypot(m.x - x, m.y - y), quay: new Vector3(...c.diem.n).transformDirection(w).dot(nhin.copy(this.may.position).sub(v).normalize()) }; }).filter((d) => d.xa < xa).sort((a, b) => a.xa - b.xa);
    if (!ds.length) return;
    // Ưu tiên điểm vừa, rồi tới điểm quay về phía người nhìn
    const vua = ds.filter((d) => !d.c.hop), n = vua.length ? vua : ds.slice(0, 1), gan1 = n.filter((d) => d.xa - n[0].xa < 7);
    this.bamDiem(gan1.sort((a, b) => b.quay - a.quay).slice(0, 5).map((d) => d.c));
  }
}

/** Chỗ đứng của cụm có bánh xe. */
function v3Xe(s: SucNang, w: Map<string, Matrix4>): Vector3 | null { let m = s.mon.find((x) => x.loai.startsWith('banh-xe') && x.gan); while (m?.gan) m = s.mon.find((x) => x.id === m!.gan!.cha); return m ? new Vector3().setFromMatrixPosition(w.get(m.id)!) : null; }
/** Chụp hình nhỏ của từng loại món cho thư viện, dùng một bộ vẽ tạm rồi trả lại bộ nhớ. */
export async function chupHinhNho(ds: { loai: string; kt: Mon['kt'] }[], xong: (loai: string, url: string) => void, dung: () => boolean) {
  const r = new WebGLRenderer({ antialias: true, alpha: true }); r.setSize(152, 104); r.setPixelRatio(1); r.setClearColor(0, 0);
  const s = new Scene(), may = new PerspectiveCamera(26, 152 / 104, 1, 5000), vl = vatLieu(); denSang(s); may.up.set(0, 0, 1);
  for (const d of ds) {
    if (dung()) break;
    const nhom = [{ h: layHinh(d.loai, d.kt).hinh, p: [0, 0, 0] as V3 }, ...(timLoai(d.loai)!.dong?.(d.kt).map((p, j) => ({ h: layHinh(d.loai, d.kt, j).hinh, p: p.dich, })) ?? [])].map(({ h, p }) => { const m = new InstancedMesh(h, vl, 1); m.setMatrixAt(0, new M4().makeTranslation(...p)); s.add(m); return m; });
    const h = hopBao(d.loai, d.kt), tam = h.getCenter(new Vector3()), bk = h.getSize(new Vector3()).length() / 2;
    may.position.copy(tam).add(new Vector3(-0.7, -1, 0.75).normalize().multiplyScalar((bk * 0.95) / Math.sin((13 * Math.PI) / 180))); may.lookAt(tam); may.updateMatrixWorld();
    r.render(s, may); xong(d.loai, r.domElement.toDataURL('image/png')); nhom.forEach((m) => { s.remove(m); m.dispose(); });
    await new Promise((k) => setTimeout(k, 16));
  }
  vl.dispose(); r.dispose(); r.forceContextLoss();
}
