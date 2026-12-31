import type { MayChay } from '../tinh-toan/chay';
import { giaTriServo, trongHan, tuServo, type KhopDong } from './dieu-khien';
import { CHAM_LAI, type Tuy } from './dong-tac';
import { khopCanGhep, xetDangChay, type Soat } from './ghep';
import type { DieuKhien, Goc, Mon } from './kieu';
import type { Tai } from './suc-nang';
import type { Cham } from './va-cham';
import { XeChay } from './xe';
import { soBuocXet, XetDong, type TrangThaiVat } from './xet-dong';

const viet = (x: number) => String(Math.round(x)).replace('.', ',');
export const quayTheo = (ds: KhopDong[], goc: Goc, rpm: Record<string, number>, giay: number): Goc => { const kq = { ...goc }; for (const k of ds) if (rpm[k.id]) kq[k.id] = trongHan(k, (goc[k.id] ?? k.gt) + rpm[k.id] * 6 * giay); return kq; };

/** Đưa góc servo và điện áp động cơ của mạch đang chạy sang robot 3D. Robot chỉ làm theo mạch, không tự nghĩ ra chuyển động nào. */
export class LaiTheoMach {
  viec: 'chay' | 'loi' | 'va-cham' | 'qua-tai' | 'xe-dung' = 'chay'; tai: Tai | null = null; readonly xe: XeChay;
  /** Điện áp đo được ở từng servo lúc chạy */
  ap: Record<string, number> = {};
  cham: Cham[] = []; soat: Soat[] = []; rpm: Record<string, number> = {}; heSo = 1; daSoat = false;
  /** Khớp vừa bị giữ lại ở giới hạn */
  han = '';
  private xet: XetDong; private sv: KhopDong[]; private dc: KhopDong[]; private luc = -1; private lenh: Goc = {};
  constructor(private mon: Mon[], private dk: DieuKhien, public goc: Goc, public vat: TrangThaiVat, private tuy: Tuy = {}, xe?: XeChay['di']) {
    this.xet = new XetDong(mon, goc, vat); this.xe = new XeChay(this.xet, goc, vat, xe); const ds = khopCanGhep(mon, dk.tenKhop).filter((k) => dk.ghep!.noi[k.id]); this.sv = ds.filter((k) => k.kieu !== 'quay'); this.dc = ds.filter((k) => k.kieu === 'quay');
  }
  private lk = (k: KhopDong) => this.dk.ghep!.noi[k.id].lk;
  /** Servo trong mạch bắt đầu từ đúng góc robot đang đứng, không nhảy về 0. */
  gocDau(): Record<string, number> { return Object.fromEntries(this.sv.map((k) => [this.lk(k), Math.min(180, Math.max(0, giaTriServo(k, this.goc[k.id] ?? k.gt)))])); }
  nhip(m: MayChay, giay: number) {
    if (this.viec !== 'chay') return;
    // Mạch đã có điện thì đối chiếu lại mỗi 0,25 giây: thiếu nguồn, sai chân, lỗi chương trình là robot đứng yên
    const luc = Math.floor(m.thoiGian / 250); if (luc !== this.luc) { this.luc = luc; this.soat = xetDangChay(this.mon, this.dk, m); this.daSoat = m.thoiGian > 300; if (this.soat.some((s) => s.muc === 'loi')) { this.viec = 'loi'; this.rpm = {}; return; } }
    const den: Goc = {}, tu = this.goc, vatCu = this.vat;
    for (const k of this.sv) {
      const s = m.servo[this.lk(k)]; if (!s) continue; const v = tuServo(k, s.goc); this.lenh[k.id] ??= v;
      if (s.viec === 'quay' || Math.abs(v - this.lenh[k.id]) > 0.01) { den[k.id] = trongHan(k, v); if (Math.abs(den[k.id] - v) > 0.5) this.han = `${k.ten} dừng ở giới hạn ${viet(den[k.id])} ${k.kieu === 'gap' ? 'mm' : 'độ'}, chương trình muốn tới ${viet(v)}.`; } this.lenh[k.id] = v;
    }
    this.heSo = 1;
    if (Object.keys(den).length) {
      const n = soBuocXet(this.xet.khop, tu, den), o = (u: number): Goc => { const g = { ...this.goc }; for (const id in den) { const a = tu[id] ?? this.xet.khop.find((k) => k.id === id)!.gt; g[id] = a + (den[id] - a) * u; } return g; };
      for (let i = 1; i <= n; i++) { const r = this.xet.gap(o(i / n), this.vat), c = this.xet.cham(r.goc, r.vat); if (c.length) { this.cham = c; this.viec = 'va-cham'; this.rpm = {}; return; } this.goc = r.goc; this.vat = r.vat; }
      // Nhìn trước hai lượt theo hướng đang đi. Sắp vướng thì cả mô phỏng chạy chậm lại
      const t = this.xet.gap(o(1 + 2 / n), this.vat); if (this.xet.cham(t.goc, t.vat).length) this.heSo = CHAM_LAI;
    }
    if (this.tuy.roi) this.vat = this.xet.roi(this.goc, this.vat, giay);
    if (this.tuy.can) {
      for (const k of this.sv) { const l = this.lk(k), v = m.kq.ap[`${l}/vcc`] - m.kq.ap[`${l}/gnd`]; if (Number.isFinite(v)) this.ap[k.id] = v; }
      if (this.daSoat && (this.tai = this.tuy.can.quaTai(this.goc, this.vat, this.ap))) { this.goc = tu; this.vat = vatCu; this.viec = 'qua-tai'; this.rpm = {}; return; }
    }
    const rpm = Object.fromEntries(this.dc.map((k) => { const l = m.ban.linhKien.find((x) => x.id === this.lk(k))!, v = m.kq.lk[l.id].u / Number(l.thongSo.dienAp); return [k.id, Math.abs(v) < 0.05 ? 0 : v * Number(k.dongCo!.kt.rpm)]; }));
    if (JSON.stringify(rpm) !== JSON.stringify(this.rpm)) this.rpm = rpm;
    this.goc = quayTheo(this.dc, this.goc, rpm, giay);
    this.vat = this.xe.buoc(this.goc, this.vat, rpm, giay); if (this.xe.dung) { this.cham = this.xe.dung.cham; this.viec = 'xe-dung'; this.rpm = {}; }
  }
}
