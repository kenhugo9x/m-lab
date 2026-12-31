import { Matrix4, Vector3 } from 'three';
import { dsKhop, khopTuThe, LA_SERVO, dichTuThe, type KhopDong } from './dieu-khien';
import { khoiLuong, tamMon } from './khoi-luong';
import type { DieuKhien, Goc, Mon, TuThe } from './kieu';
import { timDiem } from './lap-rap';
import { soLieu } from './so-lieu';
import { diemThap } from './va-cham';
import { soBuocXet, VAT_TRONG, XetDong, type TrangThaiVat } from './xet-dong';

/* Sức nặng ở từng servo và robot có đổ không. Tính bằng công thức ở lúc đứng yên hoặc cử động chậm, không tính quán tính, rung lắc và ma sát. */

/* ---------- Mô-men của servo ---------- */
/** Mô-men tối đa theo từng điện áp có ghi trong tài liệu (kg·cm). Điện áp nằm giữa hai số thì lấy số của mức thấp hơn, không tự suy ra. */
const momenGhi = (loai: string) => soLieu(loai, 'Mô-men tối đa').map((x) => ({ v: x.ap!, m: x.gia }));
export const DIEN_AP = 4.8;
const viet = (x: number, le = 2) => String(Math.round(x * 10 ** le) / 10 ** le).replace('.', ',');
/** Servo quay khỏe tới đâu ở điện áp này. `m` là null khi không có số liệu: thiếu thì nói thiếu. */
export function momenServo(sv: Mon, v: number): { m: number | null; noi: string } {
  if (sv.luc !== undefined) return { m: sv.luc, noi: 'số bạn nhập' };
  const ds = momenGhi(sv.loai); if (!ds.length) return { m: null, noi: 'chưa có số liệu' };
  const c = [...ds].reverse().find((x) => v >= x.v - 0.05); if (!c) return { m: null, noi: `tài liệu không ghi mô-men dưới ${viet(ds[0].v, 1)} V` };
  return { m: c.m, noi: `số ở ${viet(c.v, 1)} V` };
}
/** 1 kg·cm = 0,0981 N·m */
export const raNm = (kgcm: number) => kgcm * 0.0980665;
export type Muc = 'xanh' | 'vang' | 'cam' | 'do' | 'thieu';
export const mucTai = (pct: number | null): Muc => (pct === null ? 'thieu' : pct <= 20 ? 'xanh' : pct <= 50 ? 'vang' : pct <= 100 ? 'cam' : 'do');
export const TEN_MUC: Record<Muc, string> = { xanh: 'Giữ lâu được', vang: 'Chỉ giữ chốc lát', cam: 'Tải cao, dễ nóng và rung', do: 'Không giữ nổi', thieu: 'Thiếu số liệu' };
export const LOI_TAI = 'SERVO KHÔNG ĐỦ SỨC GIỮ TẢI – CẦN THAY SERVO KHỎE HƠN HOẶC GIẢM TẢI';

export interface Tai {
  id: string; ten: string; servo: Mon;
  /** Mô-men phải chịu và mô-men servo có, kg·cm */
  can: number; co: number | null; noi: string; pct: number | null; muc: Muc;
  /** Phần phía sau khớp nặng bao nhiêu gam, và trọng tâm của nó cách trục theo chiều ngang bao nhiêu mm */
  g: number; xa: number;
}
export const taTai = (t: Tai, v: number) => `${t.ten} (${t.servo.ten}) cần ${viet(t.can)} kg·cm (${viet(raNm(t.can), 3)} N·m), servo chỉ có ${viet(t.co ?? 0)} kg·cm (${viet(raNm(t.co ?? 0), 3)} N·m) ở ${viet(v, 1)} V${t.pct !== null && t.pct > 100 ? `, vượt ${Math.ceil(t.pct - 100)}%` : ''}`;

/* ---------- Đổ ---------- */
export type V2 = [number, number];
export interface Vung {
  /** Vùng chân đế, các đỉnh theo vòng ngược kim đồng hồ */
  vung: V2[]; tam: [number, number, number]; g: number;
  /** Bóng trọng tâm nằm trong vùng thì dương, ngoài thì âm: cách mép gần nhất bao nhiêu mm */
  cach: number; viec: 'vung' | 'sat-mep' | 'do' | 'lung'; phia: string; huong: V2;
  /** Đang tựa lên đầu ốc nhô ra dưới đế */
  kenh: boolean;
}
/** Bóng trọng tâm cách mép dưới chừng này mm thì báo sát mép. M-Lab tự chọn. */
export const SAT_MEP = 10;
export function baoLoi(ds: V2[]): V2[] {
  const p = [...ds].sort((a, b) => a[0] - b[0] || a[1] - b[1]).filter((x, i, m) => !i || Math.hypot(x[0] - m[i - 1][0], x[1] - m[i - 1][1]) > 1e-6); if (p.length < 3) return p;
  const nua = (d: V2[]) => { const k: V2[] = []; for (const x of d) { while (k.length > 1) { const [a, b] = k.slice(-2); if ((b[0] - a[0]) * (x[1] - a[1]) - (b[1] - a[1]) * (x[0] - a[0]) > 1e-9) break; k.pop(); } k.push(x); } k.pop(); return k; };
  return [...nua(p), ...nua([...p].reverse())];
}
/** Điểm cách mép vùng bao nhiêu (trong là dương) và hướng ra mép gần nhất. */
export function cachMep(v: V2[], [x, y]: V2): { cach: number; huong: V2 } {
  if (!v.length) return { cach: -Infinity, huong: [0, 0] };
  let gan = Infinity, huong: V2 = [0, 0], trong = v.length > 2;
  v.forEach((a, i) => { const b = v[(i + 1) % v.length], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0, nx = a[0] + dx * t, ny = a[1] + dy * t, d = Math.hypot(nx - x, ny - y); if (dx * (y - a[1]) - dy * (x - a[0]) < 0) trong = false; if (d < gan) { gan = d; huong = [nx - x, ny - y]; } });
  const l = Math.hypot(...huong) || 1, s = trong ? 1 : -1; return { cach: s * gan, huong: [(huong[0] / l) * s, (huong[1] / l) * s] };
}
/** Hướng trên bàn, gọi theo nút Trước và Phải của góc nhìn: phía trước là chiều Y âm. */
export function tenPhia([x, y]: V2): string { const n = Math.abs(x) > 0.38 ? (x > 0 ? 'phải' : 'trái') : '', d = Math.abs(y) > 0.38 ? (y > 0 ? 'sau' : 'trước') : ''; return [d, n].filter(Boolean).join(', bên ') || 'trước'; }
export const taDo = (v: Vung) => (v.viec === 'lung' ? 'Robot đang lơ lửng, chưa có gì đỡ. Hãy bấm “Đặt xuống mặt bàn”.' : v.viec === 'do' ? `Robot có nguy cơ đổ về phía ${v.phia}. Trọng tâm đã ra ngoài vùng chân đế ${viet(-v.cach, 0)} mm.` : v.viec === 'sat-mep' ? `Sát mép phía ${v.phia}, chỉ còn ${viet(v.cach, 0)} mm. Robot dễ mất thăng bằng khi cử động.` : `Đứng yên thì vững, trọng tâm còn cách mép chân đế ${viet(v.cach, 0)} mm.`);

interface Cum { g: number; tam: Vector3 }
/** Bộ tính cho một robot. Dựng một lần, rồi tính lại rất nhanh cho từng góc khớp. */
export class SucNang {
  readonly xet: XetDong; private cum: Cum[]; private servo: { k: KhopDong; phia: number[]; cha: Mon; truc: Vector3; diem: Vector3 }[] = []; private de: number; private cay: number[]; readonly v: number;
  constructor(readonly mon: Mon[], readonly dk: Pick<DieuKhien, 'tenKhop' | 'dienAp' | 'batChat'>, goc: Goc = {}, vat: TrangThaiVat = VAT_TRONG) {
    this.xet = new XetDong(mon); this.v = dk.dienAp ?? DIEN_AP; const { khung, cua } = this.xet;
    this.cum = khung.map((f) => { const tam = new Vector3(); let g = 0; for (const { m, so } of f.mon) { const k = khoiLuong(m); g += k.g; tam.addScaledVector(new Vector3(...tamMon(m)).applyMatrix4(so), k.g); } return { g, tam: g ? tam.divideScalar(g) : tam }; });
    const goc_ = khung.map((_, i) => { let x = i; while (khung[x].cha) x = khung[x].cha!.khung; return x; }), dem = new Map<number, number>(); khung.forEach((f, i) => { if (f.goc.loai !== 'hop-gap') dem.set(goc_[i], (dem.get(goc_[i]) ?? 0) + f.mon.length); });
    // Robot là cụm có nhiều món nhất, các món rời trên bàn không tính
    const robot = [...dem].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1; this.cay = khung.flatMap((_, i) => (goc_[i] === robot ? [i] : []));
    // Đế là khối chạm bàn rộng nhất
    const w = this.xet.theGioi(goc, vat.cho), thap = new Map(this.cay.map((i) => [i, this.day(i, w)])), z0 = Math.min(...[...thap.values()].flat().map((p) => p.z)); let rong = -1; this.de = robot;
    for (const [i, ds] of thap) { const h = baoLoi(ds.filter((p) => p.z < z0 + KENH).map((p): V2 => [p.x, p.y])), s = Math.abs(h.reduce((t, a, j) => { const b = h[(j + 1) % h.length]; return t + a[0] * b[1] - a[1] * b[0]; }, 0)) + h.length * 1e-3; if (h.length && s > rong + 1e-9) { rong = s; this.de = i; } }
    const con = (i: number): number[] => [i, ...khung.flatMap((f, j) => (f.cha?.khung === i ? con(j) : []))];
    for (const k of dsKhop(mon, dk.tenKhop)) if (k.kieu === 'xoay' && LA_SERVO(k.dongCo?.loai)) {
      const i = cua.get(k.con)!, sau = con(i), m = khung[i].goc, cha = mon.find((x) => x.id === m.gan!.cha)!, d = timDiem(cha, m.gan!.diemCha)!, cay = khung.flatMap((_, j) => (goc_[j] === goc_[i] ? [j] : []));
      this.servo.push({ k, phia: sau.includes(this.de) ? cay.filter((j) => !sau.includes(j)) : sau, cha, truc: new Vector3(...d.n), diem: new Vector3(...d.p) });
    }
  }
  private day(i: number, w: Map<string, Matrix4>) { return this.xet.khung[i].mon.flatMap(({ m }) => diemThap(m, w.get(m.id)!)); }
  /** Khối của từng cụm món lúc này, kể cả hộp đang kẹp tính vào tay gắp. */
  private nay(w: Map<string, Matrix4>, vat: TrangThaiVat, them = 0): Cum[] {
    const kq = this.cum.map((c, i) => ({ g: c.g, tam: c.tam.clone().applyMatrix4(w.get(this.xet.khung[i].goc.id)!) }));
    for (const [id, { tay }] of Object.entries(vat.kep)) { const h = this.xet.cua.get(id), t = this.xet.cua.get(tay); if (h === undefined || t === undefined) continue; const a = kq[t], b = kq[h]; if (a.g + b.g) a.tam.multiplyScalar(a.g).addScaledVector(b.tam, b.g).divideScalar(a.g + b.g); a.g += b.g; b.g = 0; }
    // Vật thử nặng `them` gam đặt giữa hai ngón, để tìm xem tay gắp được tối đa bao nhiêu
    if (them) for (const t of this.mon) if (t.loai === 'tay-gap') { const a = kq[this.xet.cua.get(t.id)!], p = new Vector3(16 + Number(t.kt.dai) / 2, 0, 10).applyMatrix4(w.get(t.id)!); a.tam.multiplyScalar(a.g).addScaledVector(p, them).divideScalar(a.g + them); a.g += them; break; }
    return kq;
  }
  /** Tải của từng servo. `ap` là điện áp thật ở từng servo khi mạch đang chạy. */
  tai(goc: Goc, vat: TrangThaiVat, ap: Record<string, number> = {}, w = this.xet.theGioi(goc, vat.cho), them = 0): Tai[] {
    const c = this.nay(w, vat, them);
    return this.servo.map(({ k, phia, cha, truc, diem }) => {
      const wc = w.get(cha.id)!, p = diem.clone().applyMatrix4(wc), u = truc.clone().transformDirection(wc), tam = new Vector3(); let g = 0;
      for (const i of phia) { g += c[i].g; tam.addScaledVector(c[i].tam, c[i].g); } if (g) tam.divideScalar(g); else tam.copy(p);
      // Mô-men quanh trục = trục · (cánh tay đòn × trọng lực)
      const xa = Math.abs(-u.x * (tam.y - p.y) + u.y * (tam.x - p.x)), can = (g * xa) / 10_000, { m: co, noi } = momenServo(k.dongCo!, ap[k.id] ?? this.v), pct = co ? (can / co) * 100 : null;
      return { id: k.id, ten: k.ten, servo: k.dongCo!, can, co, noi, pct, muc: mucTai(pct), g, xa };
    });
  }
  /** Servo quá tải nặng nhất, không có thì null. */
  quaTai(goc: Goc, vat: TrangThaiVat, ap?: Record<string, number>) { return this.tai(goc, vat, ap).filter((t) => t.pct !== null && t.pct > 100).sort((a, b) => b.pct! - a.pct!)[0] ?? null; }
  private nhoDo: { goc: Goc; vat: TrangThaiVat; kq: Vung | null } | null = null;
  /** Trọng tâm và vùng chân đế. Bàn 3D và bảng cùng hỏi một tư thế thì chỉ tính một lần. */
  do(goc: Goc, vat: TrangThaiVat, w?: Map<string, Matrix4>): Vung | null { if (this.nhoDo?.goc !== goc || this.nhoDo.vat !== vat) this.nhoDo = { goc, vat, kq: this.tinhDo(w ?? this.xet.theGioi(goc, vat.cho), vat) }; return this.nhoDo.kq; }
  private tinhDo(w: Map<string, Matrix4>, vat: TrangThaiVat): Vung | null {
    if (!this.cay.length) return null; const c = this.nay(w, vat), t = new Vector3(); let g = 0; for (const i of this.cay) { g += c[i].g; t.addScaledVector(c[i].tam, c[i].g); } if (!g) return null; t.divideScalar(g);
    const thap = this.cay.map((i) => [i, this.day(i, w)] as const), z0 = Math.min(...thap.flatMap(([, d]) => d.map((p) => p.z))), tam: Vung['tam'] = [t.x, t.y, t.z], xy = (ds: Vector3[]) => ds.map((p): V2 => [p.x, p.y]);
    if (z0 > 1) return { vung: [], tam, g, cach: 0, viec: 'lung', phia: '', huong: [0, 0], kenh: false };
    const chat = baoLoi(xy(thap.flatMap(([, d]) => d.filter((p) => p.z < z0 + 0.6)))), long = baoLoi([...chat, ...xy(thap.flatMap(([i, d]) => (i === this.de ? d.filter((p) => p.z < z0 + KENH) : [])))]);
    const a = cachMep(chat, [t.x, t.y]), kenh = a.cach < 0 && cachMep(long, [t.x, t.y]).cach > 0, vung = a.cach >= SAT_MEP ? chat : long, { cach, huong } = cachMep(vung, [t.x, t.y]);
    return { vung, tam, g, cach, viec: cach < 0 ? 'do' : cach < SAT_MEP ? 'sat-mep' : 'vung', phia: tenPhia(huong), huong, kenh };
  }
}
/** Đế có đầu ốc nhô ra dưới thì robot hơi kênh, nghiêng một chút là mép đế chạm bàn. Chấp nhận khe hở bằng một đầu bu lông M3. */
const KENH = 3.3;

let nho: SucNang | null = null;
/** Bộ tính của bài đang mở, dùng chung cho bàn 3D và các bảng. */
export const boSuc = (mon: Mon[], dk: DieuKhien) => (nho?.mon === mon && nho.dk === dk ? nho : (nho = new SucNang(mon, dk)));

/* ---------- Mọi tư thế ---------- */
export interface Dinh { ten: string; tai: Tai; goc: Goc; vat: TrangThaiVat }
const nangNhat = (ds: Tai[]) => ds.filter((t) => t.pct !== null).sort((a, b) => b.pct! - a.pct!)[0];
/** Servo nặng nhất ở từng tư thế đã lưu. */
export const xetTuThe = (s: SucNang, ds: TuThe[], vat: TrangThaiVat = VAT_TRONG): Dinh[] => ds.flatMap((t) => { const goc = dichTuThe(s.xet.khop, t), r = s.xet.gap(goc, vat), tai = nangNhat(s.tai(r.goc, r.vat)); return tai ? [{ ten: t.ten, tai, goc: r.goc, vat: r.vat }] : []; });
/** Đi hết chuỗi từng nấc 3 độ, cả lúc đang gắp hộp, ghi chỗ nặng nhất của từng bước. */
export function xetCaChuoi(s: SucNang, dk: DieuKhien, goc0: Goc, vat0: TrangThaiVat): { buoc: Dinh[]; doXau: { ten: string; v: Vung } | null } {
  const ds = khopTuThe(s.xet.khop); let goc: Goc = { ...Object.fromEntries(ds.map((k) => [k.id, k.gt])), ...goc0 }, vat = vat0, doXau: { ten: string; v: Vung } | null = null; const buoc: Dinh[] = [];
  dk.chuoi.forEach((b, i) => {
    const t = dk.tuThe.find((x) => x.id === b.tuThe); if (!t) return; const den = dichTuThe(s.xet.khop, t), tu = goc, n = soBuocXet(ds, tu, den), ten = `Bước ${i + 1}: ${t.ten}`; let tot: Dinh | null = null;
    for (let j = 1; j <= n; j++) { const g = { ...tu }; for (const id in den) g[id] = tu[id] + ((den[id] - tu[id]) * j) / n; const r = s.xet.gap(g, vat); goc = r.goc; vat = r.vat; const x = nangNhat(s.tai(goc, vat)); if (x && (!tot || x.pct! > tot.tai.pct!)) tot = { ten, tai: x, goc, vat }; if (j % 3 === 0 || j === n) { const v = s.do(goc, vat); if (v && (!doXau || v.cach < doXau.v.cach)) doXau = { ten, v }; } }
    if (tot) buoc.push(tot);
  });
  return { buoc, doXau };
}
/** Dò các góc khớp để tìm tư thế làm servo nặng nhất, bỏ tư thế tự va vào nhau hay vào bàn. */
export function timNangNhat(s: SucNang, vat: TrangThaiVat, tu: Goc = {}, them = 0): Dinh | null {
  const ds = s.xet.khop.filter((k) => k.kieu === 'xoay'), dau: Goc = { ...Object.fromEntries(s.xet.khop.map((k) => [k.id, k.gt])), ...tu }; if (!ds.length) return null;
  // Hộp đang kẹp đi theo tay nên phải tính lại chỗ của hộp ở từng góc
  const thu = (goc: Goc): Dinh | null => { const r = Object.keys(vat.kep).length ? s.xet.gap(goc, vat) : { goc, vat }, tai = nangNhat(s.tai(r.goc, r.vat, {}, undefined, them)); return tai ? { ten: 'Tư thế nặng nhất', tai, goc: r.goc, vat: r.vat } : null; };
  const thay: Dinh[] = [], xet = new Set<string>();
  for (const bd of [dau, { ...dau, ...Object.fromEntries(ds.map((k) => [k.id, (k.min + k.max) / 2])) }, { ...dau, ...Object.fromEntries(ds.map((k, i) => [k.id, i === 1 ? k.max : (k.min + k.max) / 2])) }, { ...dau, ...Object.fromEntries(ds.map((k, i) => [k.id, i === 1 ? k.min : (k.min + k.max) / 2])) }]) {
    let goc = bd, hay = thu(goc); if (!hay) return null; thay.push(hay);
    for (let vong = 0; vong < 4; vong++) { const truoc = hay.tai.pct!; for (const k of ds) for (let v = k.min; v <= k.max + 1e-6; v += Math.max(5, (k.max - k.min) / 24)) { const g = { ...goc, [k.id]: Math.round(v) }, kh = ds.map((x) => Math.round(g[x.id])).join(); if (xet.has(kh)) continue; xet.add(kh); const d = thu(g); if (!d) continue; thay.push(d); if (d.tai.pct! > hay.tai.pct! + 1e-6) hay = d; } goc = hay.goc; if (hay.tai.pct! <= truoc + 0.01) break; }
  }
  thay.sort((a, b) => b.tai.pct! - a.tai.pct!); const het = performance.now() + 1500;
  for (const d of thay) { if (!s.xet.cham(d.goc, d.vat).length) return d; if (performance.now() > het) break; }
  return null;
}

export interface TuThuTai { /** Gam, 0 là không cầm nổi gì */ toi50: number; toi100: number; khop: string; soTuThe: number }
/** Vật nặng tối đa tay gắp cầm được mà không servo nào vượt 50% và 100%, xét trên mọi tư thế đã lưu, đường đi của chuỗi và tư thế nặng nhất dò được. */
export function vatToiDa(s: SucNang, dk: DieuKhien): TuThuTai | null {
  if (!s.mon.some((m) => m.loai === 'tay-gap')) return null; const xa = timNangNhat(s, VAT_TRONG, {}, 50), ds: Goc[] = [{}, ...dk.tuThe.map((t) => dichTuThe(s.xet.khop, t)), ...(xa ? [xa.goc] : [])];
  let truoc: Goc = {}; for (const b of dk.chuoi) { const t = dk.tuThe.find((x) => x.id === b.tuThe); if (!t) continue; const den = dichTuThe(s.xet.khop, t), tu = { ...Object.fromEntries(s.xet.khop.map((k) => [k.id, k.gt])), ...truoc }, n = soBuocXet(s.xet.khop, tu, den); for (let i = 1; i <= n; i++) ds.push({ ...tu, ...Object.fromEntries(Object.entries(den).map(([id, v]) => [id, tu[id] + ((v - tu[id]) * i) / n])) }); truoc = { ...truoc, ...den }; }
  const w = ds.map((g) => s.xet.theGioi(g)); let khop = '';
  const cao = (them: number) => { let m = 0; ds.forEach((g, i) => { for (const t of s.tai(g, VAT_TRONG, {}, w[i], them)) { if (t.pct === null) { m = Infinity; continue; } if (t.pct > m) { m = t.pct; khop = t.ten; } } }); return m; };
  if (cao(0) === Infinity) return null; const tim = (muc: number) => { if (cao(0) > muc) return 0; let a = 0, b = 5000; if (cao(b) <= muc) return b; for (let i = 0; i < 14; i++) { const g = (a + b) / 2; if (cao(g) <= muc) a = g; else b = g; } return Math.floor(a); };
  const toi50 = tim(50), toi100 = tim(100); cao(toi100 + 1); return { toi50, toi100, khop, soTuThe: ds.length };
}
/** Bảng tải với vật 0, 20, 50, 100 g ở tư thế nặng nhất. */
export const bangTai = (s: SucNang, goc: Goc, nang = [0, 20, 50, 100]) => { const w = s.xet.theGioi(goc), cot = nang.map((g) => s.tai(goc, VAT_TRONG, {}, w, g)); return { nang, dong: cot[0].map((t, i) => ({ id: t.id, ten: t.ten, servo: t.servo.ten, pct: cot.map((c) => c[i].pct) })) }; };

/** Việc có thể làm khi servo quá sức. Chỉ gợi ý, không tự sửa robot. */
export function goiY(t: Tai, coHop: boolean): string[] {
  if (t.pct === null || t.pct <= 50) return []; const kq: string[] = [], du = t.can / 0.5;
  if (t.servo.luc === undefined) for (const [loai, ten, m] of [['servo-mg90s', 'MG90S', 1.8], ['servo-mg996r', 'MG996R', 9.4]] as const) if (t.servo.loai !== loai && m > (t.co ?? 0) && t.can <= m) { kq.push(`Thay ${t.servo.ten} bằng ${ten} (${viet(m)} kg·cm ở 4,8 V), tải còn khoảng ${Math.round((t.can / m) * 100)}%.${loai === 'servo-mg996r' ? ' Servo này to và nặng hơn, phải đổi cả giá đỡ, cánh servo, và các khớp phía trước sẽ nặng thêm.' : ''}`); break; }
  if (!kq.length) kq.push(`Tìm servo có mô-men từ ${viet(du, 1)} kg·cm trở lên để tải xuống dưới 50%.`);
  if (t.co) kq.push(`Rút ngắn thanh hoặc dời phần nặng lại gần trục: trọng tâm phía sau khớp đang cách trục ${viet(t.xa / 10, 1)} cm, cần dưới ${viet((t.co * (t.pct > 100 ? 1 : 0.5) * 1000) / t.g, 1)} cm để tải ${t.pct > 100 ? 'xuống 100%' : 'xuống 50%'}.`);
  kq.push(`Giảm khối lượng${coHop ? ' vật gắp hoặc' : ''} các món phía sau khớp, hiện là ${viet(t.g, 0)} g.`, 'Đổi tư thế: gập tay lại hoặc giơ cao thì khoảng cách ngang ngắn đi.');
  return kq;
}
