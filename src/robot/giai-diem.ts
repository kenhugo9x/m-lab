import { Vector3 } from 'three';
import { dsKhop, type KhopDong } from './dieu-khien';
import { DongHoc, type Huong, type Nghiem } from './dong-hoc';
import type { DieuKhien, Goc, HuongTay, V3 } from './kieu';
import { taDo, taTai, type SucNang, type Tai, type Vung } from './suc-nang';
import type { Cham } from './va-cham';
import { BAN, type TrangThaiVat, type XetDong } from './xet-dong';

/* Tìm tư thế đưa tâm kẹp tới một điểm, rồi xét giới hạn khớp, va chạm, sức servo và nguy cơ đổ. Chỉ tính, không đụng tới bài hay màn hình. */
export type LoaiLoi = 'chua-ho-tro' | 'xa' | 'gioi-han' | 'huong' | 'cham' | 'qua-tai' | 'do' | 'duong' | 'hop';
export interface LoiDiem { loai: LoaiLoi; chu: string; goiY?: string; /** Món cần tô đỏ */ cham?: Cham[]; /** Xoay hộp này về hướng này thì hai ngón ôm khít được */ xoay?: { id: string; goc: number } }
/** Robot lúc bắt đầu tính. `xet` phải dựng từ đúng `goc` và `vat` này để không báo nhầm chỗ vốn đã chạm nhau. */
export interface BoiCanh { xet: XetDong; suc: SucNang; dk: DieuKhien; goc: Goc; vat: TrangThaiVat }
/** Một tư thế tới được điểm, kèm kết quả xét. */
export interface Cach { q: number[]; goc: Goc; vat: TrangThaiVat; tai: Tai[]; vung: Vung | null; loi: LoiDiem | null; /** Tổng số độ các khớp phải quay */ quay: number }
export interface KetQuaDiem { /** Tư thế được chọn. Có lỗi thì vẫn là tư thế gần đạt nhất để vẽ cho thấy lỗi ở đâu */ cach: Cach | null; loi: LoiDiem | null; /** Tâm kẹp tới được chỗ nào */ tam: V3 | null; /** Chỗ gần nhất với tới được, khi điểm nằm ngoài tầm */ gan?: V3; /** Có bao nhiêu tư thế tới được điểm, bao nhiêu tư thế an toàn */ so: number; an: number }
export const TEN_HUONG: Record<HuongTay, string> = { 'tu-chon': 'Tự chọn', xuong: 'Chúc xuống', ngang: 'Nằm ngang' };
const tron = (x: number) => String(Math.round(x));
const tenMon = (c: BoiCanh, id: string) => (id === BAN ? 'mặt bàn' : c.xet.mon.find((m) => m.id === id)?.ten ?? 'một món');
export const keCham = (c: BoiCanh, ds: Cham[]) => ds.slice(0, 2).map((x) => `${tenMon(c, x.a)} chạm ${tenMon(c, x.b)}`).join(', ');
/** Điều kiện an toàn khi robot đứng ở một tư thế, theo đúng các công tắc của bài. */
export function xetCho(c: BoiCanh, goc: Goc, vat: TrangThaiVat): Pick<Cach, 'tai' | 'vung' | 'loi'> {
  const cham = c.xet.cham(goc, vat), tai = c.suc.tai(goc, vat), vung = c.suc.do(goc, vat); let loi: LoiDiem | null = null;
  const nang = tai.filter((t) => t.pct !== null && t.pct > 100).sort((a, b) => b.pct! - a.pct!)[0];
  if (cham.length) loi = { loai: 'cham', chu: `${keCham(c, cham)}.`, goiY: 'Thử điểm cao hơn, hoặc đổi hướng tay gắp.', cham };
  else if (nang && !c.dk.tatCanh) loi = { loai: 'qua-tai', chu: `Servo không đủ sức giữ. ${taTai(nang, c.suc.v)}.`, goiY: 'Chọn điểm gần thân robot hơn, giảm vật nặng hoặc thay servo khỏe hơn.' };
  else if (vung?.viec === 'do' && !c.dk.batChat && !c.dk.tatCanh) loi = { loai: 'do', chu: taDo(vung), goiY: 'Chọn điểm gần thân robot hơn, hoặc bắt chặt đế vào bàn rồi bật “Đế bắt chặt vào bàn” ở mục Sức nặng.' };
  return { tai, vung, loi };
}
/** Lỗi nào thì gần đạt hơn: số nhỏ được chọn để báo trước. */
const NANG: Partial<Record<LoaiLoi, number>> = { duong: 1, do: 2, 'qua-tai': 3, cham: 4 };
const nangNhat = (c: Cach) => Math.max(0, ...c.tai.map((t) => t.pct ?? 0));
/** Khớp nào còn cách giới hạn ít nhất, tính theo phần của cả tầm quay. */
const conHan = (c: Cach, ds: KhopDong[]) => Math.min(...c.q.map((v, i) => Math.min(v - ds[i].min, ds[i].max - v) / Math.max(1, ds[i].max - ds[i].min)));
/** An toàn đứng trước, rồi tới ít phải quay khớp (nhóm theo 15 độ), servo nhẹ hơn, và còn xa giới hạn khớp. */
export const xepCach = (ds: Cach[], khop: KhopDong[]) => ds.map((c) => ({ c, k: [c.loi ? NANG[c.loi.loai] ?? 9 : 0, Math.round(c.quay / 15), Math.round(nangNhat(c) / 5), -conHan(c, khop)] })).sort((a, b) => { for (let i = 0; i < 4; i++) if (a.k[i] !== b.k[i]) return a.k[i] - b.k[i]; return 0; }).map((x) => x.c);

/** Mọi tư thế tới được điểm, xếp từ tốt nhất. Không có thì nói vì sao. */
export function* timCach(c: BoiCanh, dh: DongHoc, p: V3, huong: HuongTay, uuTien?: Huong): Generator<void, KetQuaDiem & { ds: Cach[] }> {
  const den = new Vector3(...p), tu = dh.q(c.goc), truoc = uuTien && (yield* dh.moiCach(den, tu, uuTien)), { ds: qs, gan } = truoc?.ds.length ? truoc : yield* dh.moiCach(den, tu, huong);
  if (!qs.length) return { ds: [], cach: null, so: 0, an: 0, tam: gan.p.toArray(), ...(yield* viSao(c, dh, den, tu, huong, gan)) };
  const ds: Cach[] = [];
  for (const q of qs) { const r = c.xet.gap({ ...c.goc, ...dh.goc(q) }, c.vat); ds.push({ q, goc: r.goc, vat: r.vat, quay: q.reduce((s, v, i) => s + Math.abs(v - tu[i]), 0), ...xetCho(c, r.goc, r.vat) }); yield; }
  const xep = xepCach(ds, dh.khop), cach = xep[0]; return { ds: xep, cach, loi: cach.loi, tam: dh.xuoi(cach.q).p.toArray(), so: ds.length, an: ds.filter((x) => !x.loi).length };
}
/** Không có tư thế nào: do hướng tay, do giới hạn khớp, hay do quá xa. */
function* viSao(c: BoiCanh, dh: DongHoc, den: Vector3, tu: number[], huong: HuongTay, gan: Nghiem): Generator<void, { loi: LoiDiem; gan?: V3 }> {
  if (huong !== 'tu-chon') {
    const r = yield* dh.moiCach(den, tu, 'tu-chon'); if (r.ds.length) return { loi: { loai: 'huong', chu: `Tới được điểm này, nhưng tay gắp không ${huong === 'xuong' ? 'chúc xuống' : 'nằm ngang'} được.`, goiY: 'Chọn hướng “Tự chọn”, hoặc dời điểm.' } }; gan = r.gan;
  }
  const ho = yield* dh.moiCach(den, tu, 'tu-chon', true), ten = dsKhop(c.xet.mon, c.dk.tenKhop), thua = (q: number[]) => q.map((v, i) => Math.max(0, dh.khop[i].min - v, v - dh.khop[i].max)), tong = (q: number[]) => thua(q).reduce((a, b) => a + b, 0);
  if (ho.ds.length) {
    const q = ho.ds.sort((a, b) => tong(a) - tong(b))[0], t = thua(q), i = t.indexOf(Math.max(...t)), k = dh.khop[i], v = q[i] < k.min ? Math.floor(q[i]) : Math.ceil(q[i]);
    return { gan: gan.p.toArray(), loi: { loai: 'gioi-han', chu: `${ten.find((x) => x.id === k.id)?.ten ?? k.ten} cần quay tới ${v} độ, nhưng khớp này chỉ quay được từ ${tron(k.min)} đến ${tron(k.max)} độ.`, goiY: 'Dời điểm về chỗ gần nhất tới được, hoặc xoay đế robot.' } };
  }
  // Đo từ khớp đầu tiên: điểm nằm phía ngoài chỗ với tới thì mới gọi là xa
  const goc = dh.xuoi(gan.q).tr[0].p, xa = den.distanceTo(goc) - gan.p.distanceTo(goc) > gan.lech * 0.6, n = Math.max(1, Math.round(gan.lech));
  return { gan: gan.p.toArray(), loi: { loai: 'xa', chu: xa ? `Điểm này xa hơn tầm với ${n} mm.` : `Cánh tay ${dh.khop.length} khớp này không đưa tâm kẹp tới đúng điểm được. Chỗ gần nhất còn cách ${n} mm.`, goiY: xa ? 'Dời điểm về chỗ gần nhất tới được, hoặc lắp thanh nối dài hơn.' : 'Dời điểm về chỗ gần nhất tới được, hoặc lắp thêm khớp.' } };
}

