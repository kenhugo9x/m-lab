import { Box3, Matrix4, Quaternion, Vector3 } from 'three';
import { timLoai } from './danh-muc';
import { hopBao } from './hinh';
import type { Diem, Gan, Khop, KieuKhop, KieuTruc, Mon, V3 } from './kieu';

const DO = Math.PI / 180;
const viet = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
const TEN_LOAI: Record<Diem['loai'], string> = { lo: 'lỗ bắt vít', 'than-vit': 'thân vít', 'ren-ngoai': 'đầu ren', 'ren-trong': 'ren của đai ốc', truc: 'trục', 'lo-truc': 'lỗ trục', bich: 'mặt lắp của động cơ', hoc: 'chỗ lắp động cơ' };
const TEN_TRUC: Record<KieuTruc, string> = { tron: 'tròn', D: 'chữ D', '2D': 'hai mặt phẳng', 'rang-21': '21 răng', 'rang-25': '25 răng' };
const VAO: Record<Diem['loai'], string> = { lo: 'một lỗ khác hoặc thân vít cùng cỡ', 'than-vit': 'lỗ bắt vít cùng cỡ', 'ren-ngoai': 'đai ốc cùng cỡ', 'ren-trong': 'đầu ren của bu lông cùng cỡ', truc: 'lỗ trục', 'lo-truc': 'trục', bich: 'giá đỡ đúng loại', hoc: 'mặt lắp của động cơ' };

/** Hai điểm nối có lắp được vào nhau không. Được thì trả về null, không thì trả về lý do. */
export function xetHop(a: Diem, b: Diem): string | null {
  const cap = (x: Diem['loai'], y: Diem['loai']) => (a.loai === x && b.loai === y ? [a, b] : a.loai === y && b.loai === x ? [b, a] : null);
  const ren = cap('lo', 'lo') ?? cap('lo', 'than-vit') ?? cap('ren-ngoai', 'ren-trong');
  if (ren) return ren[0].co === ren[1].co ? null : `Khác cỡ: ${TEN_LOAI[ren[0].loai]} M${viet(ren[0].co)} và ${TEN_LOAI[ren[1].loai]} M${viet(ren[1].co)}. Hai bên phải cùng cỡ.`;
  const t = cap('truc', 'lo-truc');
  if (t) {
    const [tr, lo] = t, kt = tr.kieu!, kl = lo.kieu!;
    if (kt !== kl && !(kl === 'tron' && (kt === 'D' || kt === '2D'))) return `Khác kiểu trục: trục ${TEN_TRUC[kt]}, còn lỗ dành cho trục ${TEN_TRUC[kl]}.${kt.startsWith('rang') && kl.startsWith('rang') ? ` Hãy dùng cánh servo loại ${TEN_TRUC[kt]}.` : ''}`;
    const hut = lo.co - tr.co;
    if (hut < -0.05) return `Trục ${viet(tr.co)} mm to hơn lỗ ${viet(lo.co)} mm nên không lọt.`;
    if (hut > 0.3) return `Trục ${viet(tr.co)} mm nhỏ hơn lỗ ${viet(lo.co)} mm nên sẽ bị lỏng.`;
    return null;
  }
  const m = cap('bich', 'hoc');
  if (m) {
    const [d, h] = [m[0].mau!, m[1].mau!];
    if (m[0].co !== m[1].co) return `Khác cỡ vít: động cơ dùng vít M${viet(m[0].co)}, chỗ lắp dùng vít M${viet(m[1].co)}.`;
    if (Math.abs(d.a - h.a) > 0.6 || Math.abs(d.b - h.b) > 0.6) return `Lỗ vít không trùng nhau: động cơ có lỗ cách nhau ${viet(d.a)}${d.b ? ` × ${viet(d.b)}` : ''} mm, chỗ lắp là ${viet(h.a)}${h.b ? ` × ${viet(h.b)}` : ''} mm.`;
    if (!!d.dai !== !!h.dai) return 'Chỗ lắp này dành cho loại động cơ khác.';
    if (d.dai && (d.dai > h.dai! || d.rong! > h.rong!)) return `Thân ${viet(d.dai)} × ${viet(d.rong!)} mm không lọt khe ${viet(h.dai!)} × ${viet(h.rong!)} mm.`;
    if (d.vong && d.vong > h.vong!) return `Gờ quanh trục ${viet(d.vong)} mm không lọt lỗ ${viet(h.vong!)} mm.`;
    if (Math.abs((d.lech ?? 0) - (h.lech ?? 0)) > 0.6) return `Trục lệch tâm ${viet(d.lech ?? 0)} mm, còn lỗ của giá lệch ${viet(h.lech ?? 0)} mm.`;
    return null;
  }
  return `Không ghép được ${TEN_LOAI[a.loai]} với ${TEN_LOAI[b.loai]}. ${TEN_LOAI[a.loai][0].toUpperCase()}${TEN_LOAI[a.loai].slice(1)} chỉ lắp với ${VAO[a.loai]}.`;
}

export const diemCua = (m: Pick<Mon, 'loai' | 'kt'>) => timLoai(m.loai)!.diem(m.kt);
export const timDiem = (m: Pick<Mon, 'loai' | 'kt'>, id: string) => diemCua(m).find((d) => d.id === id);

/** Các kiểu khớp hợp lý cho một cặp điểm nối. Kiểu đầu tiên là mặc định. */
export function khopDuoc(a: Diem, b: Diem): KieuKhop[] {
  const c = [a, b], co = (l: Diem['loai']) => c.some((x) => x.loai === l);
  if (co('truc')) return c.some((x) => x.quay) ? ['xoay', 'co-dinh'] : c.every((x) => x.kieu === 'tron') ? ['co-dinh', 'xoay', 'truot'] : ['co-dinh'];
  if (a.loai === 'lo' && b.loai === 'lo') return ['co-dinh', 'xoay'];
  if (co('ren-ngoai')) return ['co-dinh', 'truot'];
  return ['co-dinh'];
}
/** Trục hoặc ren cắm sâu nhất được bao nhiêu mm. */
export function sauMax(a: Diem, b: Diem): number {
  const nam = [a, b].find((x) => x.loai === 'truc' || x.loai === 'ren-ngoai'), lo = nam === a ? b : a;
  if (!nam) return 0;
  return lo.xuyen ? nam.dai! : Math.min(nam.dai!, lo.dai!);
}
/** Lắp mặt động cơ chỉ xoay được từng nấc để lỗ vít còn trùng nhau. */
export const nacGoc = (a: Diem, b: Diem) => (a.loai === 'bich' || b.loai === 'bich' ? (a.mau!.b && Math.abs(a.mau!.a - a.mau!.b) < 0.1 && !a.mau!.dai ? 90 : 180) : 1);
/** Giới hạn của khớp theo cấu tạo món thật, người dùng chỉ được thu hẹp lại. */
export function bienKhop(kieu: KieuKhop, a: Diem, b: Diem, sau: number): { min: number; max: number; giua: number } {
  const q = a.quay ?? b.quay;
  if (kieu === 'xoay') return q ?? { min: -180, max: 180, giua: 0 };
  if (kieu === 'truot') return { min: 0, max: Math.max(0, sauMax(a, b) - sau), giua: 0 };
  return { min: 0, max: 0, giua: 0 };
}
export const taoKhop = (kieu: KieuKhop, a: Diem, b: Diem, sau: number): Khop => { const { min, max, giua } = bienKhop(kieu, a, b, sau); return { kieu, gt: giua, min, max }; };
export function ganMacDinh(cha: Mon, dc: Diem, dn: Diem): Gan {
  const kieu = khopDuoc(dc, dn)[0], nam = [dc, dn].find((x) => x.loai === 'truc' || x.loai === 'ren-ngoai'), lo = nam === dc ? dn : dc;
  const sau = nam ? Math.min(sauMax(dc, dn), lo.dai!) : 0;
  return { cha: cha.id, diemCha: dc.id, diemCon: dn.id, goc: 0, sau, khop: taoKhop(kieu, dc, dn, sau) };
}

/* ---------- Vị trí ---------- */
const MOT = new Vector3(1, 1, 1), LAT = new Matrix4().makeRotationX(Math.PI);
/** Hệ tọa độ tại điểm nối: Z chĩa ra ngoài, X là mốc 0 độ. */
export function heDiem(d: Diem): Matrix4 { const z = new Vector3(...d.n), x = new Vector3(...d.t); return new Matrix4().makeBasis(x, new Vector3().crossVectors(z, x), z).setPosition(...d.p); }
/** Vị trí của món con so với món cha. Công thức đối xứng, nên đổi vai cha con vẫn đúng. */
export function maTranGan(dc: Diem, dn: Diem, g: Pick<Gan, 'goc' | 'sau' | 'khop'>): Matrix4 {
  const goc = g.goc + (g.khop.kieu === 'xoay' ? g.khop.gt : 0), sau = g.sau + (g.khop.kieu === 'truot' ? g.khop.gt : 0);
  return heDiem(dc).multiply(new Matrix4().makeRotationZ(goc * DO)).multiply(new Matrix4().makeTranslation(0, 0, -sau)).multiply(LAT).multiply(heDiem(dn).invert());
}
export const maTranRieng = (m: Mon) => new Matrix4().compose(new Vector3(...m.p), new Quaternion(...m.q), MOT);
export function theGioi(ds: Mon[]): Map<string, Matrix4> {
  const mon = new Map(ds.map((m) => [m.id, m])), kq = new Map<string, Matrix4>();
  const tinh = (m: Mon, sau = 0): Matrix4 => {
    const cu = kq.get(m.id); if (cu) return cu;
    const cha = m.gan && sau < 500 ? mon.get(m.gan.cha) : undefined;
    const dc = cha && timDiem(cha, m.gan!.diemCha), dn = m.gan && timDiem(m, m.gan.diemCon);
    const w = cha && dc && dn ? tinh(cha, sau + 1).clone().multiply(maTranGan(dc, dn, m.gan!)) : maTranRieng(m);
    kq.set(m.id, w); return w;
  };
  for (const m of ds) tinh(m);
  return kq;
}
const lamTron = (x: number, c = 1e4) => Math.round(x * c) / c;
/** Ghi vị trí thật vào món để nó đứng riêng ở đúng chỗ đang thấy. */
export function dungRieng(m: Mon, w: Matrix4): Mon {
  const p = new Vector3(), q = new Quaternion(); w.decompose(p, q, new Vector3());
  const { gan: _, ...con } = m;
  return { ...con, p: [lamTron(p.x), lamTron(p.y), lamTron(p.z)], q: [lamTron(q.x, 1e6), lamTron(q.y, 1e6), lamTron(q.z, 1e6), lamTron(q.w, 1e6)] };
}

/* ---------- Cụm ---------- */
export function gocCum(ds: Mon[], id: string): string { let m = ds.find((x) => x.id === id), k = 0; while (m?.gan && k++ < 500) { const cha = ds.find((x) => x.id === m!.gan!.cha); if (!cha) break; m = cha; } return m?.id ?? id; }
/** Món này và mọi món gắn phía sau nó. */
export function nhanh(ds: Mon[], id: string): Set<string> { const kq = new Set([id]); for (let doi = true; doi; ) { doi = false; for (const m of ds) if (m.gan && kq.has(m.gan.cha) && !kq.has(m.id)) { kq.add(m.id); doi = true; } } return kq; }
export const cum = (ds: Mon[], id: string) => nhanh(ds, gocCum(ds, id));
export const daDung = (ds: Mon[], id: string, d: string) => ds.find((m) => (m.id === id && m.gan?.diemCon === d) || (m.gan?.cha === id && m.gan.diemCha === d));

/** Đổi món gốc của một cụm, mọi món vẫn ở nguyên chỗ. */
export function doiGoc(ds: Mon[], id: string): Mon[] {
  const w = theGioi(ds), chuoi: Mon[] = [];
  for (let m = ds.find((x) => x.id === id); m; m = m.gan && ds.find((x) => x.id === m!.gan!.cha)) chuoi.push(m);
  if (chuoi.length < 2) return ds;
  const moi = new Map<string, Mon>([[id, dungRieng(chuoi[0], w.get(id)!)]]);
  for (let i = 1; i < chuoi.length; i++) { const con = chuoi[i - 1], g = con.gan!; moi.set(chuoi[i].id, { ...chuoi[i], gan: { ...g, cha: con.id, diemCha: g.diemCon, diemCon: g.diemCha } }); }
  return ds.map((m) => moi.get(m.id) ?? m);
}
export type Dau = { mon: string; diem: string };
/** Gắn điểm `a` vào điểm `b`. Cả cụm của `a` chạy tới chỗ `b`. */
export function gan(ds: Mon[], a: Dau, b: Dau): { ds: Mon[] } | { loi: string } {
  const ma = ds.find((m) => m.id === a.mon), mb = ds.find((m) => m.id === b.mon), da = ma && timDiem(ma, a.diem), dn = mb && timDiem(mb, b.diem);
  if (!ma || !mb || !da || !dn) return { loi: 'Không tìm thấy điểm nối này.' };
  if (cum(ds, a.mon).has(b.mon)) return { loi: 'Hai món này đã ở cùng một cụm. M-Lab chưa hỗ trợ nối thành vòng kín.' };
  for (const [m, d] of [[ma, da], [mb, dn]] as const) { const x = daDung(ds, m.id, d.id); if (x) return { loi: `${d.ten} của ${m.ten} đã có món lắp vào rồi. Hãy chọn điểm khác hoặc tháo món cũ ra.` }; }
  const vi = xetHop(da, dn); if (vi) return { loi: vi };
  return { ds: doiGoc(ds, a.mon).map((m) => (m.id === a.mon ? { ...m, gan: ganMacDinh(mb, dn, da) } : m)) };
}
/* ---------- Cánh servo ---------- */
const laCanh = (m: Pick<Mon, 'loai'>) => m.loai.startsWith('canh-servo');
/** Lỗ răng và lỗ vít giữa của cánh nằm chồng lên nhau, rất dễ chọn nhầm. Cánh chỉ vào trục servo bằng lỗ răng, nên chỉ vào trục là lấy lỗ răng. */
export const diemVaoTruc = (ds: Mon[], m: Mon, tu: Diem, den: Diem): Diem => (laCanh(m) && tu.loai === 'lo' && den.loai === 'truc' && den.kieu?.startsWith('rang') && !daDung(ds, m.id, 'rang') ? timDiem(m, 'rang')! : tu);
/** Cánh bắt vít thẳng vào một servo mà chưa cắm vào trục: không có khớp nào quay được. */
export function canhNham(ds: Mon[]): { canh: Mon; servo: Mon; con: string } | null {
  for (const con of ds) {
    const cha = con.gan && ds.find((m) => m.id === con.gan!.cha); if (!cha) continue;
    const canh = [con, cha].find(laCanh), servo = [con, cha].find((m) => m.loai.startsWith('servo-'));
    if (canh && servo && !daDung(ds, canh.id, 'rang') && !daDung(ds, servo.id, 'truc') && !xetHop(timDiem(canh, 'rang')!, timDiem(servo, 'truc')!)) return { canh, servo, con: con.id };
  }
  return null;
}
/** Cánh và servo còn rời nhau, lắp vừa nhau. */
export function canhRoi(ds: Mon[]): { canh: Mon; servo: Mon } | null {
  for (const canh of ds) if (laCanh(canh) && !daDung(ds, canh.id, 'rang')) { const c = cum(ds, canh.id), servo = ds.find((m) => m.loai.startsWith('servo-') && !c.has(m.id) && !daDung(ds, m.id, 'truc') && !xetHop(timDiem(canh, 'rang')!, timDiem(m, 'truc')!)); if (servo) return { canh, servo }; }
  return null;
}
export function thao(ds: Mon[], id: string): Mon[] { const w = theGioi(ds); return ds.map((m) => (m.id === id && m.gan ? dungRieng(m, w.get(id)!) : m)); }
export function xoa(ds: Mon[], bo: Set<string>): Mon[] { const w = theGioi(ds); return ds.filter((m) => !bo.has(m.id)).map((m) => (m.gan && bo.has(m.gan.cha) ? dungRieng(m, w.get(m.id)!) : m)); }

/** Đổi loại hoặc kích thước của một món rồi xét lại mọi chỗ nối của nó. Chỗ nào hết hợp thì tách ra và nói rõ. */
export function doiMon(ds: Mon[], id: string, moi: Pick<Mon, 'loai' | 'kt'> & { ten?: string }): { ds: Mon[]; tach: string[] } {
  const w = theGioi(ds), tach: string[] = [], cu = ds.find((m) => m.id === id)!, thay: Mon = { ...cu, ...moi };
  // Thay bằng món khác thì số cân, vật liệu, mô-men của món cũ không còn đúng
  if (moi.loai !== cu.loai) { delete thay.nang; delete thay.vl; delete thay.rho; delete thay.luc; }
  const dich = (d: string) => timDiem(thay, d);
  const kq = ds.map((m) => {
    const x = m.id === id ? thay : m;
    if (!x.gan || (m.id !== id && x.gan.cha !== id)) return x;
    const cha = x.gan.cha === id ? thay : ds.find((y) => y.id === x.gan!.cha)!;
    const dc = cha === thay ? dich(x.gan.diemCha) : timDiem(cha, x.gan.diemCha), dn = x === thay ? dich(x.gan.diemCon) : timDiem(x, x.gan.diemCon);
    const vi = !dc || !dn ? 'Điểm nối cũ không còn.' : xetHop(dc, dn);
    if (vi) { tach.push(`${m.id === id ? cha.ten : m.ten}: ${vi}`); return dungRieng(x, w.get(m.id)!); }
    return { ...x, gan: chinhGan(x.gan, dc!, dn!) };
  });
  return { ds: kq, tach };
}
/** Giữ góc, độ sâu và giới hạn khớp nằm trong mức cho phép. */
export function chinhGan(g: Gan, dc: Diem, dn: Diem): Gan {
  const sm = sauMax(dc, dn), sau = Math.min(Math.max(0, g.sau), sm), nac = nacGoc(dc, dn), kieu = khopDuoc(dc, dn).includes(g.khop.kieu) ? g.khop.kieu : khopDuoc(dc, dn)[0];
  const b = bienKhop(kieu, dc, dn, sau), kep = (x: number, a: number, c: number) => Math.min(Math.max(x, a), c);
  if (kieu !== g.khop.kieu) return { ...g, sau, goc: Math.round(g.goc / nac) * nac, khop: taoKhop(kieu, dc, dn, sau) };
  const min = kep(g.khop.min, b.min, b.max), max = kep(g.khop.max, min, b.max);
  return { ...g, sau, goc: ((Math.round(g.goc / nac) * nac + 540) % 360) - 180, khop: { kieu, min, max, gt: kep(g.khop.gt, min, max) } };
}

/** Đếm số lỗ vít trùng nhau giữa hai món ghép bằng lỗ. Một lỗ thì còn xoay được, hai lỗ trở lên mới chắc. */
export function loTrung(ds: Mon[], id: string): number {
  const m = ds.find((x) => x.id === id), cha = m?.gan && ds.find((x) => x.id === m.gan!.cha);
  if (!m || !cha || timDiem(m, m.gan!.diemCon)?.loai !== 'lo') return 0;
  const w = theGioi(ds), diem = (x: Mon) => diemCua(x).filter((d) => d.loai === 'lo').map((d) => ({ co: d.co, p: new Vector3(...d.p).applyMatrix4(w.get(x.id)!), n: new Vector3(...d.n).transformDirection(w.get(x.id)!) }));
  if (timDiem(cha, m.gan!.diemCha)?.loai !== 'lo') return 0;
  const b = diem(cha);
  return diem(m).filter((x) => b.some((y) => y.co === x.co && y.p.distanceTo(x.p) < 0.5 && y.n.dot(x.n) < -0.99)).length;
}
export function hopCum(ds: Mon[], ids: Iterable<string>, w = theGioi(ds)): Box3 { const h = new Box3(); for (const id of ids) { const m = ds.find((x) => x.id === id); if (m) h.union(hopBao(m.loai, m.kt).clone().applyMatrix4(w.get(id)!)); } return h; }

const VL = ['nhua', 'mica', 'go', 'nhom', 'thep'], so1 = (x: unknown, a: number, b: number) => typeof x === 'number' && x >= a && x <= b;
/** Kiểm tra bài đọc từ tệp hoặc từ kho: số sai thì về mặc định, chỗ nối sai thì tách ra. Loại lạ thì báo hỏng. */
export function chuanHoa(tho: any): Mon[] {
  if (!Array.isArray(tho) || tho.length > 2000) throw new Error('hong');
  const thay = new Set<string>(), so3 = (x: any, k: number) => Array.isArray(x) && x.length === k && x.every((v) => Number.isFinite(v) && Math.abs(v) < 1e5);
  let ds: Mon[] = tho.map((m) => {
    const l = timLoai(m?.loai);
    if (!l || typeof m.id !== 'string' || thay.has(m.id) || !so3(m.p, 3) || !so3(m.q, 4)) throw new Error('hong');
    thay.add(m.id);
    const kt = Object.fromEntries(l.kichThuoc.map((k) => { const v = m.kt?.[k.id]; return [k.id, (k.kieu === 'so' ? typeof v === 'number' && v >= k.min && v <= k.max : k.luaChon.some(([g]) => g === v)) ? v : v === undefined ? k.cu ?? k.macDinh : k.macDinh]; }));
    const q = new Quaternion(...(m.q as [number, number, number, number])); if (q.length() < 0.5) q.identity(); q.normalize();
    const g = m.gan, gan = g && typeof g.cha === 'string' && [g.goc, g.sau, g.khop?.gt, g.khop?.min, g.khop?.max].every(Number.isFinite) && ['co-dinh', 'xoay', 'truot'].includes(g.khop.kieu) ? { cha: g.cha, diemCha: String(g.diemCha), diemCon: String(g.diemCon), goc: g.goc, sau: g.sau, khop: { kieu: g.khop.kieu, gt: g.khop.gt, min: g.khop.min, max: g.khop.max } } : undefined;
    return { id: m.id, loai: l.loai, ten: String(m.ten ?? l.ten).slice(0, 40), kt, p: m.p as V3, q: [q.x, q.y, q.z, q.w], ...(gan && { gan }), ...(VL.includes(m.vl) && { vl: m.vl }), ...(so1(m.rho, 0.01, 25) && { rho: m.rho }), ...(so1(m.nang, 0, 20_000) && { nang: m.nang }), ...(so1(m.luc, 0.01, 1000) && { luc: m.luc }) };
  });
  const dung = new Set<string>();
  for (const { id } of ds) {
    const m = ds.find((x) => x.id === id)!; if (!m.gan) continue;
    const cha = ds.find((x) => x.id === m.gan!.cha), dc = cha && timDiem(cha, m.gan.diemCha), dn = timDiem(m, m.gan.diemCon), ka = `${m.gan.cha}/${m.gan.diemCha}`, kb = `${id}/${m.gan.diemCon}`;
    const vong = (() => { let x: Mon | undefined = m; for (let i = 0; x?.gan; i++) { if (i > ds.length) return true; x = ds.find((y) => y.id === x!.gan!.cha); } return false; })();
    const hong = !cha || !dc || !dn || vong || dung.has(ka) || dung.has(kb) || !!xetHop(dc, dn);
    if (hong) ds = ds.map((x) => { if (x.id !== id) return x; const { gan: _, ...con } = x; return con; });
    else { dung.add(ka); dung.add(kb); ds = ds.map((x) => (x.id === id ? { ...x, gan: chinhGan(x.gan!, dc, dn) } : x)); }
  }
  return ds;
}
