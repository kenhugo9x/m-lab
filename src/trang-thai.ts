import type { EdgeChangeset, NodeChangeset } from '@xyflow/react';
import { create } from 'zustand';
import { luuTruoc } from './cap-nhat';
import type { BanThietKe, ChuongTrinh, DayLK, GiaTri, LoaiChan, NutLK, Xoay } from './kieu';
import { camVao, xoayTheo } from './linh-kien/cam-bang';
import { doiChoTrong, khungNut } from './linh-kien/cho-trong';
import { kichThuoc, thongSoMacDinh, timLinhKien } from './linh-kien/danh-muc';
import { docBai, dsBai, luuBai, xoaBai } from './luu-tru/csdl';
import { BAN_TRONG, nangCap } from './luu-tru/tep';

const KHOA_MO = 'm-lab.bai-dang-mo';
const ma = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
export const MAU_DAY = [['#c8372d', 'Đỏ'], ['#1f2a28', 'Đen'], ['#2f7d4f', 'Xanh lá'], ['#2563b8', 'Xanh dương'], ['#d98a00', 'Cam'], ['#7a45b0', 'Tím']] as const;

export const thanhBan = (nut: NutLK[], day: DayLK[]): BanThietKe => ({
  phienBan: 3,
  linhKien: nut.map((n) => ({ id: n.id, ...n.data, x: n.position.x, y: n.position.y })),
  day: day.map((d) => ({ id: d.id, tu: [d.source, d.sourceHandle!], den: [d.target, d.targetHandle!], mau: d.data!.mau })),
});
/** Breadboard nằm dưới cùng, để dây và linh kiện cắm trên đó luôn nhìn thấy. */
const tang = (loai: string) => (loai === 'breadboard' ? -1 : 0);
const tuBan = (b: BanThietKe): { nut: NutLK[]; day: DayLK[] } => ({
  nut: b.linhKien.map(({ id, x, y, ...data }) => ({ id, type: 'lk', position: { x, y }, zIndex: tang(data.loai), data })),
  day: b.day.map((d) => ({ id: d.id, type: 'day', source: d.tu[0], sourceHandle: d.tu[1], target: d.den[0], targetHandle: d.den[1], data: { mau: d.mau } })),
});

export type DauDay = { lk: string; chan: string };
type TrangThaiLuu = 'da-luu' | 'dang-luu' | 'loi';

interface Kho {
  sanSang: boolean;
  id: string;
  ten: string;
  nut: NutLK[];
  day: DayLK[];
  /** Tăng lên mỗi khi nội dung bài thay đổi, dùng để tự lưu. */
  lanSua: number;
  luu: TrangThaiLuu;
  truoc: BanThietKe[];
  sau: BanThietKe[];
  /** Chân đã chọn, chờ chân thứ hai. Có thayDay nghĩa là đang đổi một đầu của dây đó. */
  dangNoi: (DauDay & { thayDay?: string }) | null;
  thongBao: string;
  /** Đang chạy mô phỏng: chỉ cho đổi thông số, không cho sửa mạch. */
  khoa: boolean;
  bao(chu: string): void;
  khoiDong(): Promise<void>;
  ghiNho(): void;
  hoanTac(): void;
  lamLai(): void;
  doiNut(c: NodeChangeset<NutLK>): void;
  /** Vừa thả linh kiện xuống: nằm trên breadboard thì cắm vào lỗ. */
  thaNut(ids: string[]): void;
  doiDay(c: EdgeChangeset<DayLK>): void;
  /** `tranh`: tự tìm chỗ trống gần nhất, dùng khi bấm để đặt. Kéo thả thì đặt đúng chỗ thả. */
  them(loai: string, x: number, y: number, tranh?: boolean): void;
  noi(a: DauDay, b: DauDay, thayDay?: string): void;
  /** Giữ một đầu dây, chờ bấm chân mới cho đầu kia. */
  doiDau(day: string, dau: 'source' | 'target'): void;
  bamChan(d: DauDay): void;
  huyNoi(): void;
  suaNut(id: string, d: { ten?: string; thongSo?: Record<string, GiaTri>; chuongTrinh?: ChuongTrinh }): void;
  /** Đổi thông số liên tục (kéo thanh trượt) mà không ghi từng bước vào Hoàn tác. */
  chinhNhanh(id: string, thongSo: Record<string, GiaTri>): void;
  luuKhoi(id: string, chuongTrinh: ChuongTrinh): void;
  doiMau(id: string, mau: string): void;
  xoayChon(): void;
  nhanDoi(): void;
  xoaChon(): void;
  chonMot(id: string): void;
  doiTen(ten: string): void;
  luuNgay(): Promise<void>;
  moBai(id: string): Promise<void>;
  taoBai(ten: string, ban?: BanThietKe): Promise<void>;
  boBai(id: string): Promise<void>;
}

let henTat: ReturnType<typeof setTimeout> | undefined;

export const dungKho = create<Kho>((set, get) => {
  /** Lưu bản hiện tại vào lịch sử rồi áp dụng thay đổi. */
  const sua = (f: (s: Kho) => Partial<Kho>) => {
    get().ghiNho();
    set((s) => ({ ...f(s), lanSua: s.lanSua + 1 }));
  };
  /** Trả về true và nhắc người dùng nếu đang chạy mô phỏng. */
  const biKhoa = () => { if (get().khoa) get().bao('Bấm Dừng trước khi sửa mạch.'); return get().khoa; };
  const nap = (id: string, ten: string, ban: BanThietKe) => {
    localStorage.setItem(KHOA_MO, id);
    set((s) => ({ id, ten, ...tuBan(nangCap(ban)), truoc: [], sau: [], dangNoi: null, luu: 'da-luu', sanSang: true, lanSua: s.lanSua }));
  };
  const loaiChan = (d: DauDay): LoaiChan | undefined => {
    const n = get().nut.find((x) => x.id === d.lk);
    return n && timLinhKien(n.data.loai)?.chan.find((p) => p.id === d.chan)?.loai;
  };
  const tenMoi = (loai: string, nut: NutLK[]) => {
    const kh = timLinhKien(loai)!.kyHieu;
    let i = 1;
    while (nut.some((n) => n.data.ten === kh + i)) i++;
    return kh + i;
  };

  return {
    sanSang: false, id: '', ten: '', nut: [], day: [], lanSua: 0, luu: 'da-luu', truoc: [], sau: [], dangNoi: null, thongBao: '', khoa: false,
    bao(chu) {
      clearTimeout(henTat);
      set({ thongBao: chu });
      if (chu) henTat = setTimeout(() => set({ thongBao: '' }), 5000);
    },
    async khoiDong() {
      try {
        const cu = localStorage.getItem(KHOA_MO);
        const b = (cu && (await docBai(cu))) || (await dsBai())[0];
        if (b) nap(b.id, b.ten, b.ban);
        else await get().taoBai('Bài đầu tiên');
      } catch {
        nap(ma(), 'Bài chưa lưu được', BAN_TRONG);
        set({ luu: 'loi' });
      }
    },
    ghiNho() {
      const { nut, day, truoc } = get();
      set({ truoc: [...truoc.slice(-49), thanhBan(nut, day)], sau: [] });
    },
    hoanTac() {
      const { truoc, sau, nut, day, lanSua } = get();
      if (!truoc.length || biKhoa()) return;
      set({ ...tuBan(truoc[truoc.length - 1]), truoc: truoc.slice(0, -1), sau: [...sau, thanhBan(nut, day)], lanSua: lanSua + 1, dangNoi: null });
    },
    lamLai() {
      const { truoc, sau, nut, day, lanSua } = get();
      if (!sau.length || biKhoa()) return;
      set({ ...tuBan(sau[sau.length - 1]), sau: sau.slice(0, -1), truoc: [...truoc, thanhBan(nut, day)], lanSua: lanSua + 1, dangNoi: null });
    },
    doiNut(c) {
      const viTri = c.getByType('position').length > 0;
      set((s) => {
        let nut = c.applyTo(s.nut);
        // Dời breadboard thì các món đang cắm đi theo
        if (viTri) for (const b of nut) if (b.data.loai === 'breadboard') {
          const cu = s.nut.find((x) => x.id === b.id), dx = b.position.x - (cu?.position.x ?? b.position.x), dy = b.position.y - (cu?.position.y ?? b.position.y);
          if (dx || dy) nut = nut.map((n) => (n.data.cam?.bang === b.id && n.position === s.nut.find((x) => x.id === n.id)?.position ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } } : n));
        }
        return { nut, lanSua: s.lanSua + (viTri ? 1 : 0) };
      });
    },
    thaNut(ids) {
      const { nut, nhan } = camVao(get().nut, new Set(ids));
      set((s) => ({ nut, lanSua: s.lanSua + 1 }));
      if (nhan) get().bao(nhan);
    },
    doiDay: (c) => set((s) => ({ day: c.applyTo(s.day) })),
    them(loai, x, y, tranh = false) {
      const l = timLinhKien(loai);
      if (!l || biKhoa()) return;
      sua((s) => {
        // Tránh đặt chồng khít lên linh kiện khác
        let [px, py] = [Math.round((x - l.rong / 2) / 10) * 10, Math.round((y - l.cao / 2) / 10) * 10];
        if (tranh) { const d = doiChoTrong(s.nut.map(khungNut), [{ x: px, y: py, rong: l.rong, cao: l.cao }]); px += d.x; py += d.y; }
        while (s.nut.some((n) => Math.abs(n.position.x - px) < 10 && Math.abs(n.position.y - py) < 10)) { px += 30; py += 30; }
        const moi: NutLK = { id: ma(), type: 'lk', position: { x: px, y: py }, zIndex: tang(loai), selected: true, data: { loai, ten: tenMoi(loai, s.nut), xoay: 0, thongSo: thongSoMacDinh(l) } };
        return { nut: camVao([...s.nut.map((n) => ({ ...n, selected: false })), moi], new Set([moi.id])).nut, day: s.day.map((d) => ({ ...d, selected: false })) };
      });
    },
    noi(a, b, thayDay) {
      if (biKhoa()) return;
      const { day, bao } = get();
      set({ dangNoi: null });
      if (a.lk === b.lk && a.chan === b.chan) return;
      const khop = (d: DayLK, p: DauDay, q: DauDay) => d.source === p.lk && d.sourceHandle === p.chan && d.target === q.lk && d.targetHandle === q.chan;
      if (day.some((d) => d.id !== thayDay && (khop(d, a, b) || khop(d, b, a)))) return bao('Hai chân này đã có dây nối rồi.');
      const loai = [loaiChan(a), loaiChan(b)];
      if (loai.includes(undefined)) return;
      if (thayDay) return sua((s) => ({ day: s.day.map((d) => (d.id === thayDay ? { ...d, source: a.lk, sourceHandle: a.chan, target: b.lk, targetHandle: b.chan } : d)) }));
      const mau = loai.includes('am') ? MAU_DAY[1][0] : loai.includes('duong') ? MAU_DAY[0][0] : MAU_DAY[2 + (day.length % 4)][0];
      sua((s) => ({ day: [...s.day, { id: ma(), type: 'day', source: a.lk, sourceHandle: a.chan, target: b.lk, targetHandle: b.chan, data: { mau } }] }));
    },
    bamChan(d) {
      const cu = get().dangNoi;
      if (!cu) set({ dangNoi: d });
      else if (cu.lk === d.lk && cu.chan === d.chan) set({ dangNoi: null });
      else get().noi(cu, d, cu.thayDay);
    },
    doiDau(id, dau) {
      const d = get().day.find((x) => x.id === id);
      if (!d || biKhoa()) return;
      set({ dangNoi: dau === 'source' ? { lk: d.target, chan: d.targetHandle!, thayDay: id } : { lk: d.source, chan: d.sourceHandle!, thayDay: id } });
    },
    huyNoi: () => set({ dangNoi: null }),
    suaNut: (id, d) => sua((s) => ({ nut: s.nut.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...(d.ten !== undefined && { ten: d.ten }), ...(d.chuongTrinh && { chuongTrinh: d.chuongTrinh }), thongSo: { ...n.data.thongSo, ...d.thongSo } } } : n)) })),
    chinhNhanh: (id, thongSo) => set((s) => ({ nut: s.nut.map((n) => (n.id === id ? { ...n, data: { ...n.data, thongSo: { ...n.data.thongSo, ...thongSo } } } : n)), lanSua: s.lanSua + 1 })),
    luuKhoi: (id, chuongTrinh) => set((s) => ({ nut: s.nut.map((n) => (n.id === id ? { ...n, data: { ...n.data, chuongTrinh } } : n)), lanSua: s.lanSua + 1 })),
    doiMau: (id, mau) => sua((s) => ({ day: s.day.map((d) => (d.id === id ? { ...d, data: { mau } } : d)) })),
    xoayChon() {
      if (!get().nut.some((n) => n.selected) || biKhoa()) return;
      sua((s) => {
        const xoay1 = (n: NutLK): NutLK => {
          const l = timLinhKien(n.data.loai)!;
          const xoay = ((n.data.xoay + 90) % 360) as Xoay;
          const [cu, moi] = [kichThuoc(l, n.data.xoay), kichThuoc(l, xoay)];
          return { ...n, position: { x: n.position.x + (cu.rong - moi.rong) / 2, y: n.position.y + (cu.cao - moi.cao) / 2 }, data: { ...n.data, xoay } };
        };
        const theo = (n: NutLK) => { const b = n.data.cam && s.nut.find((x) => x.id === n.data.cam!.bang && x.selected); return b ? xoayTheo(n, b, xoay1(b)) : null; };
        const nut = s.nut.map((n) => theo(n) ?? (n.selected ? xoay1(n) : n));
        return { nut: camVao(nut, new Set(s.nut.filter((n) => n.selected && !theo(n)).map((n) => n.id))).nut };
      });
    },
    nhanDoi() {
      if (!get().nut.some((n) => n.selected) || biKhoa()) return;
      sua((s) => {
        const ds = s.nut.map((n) => ({ ...n, selected: false }));
        const moi = new Set<string>(), d = doiChoTrong(s.nut.map(khungNut), s.nut.filter((x) => x.selected).map((n) => { const k = khungNut(n); return { ...k, x: k.x + 40, y: k.y + 40 }; }));
        for (const n of s.nut.filter((x) => x.selected)) {
          const { cam: _, ...data } = n.data, id = ma(); moi.add(id);
          ds.push({ id, type: 'lk', zIndex: n.zIndex, selected: true, position: { x: n.position.x + 40 + d.x, y: n.position.y + 40 + d.y }, data: { ...data, thongSo: { ...n.data.thongSo }, ten: tenMoi(n.data.loai, ds) } });
        }
        return { nut: camVao(ds, moi).nut };
      });
    },
    xoaChon() {
      const { nut, day } = get();
      const bo = new Set(nut.filter((n) => n.selected).map((n) => n.id));
      if ((!bo.size && !day.some((d) => d.selected)) || biKhoa()) return;
      const roi = ({ cam: _, ...data }: NutLK['data']) => data;
      sua((s) => ({ nut: s.nut.filter((n) => !bo.has(n.id)).map((n) => (n.data.cam && bo.has(n.data.cam.bang) ? { ...n, data: roi(n.data) } : n)), day: s.day.filter((d) => !d.selected && !bo.has(d.source) && !bo.has(d.target)), dangNoi: null }));
    },
    chonMot: (id) => set((s) => ({ nut: s.nut.map((n) => ({ ...n, selected: n.id === id })), day: s.day.map((d) => ({ ...d, selected: d.id === id })) })),
    doiTen: (ten) => set((s) => ({ ten, lanSua: s.lanSua + 1 })),
    async luuNgay() {
      const { id, ten, nut, day, lanSua, sanSang } = get();
      if (!sanSang || !id) return;
      try {
        await luuBai({ id, ten: ten.trim() || 'Bài chưa đặt tên', suaLuc: Date.now(), ban: thanhBan(nut, day) });
        if (get().id === id && get().lanSua === lanSua) set({ luu: 'da-luu' });
      } catch {
        set({ luu: 'loi' });
      }
    },
    async moBai(id) {
      if (get().luu === 'dang-luu') await get().luuNgay();
      const b = await docBai(id);
      if (b) nap(b.id, b.ten, b.ban);
    },
    async taoBai(ten, ban = BAN_TRONG) {
      if (get().luu === 'dang-luu') await get().luuNgay();
      const b = { id: ma(), ten, suaLuc: Date.now(), ban };
      await luuBai(b);
      nap(b.id, b.ten, b.ban);
    },
    async boBai(id) {
      await xoaBai(id);
      if (id !== get().id) return;
      set({ luu: 'da-luu' });
      const con = (await dsBai())[0];
      if (con) nap(con.id, con.ten, con.ban);
      else await get().taoBai('Bài mới');
    },
  };
});

/** Tự lưu sau mỗi thay đổi, và lưu ngay khi rời ứng dụng. */
export function batTuLuu() {
  let hen: ReturnType<typeof setTimeout> | undefined;
  dungKho.subscribe((s, cu) => {
    if (s.lanSua === cu.lanSua) return;
    if (s.luu !== 'dang-luu') dungKho.setState({ luu: 'dang-luu' });
    clearTimeout(hen);
    hen = setTimeout(() => void dungKho.getState().luuNgay(), 400);
  });
  const xa = () => { if (dungKho.getState().luu === 'dang-luu') { clearTimeout(hen); void dungKho.getState().luuNgay(); } };
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && xa());
  addEventListener('pagehide', xa);
  luuTruoc.add(async () => { if (dungKho.getState().luu !== 'da-luu') { clearTimeout(hen); await dungKho.getState().luuNgay(); } return dungKho.getState().luu !== 'loi'; });
}
