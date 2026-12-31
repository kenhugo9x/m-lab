import { create } from 'zustand';
import { Vector3 } from 'three';
import { chayDiem, dangChay } from './dieu-hanh';
import { timChoHop, type ChoHop } from './cho-hop';
import { DongHoc, het } from './dong-hoc';
import { diThu, timDuong, type Chang, type KetQuaDi, type KieuDi } from './duong-di';
import type { BoiCanh } from './giai-diem';
import { gonViec, thanhChang, type NhatKy, type Viec } from './nhat-ky';
import { chupTuThe, dichTuThe, dsKhop, tenMoi, xetChuoi } from './dieu-khien';
import { giayThang } from './doan';
import { xemKep } from './kep';
import { bao, dungRobot } from './kho';
import type { Buoc, Goc, HuongTay, Mon, TuThe, V3 } from './kieu';
import { SucNang } from './suc-nang';
import { dungThu } from './thu';
import { XetDong, type TrangThaiVat } from './xet-dong';

/* Mục “Đi tới điểm”: giữ điểm đang chọn và kết quả tính, không ghi gì vào bài. */
export interface Diem3 { /** Đang mở: chạm bàn là đặt điểm */ mo: boolean; p: V3 | null; huong: HuongTay; /** Mọi khớp quay đều, hoặc tâm kẹp đi theo đường thẳng */ kieu: KieuDi; /** Hộp muốn gắp, khi điểm được đặt bằng cách chạm vào hộp */ hop: string; /** Đang sửa điểm của tư thế nào */ sua: string; /** Đang kéo điểm: chỉ tính góc khớp, chưa xét an toàn */ keo: boolean; tinh: boolean; /** Đang tìm chỗ gắp được cho hộp */ tim: boolean; kq: KetQuaDi | null; /** Tư thế vẽ mờ */ mo3: Goc | null }
const TRONG: Diem3 = { mo: false, p: null, huong: 'tu-chon', kieu: 'khop', sua: '', hop: '', keo: false, tinh: false, tim: false, kq: null, mo3: null };
export const dungDiem = create<Diem3>(() => TRONG);
const dat = (d: Partial<Diem3>) => dungDiem.setState(d), lay = () => dungDiem.getState();
/** Chạm mặt bàn thì điểm được đặt cao chừng này, vì tâm kẹp nằm sát bàn thì tay gắp chạm bàn. Đo trên cánh tay 4 đến 6 khớp của M-Lab. */
export const CAO_BAN = 25;
export const HAN = 600;

let nho: { mon: Mon[]; goc: Goc; vat: TrangThaiVat; dk: unknown; c: BoiCanh; dh: DongHoc | { loi: string } } | null = null;
function bo() {
  const { mon, dk } = dungRobot.getState(), { goc, vat } = dungThu.getState(); if (nho && nho.mon === mon && nho.goc === goc && nho.vat === vat && nho.dk === dk) return nho;
  const xet = new XetDong(mon, goc, vat); return (nho = { mon, goc, vat, dk, c: { xet, suc: nho && nho.mon === mon && nho.dk === dk ? nho.c.suc : new SucNang(mon, dk), dk, goc, vat }, dh: DongHoc.tao(xet, vat.cho) });
}
export const boDiem = () => bo();
let luot = 0;
/** Tính lại từ đầu, chia thành từng đoạn ngắn để điện thoại không khựng. */
function tinhLai() {
  const cua = ++luot, { mo, p, huong, kieu, hop } = lay(); if (!mo || !p || dangChay()) return; const { c, dh } = bo();
  if ('loi' in dh) return dat({ tinh: false, mo3: null, kq: { cach: null, loi: { loai: 'chua-ho-tro', chu: dh.loi }, tam: null, so: 0, an: 0, chang: [], duong: [], nhac: false } });
  const g = timDuong(c, dh, p, huong, kieu, c.xet.mon.find((m) => m.id === hop)); dat({ tinh: true });
  const chay = () => { if (cua !== luot) return; const t = performance.now(); for (;;) { const r = g.next(); if (r.done) return dat({ tinh: false, kq: r.value, mo3: r.value.cach?.goc ?? null }); if (performance.now() - t > 10) break; } setTimeout(chay); };
  chay();
}
const han = (p: V3): V3 => [0, 1, 2].map((i) => Math.round(Math.min(HAN, Math.max(i === 2 ? 0 : -HAN, p[i])) * 10) / 10) as V3;
export function datDiem(p: V3, keo = false, hop = '') {
  const q = han(keo ? (p.map(Math.round) as V3) : p); if (dangChay()) return; dat({ p: q, keo, hop });
  if (!keo) return tinhLai();
  // Lúc đang kéo chỉ dò từ tư thế vừa rồi nên theo kịp ngón tay
  luot++; const { c, dh } = bo(); if ('loi' in dh) return; const r = dh.giai(new Vector3(...q), dh.q(lay().mo3 ?? c.goc), lay().huong); dat({ tinh: false, kq: null, mo3: { ...c.goc, ...dh.goc(r.q) } });
}
export const thaDiem = () => { const { p } = lay(); if (p) datDiem(p); };
let nk: NhatKy | null = null, cho: { v: Viec; nk: NhatKy } | null = null, khopCuoi: Goc | null = null;
/** Hai bộ góc coi như một: robot đang đứng đúng ở đó. */
const nhuNhau = (a: Goc, b: Goc) => dsKhop(dungRobot.getState().mon).every((k) => Math.abs((a[k.id] ?? k.gt) - (b[k.id] ?? k.gt)) < 0.3);
/** Cho tay đi hoặc kẹp, và ghi nhớ việc này để lúc thêm vào chuỗi không thiếu chặng. */
function lam(v: Viec, diem: NonNullable<TuThe['diem']>) {
  const { goc, vat } = dungThu.getState(); if (!nk || !nhuNhau(nk.den, goc)) nk = { goc0: goc, vat0: vat, den: goc, ds: [] };
  chayDiem(v.chang, diem); cho = { v, nk };
}
function xongViec(t: { goc: Goc; vat: TrangThaiVat; tin: string; loi: string }) {
  const x = cho; cho = null; if (!x) return; if (t.loi || t.tin !== 'Tay gắp đã tới điểm.') { nk = null; return; }
  // Tới đúng chỗ bước cuối của chuỗi thì các chặng vừa đi đã có trong chuỗi rồi
  nk = khopCuoi && nhuNhau(khopCuoi, t.goc) ? { goc0: t.goc, vat0: t.vat, den: t.goc, ds: [] } : { ...x.nk, den: t.goc, ds: [...x.nk.ds, x.v] };
}
/** Các chặng đã đi mà chưa có trong chuỗi. */
function changDaDi(): (Chang & { ten?: string })[] {
  const { goc } = dungThu.getState(); if (!nk?.ds.length || !nhuNhau(nk.den, goc)) return []; const { goc0, vat0, ds } = nk, gon = gonViec(ds), kq = thanhChang(goc0, gon); if (gon.length === ds.length) return kq;
  // Bỏ bớt mấy lần đi thử ở giữa: chạy thử lại xem đường rút gọn có vướng không, vướng thì giữ đủ
  const { c, dh } = bo(); if ('loi' in dh) return kq; const r = het(diThu({ ...c, goc: goc0, vat: vat0, xet: new XetDong(c.xet.mon, goc0, vat0) }, dh, kq, 'tu-chon')); return r.loi ? thanhChang(goc0, ds) : kq;
}
/** Hộp đang nằm giữa hai ngón, hoặc đang được cầm. */
export const kepNay = () => { const { c } = bo(); return xemKep(c.xet, c.goc, c.vat); };
/** Khép ngón để kẹp hộp, hoặc mở ra để thả. */
export function kepTha() { const k = kepNay(), { p, huong } = lay(); if (k && p && !dangChay()) lam({ loai: 'kep', chang: [{ goc: k.den, thang: false }], ten: `${k.cam ? 'Thả' : 'Kẹp'} ${k.hop.ten}` }, { p, huong }); }
/** Xoay hộp nằm trên bàn cho hai cạnh song song với hai ngón. Đổi trong bài, Hoàn tác được. */
export function xoayHop(id: string, goc: number) {
  const kho = dungRobot.getState(), t = dungThu.getState(), a = (goc * Math.PI) / 360; if (dangChay()) return; kho.ghiNho();
  const { [id]: cu, ...cho } = t.vat.cho; kho.datMon(kho.mon.map((m) => (m.id === id ? { ...m, p: cu?.p ?? m.p, q: [0, 0, Math.sin(a), Math.cos(a)] as Mon['q'] } : m)));
  // Đổi hộp không làm cánh tay quay về góc cũ
  dungThu.setState({ goc: t.goc, vat: { ...t.vat, cho } });
}
/** Chạy phép tìm chỗ thành từng đoạn ngắn. Bài đổi giữa chừng thì bỏ. */
function timCho(id: string, xong: (c: ChoHop | null) => void, bo?: () => void) {
  const { mon, dk } = dungRobot.getState(), { goc, vat } = dungThu.getState(), g = timChoHop(mon, dk, goc, vat, id, CAO_BAN);
  const chay = () => { const t = performance.now(); for (;;) { if (dungRobot.getState().mon !== mon || dungThu.getState().vat !== vat || dangChay()) { dat({ tim: false }); return bo?.(); } const r = g.next(); if (r.done) { dat({ tim: false }); return xong(r.value); } if (performance.now() - t > 10) break; } setTimeout(chay); };
  chay();
}
const datCho = (id: string, c: ChoHop) => {
  const kho = dungRobot.getState(), t = dungThu.getState(), { [id]: _, ...cho } = t.vat.cho; kho.datMon(kho.mon.map((m) => (m.id === id ? { ...m, ...c } : m))); dungThu.setState({ goc: t.goc, vat: { ...t.vat, cho } });
};
/** Hộp vừa lấy từ thư viện: chuyển tới chỗ tay gắp với tới và ôm được, nếu chỗ vừa đặt không gắp được. */
export function datDeGap(id: string) {
  const { mon } = dungRobot.getState(), h = mon.find((m) => m.id === id); if (h?.loai !== 'hop-gap' || dangChay() || mon.filter((m) => m.loai === 'tay-gap').length !== 1) return;
  timCho(id, (c) => { if (c && (c.p[0] !== h.p[0] || c.p[1] !== h.p[1] || c.q[2] !== h.q[2])) { datCho(id, c); bao(`Đã đặt ${h.ten} vào chỗ tay gắp với tới được.`); } },
    // Đang tìm mà bài đổi, ví dụ thêm hộp nữa: hộp này còn nguyên chỗ thì tìm lại
    () => { const x = dungRobot.getState().mon.find((m) => m.id === id); if (x && x.p === h.p && x.q === h.q) datDeGap(id); });
}
/** Nút “Dời hộp tới chỗ gắp được”. Đổi trong bài, Hoàn tác được. */
export function doiHop(id: string) {
  if (dangChay()) return; dat({ tim: true });
  timCho(id, (c) => { const h = dungRobot.getState().mon.find((m) => m.id === id)!; if (!c) { const b = bo(), n = 'loi' in b.dh ? 0 : b.dh.khop.length; return bao(`Đã thử nhiều chỗ quanh robot mà tay không gắp được ${h.ten}.${n && n < 4 ? ` Cánh tay ${n} khớp không cúi xuống bàn được, hãy dùng cánh tay từ 4 khớp.` : ''}`); } dungRobot.getState().ghiNho(); datCho(id, c); datDiem([c.p[0], c.p[1], CAO_BAN], false, id); bao(`Đã dời ${h.ten} tới chỗ gắp được.`); });
}
/** Chạm một món thì lấy chỗ chạm, riêng hộp thì lấy tâm hộp để hai ngón ôm vào giữa. */
export function chamDiem(x: number, y: number, z: number, mon: Mon | null, tam: V3) {
  const k = kepNay(), { c, dh } = bo();
  // Đang cầm hộp thì đặt điểm sao cho đáy hộp vừa chạm mặt được chỉ
  if (k?.cam && k.hop.id !== mon?.id && !('loi' in dh)) { const day = c.vat.cho[k.hop.id]?.p[2] ?? k.hop.p[2]; return datDiem([Math.round(x), Math.round(y), z + dh.tam(c.goc)[2] - day + 0.2]); }
  datDiem((mon?.loai === 'hop-gap' ? [tam[0], tam[1], Math.max(CAO_BAN, tam[2])] : [x, y, Math.max(CAO_BAN, z)]).map(Math.round) as V3, false, mon?.loai === 'hop-gap' ? mon.id : ''); }
export function moDiem() { const { dh, c } = bo(); dungRobot.setState({ chon: [], lap: null }); dat({ mo: true, p: lay().p ?? ('loi' in dh ? [0, 0, 100] : han(dh.tam(c.goc))) }); tinhLai(); }
export const dongDiem = () => { luot++; dat({ mo: false, sua: '', hop: '', tinh: false, keo: false, kq: null, mo3: null }); };
export const datKieu = (kieu: KieuDi) => { dat({ kieu }); tinhLai(); };
export const datHuong = (huong: HuongTay) => { dat({ huong }); tinhLai(); };
/** Vì sao chưa đi được, null là đi được. */
export const chanDi = (s: Diem3) => (s.keo || s.tinh || !s.kq ? 'Đang tính…' : s.kq.loi ? s.kq.loi.chu : null);
export function diToiDiem() { const s = lay(); if (chanDi(s) || dangChay()) return; if (s.hop) dat({ p: han(s.kq!.tam!) }); lam({ loai: 'di', chang: s.kq!.chang, ten: '' }, { p: s.p!, huong: s.huong }); }

/** Mở lại điểm của một tư thế đã lưu để chỉnh hoặc tính lại. */
export function suaDiem(t: TuThe) { if (!t.diem || dangChay()) return; moDiem(); dat({ hop: '', p: t.diem.p, huong: t.diem.huong, sua: t.id }); tinhLai(); }
/** Tư thế có điểm mà robot nay không còn đưa tâm kẹp tới đúng điểm đó: hình dạng cánh tay hoặc chỗ đặt robot đã đổi. */
export function canTinhLai(mon: Mon[], ds: TuThe[]): Set<string> {
  const co = ds.filter((t) => t.diem); if (!co.length) return new Set(); const xet = new XetDong(mon), dh = DongHoc.tao(xet);
  return new Set(co.filter((t) => 'loi' in dh || new Vector3(...dh.tam(dichTuThe(xet.khop, t))).distanceTo(new Vector3(...t.diem!.p)) > 1).map((t) => t.id));
}
/** Lưu tư thế đích, kèm điểm. Có `chuoi` thì thêm cả các chặng nhấc tay và nối vào cuối chuỗi động tác. */
export function luuDiem(ten: string, chuoi = false) {
  const { p, huong, kq, sua, hop } = lay(), { mon, dk, datDk } = dungRobot.getState(), ds = dsKhop(mon); if (!p || !kq?.cach || kq.loi || dangChay()) return;
  const cu = !chuoi && dk.tuThe.find((t) => t.id === sua), goc = chupTuThe(ds, kq.cach.goc), diem = { p: hop ? han(kq.tam!) : p, huong };
  if (cu) { datDk({ tuThe: dk.tuThe.map((t) => (t.id === cu.id ? { ...t, goc, diem } : t)) }); dat({ sua: '' }); return bao(`Đã ghi điểm mới vào tư thế “${cu.ten}”.`); }
  const tuThe = [...dk.tuThe], moi: string[] = [], them = (t: string, d: Omit<TuThe, 'id' | 'ten'>) => { const id = Math.random().toString(36).slice(2, 10); tuThe.push({ id, ten: tenMoi(t.slice(0, 40), tuThe), ...d }); moi.push(id); };
  // Đang đứng sẵn ở điểm thì bước cuối vừa đi chính là điểm này
  const daDi = chuoi ? changDaDi() : [], taiCho = kq.cach.quay < 0.05, cuoi = taiCho ? daDi.pop() : undefined, dau = daDi[daDi.length - 1]?.goc ?? {}, sap = taiCho ? [] : kq.chang, goi = ten.trim().slice(0, 30) || cuoi?.ten || 'Điểm', bc: (Chang & { ten?: string })[] = chuoi ? [...daDi, ...sap.slice(0, -1).map((c) => ({ ...c, goc: { ...kq.cach!.goc, ...dau, ...c.goc } }))] : [];
  bc.forEach((c, i) => them(c.ten ?? `${goi} (chặng ${bc.slice(0, i + 1).filter((x) => !x.ten).length})`, { goc: chupTuThe(ds, c.goc) })); them(goi, { goc, diem });
  const thang = [...bc.map((c) => c.thang), (cuoi ?? sap[sap.length - 1])?.thang];
  const xong = tuThe[tuThe.length - 1].ten; if (!chuoi) { datDk({ tuThe }); return bao(`Đã lưu tư thế “${xong}”.`); }
  let c: Buoc[] = [...dk.chuoi, ...moi.map((id, i): Buoc => ({ tuThe: id, giay: 1, ...(thang[i] && { thang: true }) }))]; const x = xetChuoi(ds, tuThe, c, dk.lap, giayThang(new XetDong(mon)));
  // Bước nào 1 giây không kịp thì đặt đúng số giây servo cần
  c = c.map((b, i) => (i >= dk.chuoi.length && x[i].can ? { ...b, giay: x[i].can! } : b)); datDk({ tuThe, chuoi: c }); const t = dungThu.getState(); khopCuoi = goc; nk = { goc0: t.goc, vat0: t.vat, den: t.goc, ds: [] }; bao(`Đã lưu “${xong}” và thêm vào cuối chuỗi. Mở bảng Chạy để xem.`);
}

// Robot, góc hoặc hộp đổi thì kết quả cũ không còn đúng
const khiDoi = () => { if (lay().mo && !lay().keo) tinhLai(); };
dungRobot.subscribe((s, cu) => { if (s.id !== cu.id) { luot++; nk = cho = khopCuoi = null; dungDiem.setState(TRONG); } else if (s.lap && !cu.lap && lay().mo) dongDiem(); else if (s.mon !== cu.mon || s.dk !== cu.dk) khiDoi(); });
dungThu.subscribe((s, cu) => { if (s.viec !== 'nghi') { luot++; return; } if (cu.viec !== 'nghi') xongViec(s); if (s.goc !== cu.goc || s.vat !== cu.vat || cu.viec !== 'nghi') khiDoi(); });
