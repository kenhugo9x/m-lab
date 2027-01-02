import { Matrix4, Quaternion, Vector3 } from 'three';
import { create } from 'zustand';
import { dungKho } from '../trang-thai';
import { ktMacDinh, timLoai } from './danh-muc';
import { hopBao } from './hinh';
import type { Dau } from './lap-rap';
import { canhNham, chinhGan, chuanHoa, cum, daDung, doiMon, dungRieng, gan, gocCum, hopCum, maTranRieng, taoKhop, thao, theGioi, timDiem, xoa } from './lap-rap';
import { timChamDan, type Cham } from './va-cham';
import { luuTruoc } from '../cap-nhat';
import { docBai, dsBai, luuBai, xoaBai } from './luu';
import type { DieuKhien, Gan, KieuKhop, KT, Mon, V3 } from './kieu';
import { apDung, chuanHoaDk, DK_TRONG } from './dieu-khien';
import { dungThu, THU_TRONG } from './thu';

const KHOA_MO = 'm-lab.robot-dang-mo';
const ma = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
/** Dùng chung chỗ hiện thông báo của ứng dụng, không đụng dữ liệu phòng Điện tử. */
export const bao = (chu: string) => dungKho.getState().bao(chu);
/** Đang lắp: `tu` là điểm đã chọn trên món thứ nhất, chờ điểm thứ hai. */
export interface DangLap { mon: string; tu?: string }

/** Một nấc Hoàn tác: cả robot lẫn phần điều khiển (tên khớp, tư thế, chuỗi, bảng ghép). */
interface Nac { mon: Mon[]; dk: DieuKhien }

interface KhoRobot {
  sanSang: boolean; id: string; ten: string; mon: Mon[]; dk: DieuKhien; chon: string[]; luu: 'da-luu' | 'dang-luu' | 'loi'; lanSua: number;
  truoc: Nac[]; sau: Nac[]; chonNhieu: boolean; lap: DangLap | null;
  /** Các cặp món đang xuyên vào nhau */
  cham: Cham[];
  khoiDong(): Promise<void>;
  ghiNho(): void; hoanTac(): void; lamLai(): void;
  /** Đổi ngay mà không ghi vào Hoàn tác, dùng khi đang kéo. Gọi ghiNho() trước. */
  datMon(mon: Mon[]): void;
  /** Đổi phần điều khiển. `nhanh` là không ghi thêm nấc Hoàn tác. */
  datDk(d: Partial<DieuKhien>, nhanh?: boolean): void;
  /** Ghi giá trị khớp và chỗ của hộp vào bài */
  ghiGoc(mon: Mon[]): void;
  them(loai: string, x?: number, y?: number): void;
  chonMot(id: string | null, them?: boolean): void;
  datChonNhieu(b: boolean): void;
  doi(d: V3): void;
  datViTri(id: string, truc: 0 | 1 | 2, mm: number): void;
  xoay(truc: 0 | 1 | 2, do_: number): void;
  xuongBan(): void;
  xoaChon(): void; nhanDoi(): void; thaoChon(): void;
  batDauLap(id: string, tu?: string): void; huyLap(): void;
  gan(a: Dau, b: Dau): boolean;
  /** Cắm cánh servo vào trục. Cánh đang bắt nhầm vào thân servo thì tháo ra trước. */
  ganTruc(canh: string, servo: string): void;
  suaGan(id: string, d: Partial<Pick<Gan, 'goc' | 'sau'>>): void;
  suaKhop(id: string, d: { kieu?: KieuKhop; min?: number; max?: number }): void;
  suaKt(id: string, kt: KT, nhanh?: boolean): void;
  /** Vật liệu, khối lượng riêng, số cân, mô-men servo. `undefined` là bỏ số đã nhập. */
  suaNang(id: string, d: Pick<Mon, 'vl' | 'rho' | 'nang' | 'luc'>): void;
  thayBang(id: string, loai: string): void;
  datTenMon(id: string, ten: string): void;
  doiTen(ten: string): void; luuNgay(): Promise<void>; moBai(id: string): Promise<void>; taoBai(ten: string, mon?: Mon[], dk?: DieuKhien): Promise<void>; boBai(id: string): Promise<void>;
}

export const tenMoi = (loai: string, ds: Mon[]) => { const kh = timLoai(loai)!.kyHieu; let i = 1; while (ds.some((m) => m.ten === kh + i)) i++; return kh + i; };
let hen: ReturnType<typeof setTimeout> | undefined;

export const dungRobot = create<KhoRobot>((set, get) => {
  const sua = (mon: Mon[], khac: Partial<KhoRobot> = {}) => { get().ghiNho(); set((s) => ({ mon, lanSua: s.lanSua + 1, ...khac })); };
  const nap = (id: string, ten: string, mon: Mon[], dk?: unknown) => { try { mon = chuanHoa(mon); } catch { /* bài lạ thì mở nguyên trạng */ } localStorage.setItem(KHOA_MO, id); set({ id, ten, mon, dk: chuanHoaDk(dk), chon: [], truoc: [], sau: [], lap: null, chonNhieu: false, luu: 'da-luu', sanSang: true }); };
  const chep = (a: Nac[], b: Nac[], nguoc: boolean) => {
    if (!a.length) return;
    const { mon, dk } = a[a.length - 1], co = new Set(mon.map((m) => m.id));
    set((s) => ({ mon, dk, lanSua: s.lanSua + 1, lap: null, chon: s.chon.filter((c) => co.has(c)), ...(nguoc ? { truoc: a.slice(0, -1), sau: [...b, { mon: s.mon, dk: s.dk }] } : { sau: a.slice(0, -1), truoc: [...b, { mon: s.mon, dk: s.dk }] }) }));
  };
  /** Các món gốc của những cụm đang chọn. */
  const goc = () => new Set(get().chon.map((id) => gocCum(get().mon, id)));
  /** Không để cụm chìm dưới mặt bàn. */
  const kheNoi = (ds: Mon[], ids: Set<string>) => { for (const g of ids) { const z = hopCum(ds, cum(ds, g)).min.z; if (z < -0.05) ds = ds.map((m) => (m.id === g ? { ...m, p: [m.p[0], m.p[1], Math.round((m.p[2] - z) * 100) / 100] } : m)); } return ds; };

  return {
    sanSang: false, id: '', ten: '', mon: [], dk: DK_TRONG, chon: [], luu: 'da-luu', lanSua: 0, truoc: [], sau: [], chonNhieu: false, lap: null, cham: [],
    async khoiDong() {
      if (get().sanSang) return;
      try {
        const cu = localStorage.getItem(KHOA_MO), b = (cu && (await docBai(cu))) || (await dsBai())[0];
        if (b) nap(b.id, b.ten, b.ban.mon, b.ban.dk); else await get().taoBai('Robot đầu tiên');
      } catch { nap(ma(), 'Robot chưa lưu được', []); set({ luu: 'loi' }); }
    },
    ghiNho: () => set((s) => ({ truoc: [...s.truoc.slice(-49), { mon: s.mon, dk: s.dk }], sau: [] })),
    hoanTac: () => chep(get().truoc, get().sau, true),
    lamLai: () => chep(get().sau, get().truoc, false),
    datMon: (mon) => set((s) => ({ mon, lanSua: s.lanSua + 1 })),
    datDk(d, nhanh) { if (!nhanh) get().ghiNho(); set((s) => ({ dk: { ...s.dk, ...d }, lanSua: s.lanSua + 1 })); },
    ghiGoc: (mon) => sua(mon),
    them(loai, x = 0, y = 0) {
      const l = timLoai(loai); if (!l) return;
      const kt = ktMacDinh(l), h = hopBao(loai, kt), { mon } = get(), w = theGioi(mon), rong = h.max.x - h.min.x;
      // Tìm chỗ trống gần nơi thả để không chồng lên món khác
      const hop = mon.map((m) => hopBao(m.loai, m.kt).clone().applyMatrix4(w.get(m.id)!));
      for (let i = 0; i < 40 && hop.some((k) => k.min.x < x + h.max.x + 2 && k.max.x > x + h.min.x - 2 && k.min.y < y + h.max.y + 2 && k.max.y > y + h.min.y - 2 && k.min.z < h.max.z - h.min.z); i++) x += Math.max(10, rong / 2);
      const m: Mon = { id: ma(), loai, ten: tenMoi(loai, mon), kt, p: [Math.round(x), Math.round(y), Math.round(-h.min.z * 100) / 100], q: [0, 0, 0, 1] };
      sua([...mon, m], { chon: [m.id], lap: null });
    },
    chonMot(id, them = get().chonNhieu) { set((s) => ({ chon: id === null ? (them ? s.chon : []) : them ? (s.chon.includes(id) ? s.chon.filter((x) => x !== id) : [...s.chon, id]) : [id] })); },
    datChonNhieu: (b) => set((s) => ({ chonNhieu: b, chon: b ? s.chon : s.chon.slice(-1) })),
    doi(d) { const g = goc(); if (g.size) sua(kheNoi(get().mon.map((m) => (g.has(m.id) ? { ...m, p: m.p.map((v, i) => Math.round((v + d[i]) * 100) / 100) as V3 } : m)), g)); },
    datViTri(id, truc, mm) { const g = gocCum(get().mon, id); sua(kheNoi(get().mon.map((m) => (m.id === g ? { ...m, p: m.p.map((v, i) => (i === truc ? mm : v)) as V3 } : m)), new Set([g]))); },
    xoay(truc, do_) {
      const g = goc(), { mon, chon } = get(); if (!g.size) return;
      const w = theGioi(mon), t = new Vector3().setFromMatrixPosition(w.get(chon[chon.length - 1])!), a = new Vector3(+(truc === 0), +(truc === 1), +(truc === 2));
      const R = new Matrix4().makeTranslation(t).multiply(new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromAxisAngle(a, (do_ * Math.PI) / 180))).multiply(new Matrix4().makeTranslation(t.negate()));
      sua(kheNoi(mon.map((m) => (g.has(m.id) ? dungRieng(m, R.clone().multiply(maTranRieng(m))) : m)), g));
    },
    xuongBan() { const g = goc(); let ds = get().mon; for (const id of g) { const z = hopCum(ds, cum(ds, id)).min.z; ds = ds.map((m) => (m.id === id ? { ...m, p: [m.p[0], m.p[1], Math.round((m.p[2] - z) * 100) / 100] } : m)); } if (g.size) sua(ds); },
    xoaChon() { const { chon, mon } = get(); if (chon.length) sua(xoa(mon, new Set(chon)), { chon: [], lap: null }); },
    nhanDoi() {
      const { chon, mon } = get(); if (!chon.length) return;
      const w = theGioi(mon), id = new Map(chon.map((c) => [c, ma()])), h = hopCum(mon, chon, w), dich = Math.ceil((h.max.x - h.min.x + 15) / 5) * 5, ds = [...mon];
      for (const m of mon) if (id.has(m.id)) {
        const rieng = !m.gan || !id.has(m.gan.cha), x = rieng ? dungRieng(m, w.get(m.id)!) : m;
        ds.push({ ...x, id: id.get(m.id)!, ten: tenMoi(m.loai, ds), kt: { ...m.kt }, ...(rieng ? { p: [x.p[0] + dich, x.p[1], x.p[2]] as V3 } : { gan: { ...m.gan!, cha: id.get(m.gan!.cha)! } }) });
      }
      sua(ds, { chon: [...id.values()], lap: null });
    },
    thaoChon() {
      const { chon, mon } = get(), c = chon.filter((id) => mon.find((m) => m.id === id)?.gan); if (!c.length) return;
      sua(c.reduce(thao, mon)); bao('Đã tháo ra. Kéo món đó đi chỗ khác, những món gắn sau nó đi theo.');
    },
    batDauLap: (id, tu) => set({ lap: { mon: id, tu }, chon: [id], chonNhieu: false }),
    huyLap: () => set({ lap: null }),
    gan(a, b) {
      const { mon } = get(), r = gan(mon, a, b);
      if ('loi' in r) { bao(r.loi); return false; }
      sua(r.ds, { lap: null, chon: [a.mon] });
      const t = (id: string) => mon.find((m) => m.id === id)!.ten, m = r.ds.find((x) => x.id === a.mon)!, nham = canhNham(r.ds), coRang = [a, b].some((d) => d.diem === 'rang');
      bao(`Đã gắn ${t(a.mon)} vào ${t(b.mon)}.${coRang && m.gan?.khop.kieu === 'xoay' ? ' Mở bảng Khớp và kéo thanh để quay thử.' : nham && [a.mon, b.mon].includes(nham.canh.id) && [a.mon, b.mon].includes(nham.servo.id) ? ' Nhưng cánh chưa vào trục nên chưa quay được. Mở bảng Khớp để gắn lại.' : ''}`);
      return true;
    },
    ganTruc(canh, servo) {
      const { mon } = get(), nham = canhNham(mon), r = gan(nham?.canh.id === canh && nham.servo.id === servo ? thao(mon, nham.con) : mon, { mon: canh, diem: 'rang' }, { mon: servo, diem: 'truc' });
      if ('loi' in r) return bao(r.loi);
      sua(r.ds, { lap: null, chon: [canh] }); bao('Đã gắn cánh vào trục. Kéo thanh để quay thử.');
    },
    suaGan(id, d) { sua(get().mon.map((m) => (m.id === id && m.gan ? { ...m, gan: chinhGan({ ...m.gan, ...d }, ...hai(get().mon, m)) } : m))); },
    suaKhop(id, d) {
      sua(get().mon.map((m) => {
        if (m.id !== id || !m.gan) return m;
        const [dc, dn] = hai(get().mon, m), g = m.gan;
        return { ...m, gan: d.kieu && d.kieu !== g.khop.kieu ? { ...g, khop: taoKhop(d.kieu, dc, dn, g.sau) } : chinhGan({ ...g, khop: { ...g.khop, ...d } }, dc, dn) };
      }));
    },
    suaKt(id, kt, nhanh) {
      const { mon } = get(), cu = mon.find((m) => m.id === id); if (!cu) return;
      if (nhanh) return get().datMon(mon.map((m) => (m.id === id ? { ...m, kt: { ...m.kt, ...kt } } : m)));
      const r = doiMon(mon, id, { loai: cu.loai, kt: { ...cu.kt, ...kt } });
      sua(cu.gan ? r.ds : kheNoi(r.ds, new Set([id])));
      if (r.tach.length) bao(`Đổi cỡ xong thì không còn vừa, đã tách: ${r.tach.join(' ')}`);
    },
    thayBang(id, loai) {
      const { mon } = get(), cu = mon.find((m) => m.id === id), l = timLoai(loai); if (!cu || !l) return;
      const r = doiMon(mon, id, { loai, kt: ktMacDinh(l), ten: tenMoi(loai, mon.filter((m) => m.id !== id)) });
      sua(r.ds, { lap: null });
      bao(r.tach.length ? `Đã thay. Có ${r.tach.length} chỗ không vừa nên tách ra: ${r.tach.join(' ')}` : `Đã thay bằng ${l.ten}, mọi chỗ nối vẫn vừa.`);
    },
    suaNang: (id, d) => sua(get().mon.map((m) => { if (m.id !== id) return m; const x = { ...m, ...d }; for (const k of ['vl', 'rho', 'nang', 'luc'] as const) if (x[k] === undefined) delete x[k]; return x; })),
    datTenMon: (id, ten) => sua(get().mon.map((m) => (m.id === id ? { ...m, ten: ten.slice(0, 40) } : m))),
    doiTen: (ten) => set((s) => ({ ten, lanSua: s.lanSua + 1 })),
    async luuNgay() {
      const { id, ten, mon, dk, lanSua, sanSang } = get(); if (!sanSang || !id) return;
      try { await luuBai({ id, ten: ten.trim() || 'Robot chưa đặt tên', suaLuc: Date.now(), ban: { phienBan: 4, mon, dk } }); if (get().id === id && get().lanSua === lanSua) set({ luu: 'da-luu' }); } catch { set({ luu: 'loi' }); }
    },
    async moBai(id) { if (get().luu === 'dang-luu') await get().luuNgay(); const b = await docBai(id); if (b) nap(b.id, b.ten, b.ban.mon, b.ban.dk); },
    async taoBai(ten, mon = [], dk = DK_TRONG) { if (get().luu === 'dang-luu') await get().luuNgay(); const b = { id: ma(), ten, suaLuc: Date.now(), ban: { phienBan: 4 as const, mon, dk } }; await luuBai(b); nap(b.id, b.ten, mon, dk); },
    async boBai(id) { await xoaBai(id); if (id !== get().id) return; set({ luu: 'da-luu' }); const con = (await dsBai())[0]; if (con) nap(con.id, con.ten, con.ban.mon, con.ban.dk); else await get().taoBai('Robot mới'); },
  };
});
/** Hai điểm nối của một món đang gắn: điểm bên cha, điểm bên con. */
export function hai(ds: Mon[], m: Mon) { const cha = ds.find((x) => x.id === m.gan!.cha)!; return [timDiem(cha, m.gan!.diemCha)!, timDiem(m, m.gan!.diemCon)!] as const; }
export const coTrong = (ds: Mon[], id: string, d: string) => !daDung(ds, id, d);

dungRobot.subscribe((s, cu) => {
  if (s.lanSua === cu.lanSua) return;
  if (s.luu !== 'dang-luu') dungRobot.setState({ luu: 'dang-luu' });
  clearTimeout(hen); hen = setTimeout(() => void dungRobot.getState().luuNgay(), 400);
});
const xa = () => { if (dungRobot.getState().luu === 'dang-luu') { clearTimeout(hen); void dungRobot.getState().luuNgay(); } };
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && xa());
addEventListener('pagehide', xa);
luuTruoc.add(async () => { if (dungRobot.getState().luu !== 'da-luu') { clearTimeout(hen); await dungRobot.getState().luuNgay(); } return dungRobot.getState().luu !== 'loi'; });

/* Xét xuyên nhau sau khi bàn yên 0,2 giây. Làm từng đoạn 8 ms để kéo món, kéo khớp vẫn mượt. */
let henCham: ReturnType<typeof setTimeout> | undefined;
/** Robot như đang thấy: góc đã lưu, cộng góc đang thử hoặc đang chạy. */
export const monHien = () => { const { goc, vat } = dungThu.getState(); return apDung(dungRobot.getState().mon, goc, vat.cho); };
function henXet() {
  clearTimeout(henCham);
  const xet = timChamDan(monHien()), chay = () => { const het = performance.now() + 8; for (;;) { const r = xet.next(); if (r.done) { if (r.value.length || dungRobot.getState().cham.length) dungRobot.setState({ cham: r.value }); return; } if (performance.now() > het) { henCham = setTimeout(chay, 4); return; } } };
  henCham = setTimeout(chay, 200);
}
// Lắp, tháo, đổi cỡ hoặc mở bài khác thì bỏ góc đang thử, về góc đã lưu. Chỉ dời cả cụm thì giữ nguyên góc.
dungRobot.subscribe((s, cu) => {
  if (s.mon === cu.mon) return;
  const cung = s.id === cu.id && s.mon.length === cu.mon.length && s.mon.every((m, i) => { const c = cu.mon[i]; return m === c || (m.id === c.id && m.kt === c.kt && m.gan === c.gan && m.loai === c.loai && m.loai !== 'hop-gap' && (m.p === c.p || !dungThu.getState().vat.cho[m.id])); });
  if (!cung) { dungThu.getState().ngat?.(); dungThu.setState(THU_TRONG); } else if (dungThu.getState().viec !== 'nghi') dungThu.getState().ngat?.();
  henXet();
});
// Đang chạy thì phần chạy tự xét từng bước, kéo tay xong mới xét ở đây
dungThu.subscribe((s, cu) => { if ((s.goc !== cu.goc || s.vat !== cu.vat || s.viec !== cu.viec) && s.viec === 'nghi' && !s.chamDong.length) henXet(); else if (s.viec !== 'nghi') clearTimeout(henCham); });
