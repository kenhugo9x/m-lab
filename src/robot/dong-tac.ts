import { dichTuThe, type KhopDong } from './dieu-khien';
import { doanBuoc } from './doan';
import type { Buoc, Goc, TuThe } from './kieu';
import type { SucNang, Tai } from './suc-nang';
import type { Cham } from './va-cham';
import type { TrangThaiVat, XetDong } from './xet-dong';

/** Nhìn trước mấy lượt xét (mỗi lượt 3 độ) để kịp giảm tốc trước chỗ vướng. */
const NHIN = 3;
/** Gần chỗ vướng thì chạy còn chừng này tốc độ. */
export const CHAM_LAI = 0.35;
interface Doan { noi(u: number): Goc; giay: number; t: number; n: number; xet: number; chan: number; vat: TrangThaiVat[]; cham: Cham[] }

/** Phần tính sức nặng, bật tắt được. Không có thì robot chạy như bản 0.5.0. */
export interface Tuy { can?: SucNang | null; roi?: boolean; /** Các góc phải qua trước khi vào bước 1, khi đi thẳng tới bước 1 thì vướng */ ve?(goc: Goc, vat: TrangThaiVat): Goc[] }
/** Đưa robot qua một dãy tư thế. Mọi khớp trong một bước khởi hành và tới nơi cùng lúc. Không đụng tới bài đã lưu. */
export class DongTac {
  viec: 'chay' | 'tam-dung' | 'xong' | 'dung' | 'va-cham' | 'qua-tai' | 'loi' = 'chay'; /** Bước đi thẳng không đi được */ loi = ''; tai: Tai | null = null; i = 0; chamLai = false; cham: Cham[] = []; private d: Doan | null = null; private ds: KhopDong[];
  constructor(private xet: XetDong, public goc: Goc, public vat: TrangThaiVat, private buocs: Buoc[], private tuThe: TuThe[], private lap = false, private tuy: Tuy = {}, private vatDau?: TrangThaiVat) { this.ds = xet.khop; if (!buocs.length) this.viec = 'xong'; }
  private veTruoc: Goc[] | null = null;
  get ten() { if (this.veTruoc?.length) return 'Về góc ban đầu trước'; return this.tuThe.find((t) => t.id === this.buocs[this.i]?.tuThe)?.ten ?? ''; }
  tamDung() { if (this.viec === 'chay') this.viec = 'tam-dung'; }
  tiepTuc() { if (this.viec === 'tam-dung') this.viec = 'chay'; }
  /** Dừng khẩn cấp: mọi khớp đứng ngay tại góc hiện tại. */
  dung() { if (this.viec !== 'xong') this.viec = 'dung'; }
  private moDoan(): Doan | null {
    if (this.i === 0) this.veTruoc ??= this.tuy.ve?.(this.goc, this.vat) ?? [];
    const v = this.veTruoc?.[0], b: Buoc = v ? { tuThe: '', giay: 0 } : this.buocs[this.i], t = v ? { id: '', ten: '', goc: v } : this.tuThe.find((x) => x.id === b.tuThe); if (!t) return null;
    const d = doanBuoc(this.xet, this.vat.cho, this.goc, dichTuThe(this.ds, t), b, t); if ('loi' in d) { this.loi = d.loi; return null; }
    return { noi: d.noi, giay: Math.max(0.05, b.giay, d.giay), t: 0, n: d.n, xet: 0, chan: 0, vat: [this.vat], cham: [] };
  }
  /** Đi tiếp `giay` giây. */
  buoc(giay: number) {
    if (this.viec !== 'chay') return;
    const cu = { goc: this.goc, vat: this.vat }, d = (this.d ??= this.moDoan()); if (!d) { this.viec = this.loi ? 'loi' : 'dung'; return; }
    let u = Math.min(1, (d.t + giay * (this.chamLai ? CHAM_LAI : 1)) / d.giay);
    for (const het = Math.min(d.n, Math.floor(u * d.n) + 1 + NHIN); d.xet < het && !d.chan; ) {
      const k = d.xet + 1, r = this.xet.gap(d.noi(k / d.n), d.vat[k - 1]), c = this.xet.cham(r.goc, r.vat);
      if (c.length) { d.chan = k; d.cham = c; } else { d.vat[k] = r.vat; d.xet = k; }
    }
    this.chamLai = d.chan > 0; const cuoi = d.chan ? (d.chan - 1) / d.n : 1; u = Math.min(u, cuoi);
    d.t = u * d.giay;
    const r = this.xet.gap(d.noi(u), d.vat[Math.min(d.xet, Math.floor(u * d.n + 1e-9))]); this.goc = r.goc; this.vat = r.vat;
    if (this.tuy.roi) {
      const v = this.xet.roi(this.goc, this.vat, giay);
      // Hộp vừa đổi chỗ thì phần nhìn trước không còn đúng, nhìn lại từ đây
      if (v !== this.vat) { this.vat = v; const i = Math.min(d.xet, Math.floor(u * d.n + 1e-9)); d.vat.length = i + 1; d.vat[i] = v; d.xet = i; d.chan = 0; }
    }
    // Servo không giữ nổi thì đứng lại ở góc an toàn ngay trước đó, không vẽ cảnh tay sụp xuống
    this.tai = this.tuy.can?.quaTai(this.goc, this.vat) ?? null; if (this.tai) { this.goc = cu.goc; this.vat = cu.vat; this.viec = 'qua-tai'; return; }
    if (d.chan && u >= cuoi) { this.viec = 'va-cham'; this.cham = d.cham; return; }
    if (u < 1) return;
    this.d = null; this.chamLai = false; if (this.veTruoc?.length) { this.veTruoc.shift(); return; }
    if (this.i + 1 < this.buocs.length) this.i++; else if (this.lap) { this.i = 0; this.veTruoc = null; this.veCho(); } else this.viec = 'xong';
  }
  /** Sang vòng mới: hộp đã thả thì đặt lại chỗ cũ như có hộp mới tới, để tay không kẹp vào khoảng trống. Tay đang đứng choán chỗ đó thì để yên. */
  private veCho() {
    const dau = this.vatDau; if (!dau || Object.keys(this.vat.kep).length) return; const hop = new Set(this.xet.mon.filter((m) => m.loai === 'hop-gap').map((m) => m.id)), giu = Object.fromEntries(Object.entries(this.vat.cho).filter(([id]) => !hop.has(id))), cu = Object.fromEntries(Object.entries(dau.cho).filter(([id]) => hop.has(id)));
    const vat: TrangThaiVat = { cho: { ...giu, ...cu }, kep: {} }; if (!this.xet.cham(this.goc, vat).length) this.vat = vat;
  }
}
