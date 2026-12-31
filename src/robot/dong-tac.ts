import { dichTuThe, giayNhoNhat, type KhopDong } from './dieu-khien';
import type { Buoc, Goc, TuThe } from './kieu';
import type { SucNang, Tai } from './suc-nang';
import type { Cham } from './va-cham';
import { soBuocXet, type TrangThaiVat, type XetDong } from './xet-dong';

/** Nhìn trước mấy lượt xét (mỗi lượt 3 độ) để kịp giảm tốc trước chỗ vướng. */
const NHIN = 3;
/** Gần chỗ vướng thì chạy còn chừng này tốc độ. */
export const CHAM_LAI = 0.35;
interface Doan { tu: Goc; den: Goc; giay: number; t: number; n: number; xet: number; chan: number; vat: TrangThaiVat[]; cham: Cham[] }

/** Phần tính sức nặng, bật tắt được. Không có thì robot chạy như bản 0.5.0. */
export interface Tuy { can?: SucNang | null; roi?: boolean }
/** Đưa robot qua một dãy tư thế. Mọi khớp trong một bước khởi hành và tới nơi cùng lúc. Không đụng tới bài đã lưu. */
export class DongTac {
  viec: 'chay' | 'tam-dung' | 'xong' | 'dung' | 'va-cham' | 'qua-tai' = 'chay'; tai: Tai | null = null; i = 0; chamLai = false; cham: Cham[] = []; private d: Doan | null = null; private ds: KhopDong[];
  constructor(private xet: XetDong, public goc: Goc, public vat: TrangThaiVat, private buocs: Buoc[], private tuThe: TuThe[], private lap = false, private tuy: Tuy = {}) { this.ds = xet.khop; if (!buocs.length) this.viec = 'xong'; }
  get ten() { return this.tuThe.find((t) => t.id === this.buocs[this.i]?.tuThe)?.ten ?? ''; }
  tamDung() { if (this.viec === 'chay') this.viec = 'tam-dung'; }
  tiepTuc() { if (this.viec === 'tam-dung') this.viec = 'chay'; }
  /** Dừng khẩn cấp: mọi khớp đứng ngay tại góc hiện tại. */
  dung() { if (this.viec !== 'xong') this.viec = 'dung'; }
  private noi = (d: Doan, u: number): Goc => { const g: Goc = { ...d.tu }; for (const id in d.den) g[id] = d.tu[id] + (d.den[id] - d.tu[id]) * u; return g; };
  private moDoan(): Doan | null {
    const b = this.buocs[this.i], t = this.tuThe.find((x) => x.id === b.tuThe); if (!t) return null;
    const den = dichTuThe(this.ds, t), tu: Goc = { ...this.goc }; for (const k of this.ds) tu[k.id] ??= k.gt;
    return { tu, den, giay: Math.max(0.05, b.giay, giayNhoNhat(this.ds, tu, den).giay), t: 0, n: soBuocXet(this.ds, tu, den), xet: 0, chan: 0, vat: [this.vat], cham: [] };
  }
  /** Đi tiếp `giay` giây. */
  buoc(giay: number) {
    if (this.viec !== 'chay') return;
    const cu = { goc: this.goc, vat: this.vat }, d = (this.d ??= this.moDoan()); if (!d) { this.viec = 'dung'; return; }
    let u = Math.min(1, (d.t + giay * (this.chamLai ? CHAM_LAI : 1)) / d.giay);
    for (const het = Math.min(d.n, Math.floor(u * d.n) + 1 + NHIN); d.xet < het && !d.chan; ) {
      const k = d.xet + 1, r = this.xet.gap(this.noi(d, k / d.n), d.vat[k - 1]), c = this.xet.cham(r.goc, r.vat);
      if (c.length) { d.chan = k; d.cham = c; } else { d.vat[k] = r.vat; d.xet = k; }
    }
    this.chamLai = d.chan > 0; const cuoi = d.chan ? (d.chan - 1) / d.n : 1; u = Math.min(u, cuoi);
    d.t = u * d.giay;
    const r = this.xet.gap(this.noi(d, u), d.vat[Math.min(d.xet, Math.floor(u * d.n + 1e-9))]); this.goc = r.goc; this.vat = r.vat;
    if (this.tuy.roi) {
      const v = this.xet.roi(this.goc, this.vat, giay);
      // Hộp vừa đổi chỗ thì phần nhìn trước không còn đúng, nhìn lại từ đây
      if (v !== this.vat) { this.vat = v; const i = Math.min(d.xet, Math.floor(u * d.n + 1e-9)); d.vat.length = i + 1; d.vat[i] = v; d.xet = i; d.chan = 0; }
    }
    // Servo không giữ nổi thì đứng lại ở góc an toàn ngay trước đó, không vẽ cảnh tay sụp xuống
    this.tai = this.tuy.can?.quaTai(this.goc, this.vat) ?? null; if (this.tai) { this.goc = cu.goc; this.vat = cu.vat; this.viec = 'qua-tai'; return; }
    if (d.chan && u >= cuoi) { this.viec = 'va-cham'; this.cham = d.cham; return; }
    if (u < 1) return;
    this.d = null; this.chamLai = false;
    if (this.i + 1 < this.buocs.length) this.i++; else if (this.lap) this.i = 0; else this.viec = 'xong';
  }
}
