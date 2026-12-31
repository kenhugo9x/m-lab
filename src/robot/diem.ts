import { create } from 'zustand';
import { Vector3 } from 'three';
import { chayDiem, dangChay } from './dieu-hanh';
import { DongHoc } from './dong-hoc';
import { timDuong, type KetQuaDi, type KieuDi } from './duong-di';
import type { BoiCanh } from './giai-diem';
import { dungRobot } from './kho';
import type { Goc, HuongTay, Mon, V3 } from './kieu';
import { SucNang } from './suc-nang';
import { dungThu } from './thu';
import { XetDong, type TrangThaiVat } from './xet-dong';

/* Mục “Đi tới điểm”: giữ điểm đang chọn và kết quả tính, không ghi gì vào bài. */
export interface Diem3 { /** Đang mở: chạm bàn là đặt điểm */ mo: boolean; p: V3 | null; huong: HuongTay; /** Mọi khớp quay đều, hoặc tâm kẹp đi theo đường thẳng */ kieu: KieuDi; /** Đang kéo điểm: chỉ tính góc khớp, chưa xét an toàn */ keo: boolean; tinh: boolean; kq: KetQuaDi | null; /** Tư thế vẽ mờ */ mo3: Goc | null }
const TRONG: Diem3 = { mo: false, p: null, huong: 'tu-chon', kieu: 'khop', keo: false, tinh: false, kq: null, mo3: null };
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
  const cua = ++luot, { mo, p, huong, kieu } = lay(); if (!mo || !p || dangChay()) return; const { c, dh } = bo();
  if ('loi' in dh) return dat({ tinh: false, mo3: null, kq: { cach: null, loi: { loai: 'chua-ho-tro', chu: dh.loi }, tam: null, so: 0, an: 0, chang: [], duong: [], nhac: false } });
  const g = timDuong(c, dh, p, huong, kieu); dat({ tinh: true });
  const chay = () => { if (cua !== luot) return; const t = performance.now(); for (;;) { const r = g.next(); if (r.done) return dat({ tinh: false, kq: r.value, mo3: r.value.cach?.goc ?? null }); if (performance.now() - t > 10) break; } setTimeout(chay); };
  chay();
}
const han = (p: V3): V3 => [0, 1, 2].map((i) => Math.round(Math.min(HAN, Math.max(i === 2 ? 0 : -HAN, p[i])))) as V3;
export function datDiem(p: V3, keo = false) {
  const q = han(p); if (dangChay()) return; dat({ p: q, keo });
  if (!keo) return tinhLai();
  // Lúc đang kéo chỉ dò từ tư thế vừa rồi nên theo kịp ngón tay
  luot++; const { c, dh } = bo(); if ('loi' in dh) return; const r = dh.giai(new Vector3(...q), dh.q(lay().mo3 ?? c.goc), lay().huong); dat({ tinh: false, kq: null, mo3: { ...c.goc, ...dh.goc(r.q) } });
}
export const thaDiem = () => { const { p } = lay(); if (p) datDiem(p); };
/** Chạm một món thì lấy chỗ chạm, riêng hộp thì lấy tâm hộp để hai ngón ôm vào giữa. */
export function chamDiem(x: number, y: number, z: number, mon: Mon | null, tam: V3) { datDiem(mon?.loai === 'hop-gap' ? [tam[0], tam[1], Math.max(CAO_BAN, tam[2])] : [x, y, Math.max(CAO_BAN, z)]); }
export function moDiem() { const { dh, c } = bo(); dungRobot.setState({ chon: [], lap: null }); dat({ mo: true, p: lay().p ?? ('loi' in dh ? [0, 0, 100] : han(dh.tam(c.goc))) }); tinhLai(); }
export const dongDiem = () => { luot++; dat({ mo: false, tinh: false, keo: false, kq: null, mo3: null }); };
export const datKieu = (kieu: KieuDi) => { dat({ kieu }); tinhLai(); };
export const datHuong = (huong: HuongTay) => { dat({ huong }); tinhLai(); };
/** Vì sao chưa đi được, null là đi được. */
export const chanDi = (s: Diem3) => (s.keo || s.tinh || !s.kq ? 'Đang tính…' : s.kq.loi ? s.kq.loi.chu : null);
export function diToiDiem() { const s = lay(); if (chanDi(s) || dangChay()) return; chayDiem(s.kq!.chang, { p: s.p!, huong: s.huong }); }

// Robot, góc hoặc hộp đổi thì kết quả cũ không còn đúng
const khiDoi = () => { if (lay().mo && !lay().keo) tinhLai(); };
dungRobot.subscribe((s, cu) => { if (s.id !== cu.id) { luot++; dungDiem.setState(TRONG); } else if (s.lap && !cu.lap && lay().mo) dongDiem(); else if (s.mon !== cu.mon || s.dk !== cu.dk) khiDoi(); });
dungThu.subscribe((s, cu) => { if (s.viec !== 'nghi') { luot++; return; } if (s.goc !== cu.goc || s.vat !== cu.vat || cu.viec !== 'nghi') khiDoi(); });
