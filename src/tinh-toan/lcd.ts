/** Màn hình LCD 16×2 dùng chip HD44780, nối qua mạch PCF8574 (I2C). Nhận từng byte như chip thật. */
export const LCD_DU = 4.4;
export interface LcdHien { viec: 'khong-dien' | 'cho' | 'chay'; o: number[]; den: boolean; cg?: number[]; tro: { x: number; y: number; gach: boolean; nhay: boolean } | null }
const COT = 16, DAI = 40;

export class Lcd {
  private ram = new Uint8Array(0x68).fill(32);
  private cg = new Uint8Array(64);
  private coCg = false;
  private diaChi = 0;
  private vaoCg = false;
  private dich = 0;
  private toi = true;
  private keo = false;
  private bat = false;
  private gach = false;
  private nhay = false;
  /** Đã qua bước khởi động của init() chưa */
  mo = false;
  /** Vừa có điện thì mạch I2C để đèn nền sáng */
  den = true;
  /** Vừa nhận chữ có dấu kiểu UTF-8, thứ mà LCD không có trong bộ nhớ chữ */
  coDau = false;
  private truoc = 0;

  khoiDong() { this.mo = true; this.dich = 0; this.toi = true; this.keo = false; this.vaoCg = false; }
  nhan(chu: boolean, v: number) {
    if (!this.mo) return;
    if (chu) return this.ghi(v);
    if (v & 0x80) { this.diaChi = v & 0x7f; this.vaoCg = false; }
    else if (v & 0x40) { this.diaChi = v & 0x3f; this.vaoCg = true; }
    else if (v & 0x20) return; // số dòng, cỡ chữ: luôn 2 dòng 5×8
    else if (v & 0x10) { const phai = !!(v & 4); if (v & 8) this.truot(phai ? -1 : 1); else this.buoc(phai); }
    else if (v & 8) { this.bat = !!(v & 4); this.gach = !!(v & 2); this.nhay = !!(v & 1); }
    else if (v & 4) { this.toi = !!(v & 2); this.keo = !!(v & 1); }
    else if (v & 2) { this.diaChi = 0; this.dich = 0; this.vaoCg = false; }
    else if (v & 1) { this.ram.fill(32); this.diaChi = 0; this.dich = 0; this.toi = true; this.vaoCg = false; this.coDau = false; }
  }
  private truot(n: number) { this.dich = (this.dich + n + DAI) % DAI; }
  /** Con trỏ sang ô kế: hết ô thứ 40 của dòng trên thì xuống dòng dưới */
  private buoc(toi: boolean) {
    if (this.vaoCg) { this.diaChi = (this.diaChi + (toi ? 1 : 63)) & 0x3f; return; }
    const d = this.diaChi;
    this.diaChi = toi ? (d === 0x27 ? 0x40 : d === 0x67 ? 0 : (d + 1) & 0x7f) : d === 0x40 ? 0x27 : d === 0 ? 0x67 : d - 1;
  }
  private ghi(v: number) {
    if (this.vaoCg) { this.cg[this.diaChi] = v & 0x1f; this.coCg = true; }
    else {
      if (this.diaChi < this.ram.length) this.ram[this.diaChi] = v;
      if (this.truoc >= 0xc3 && this.truoc < 0xf0 && v >= 0x80 && v < 0xc0) this.coDau = true;
      this.truoc = v;
      if (this.keo) this.truot(this.toi ? 1 : -1);
    }
    this.buoc(this.toi);
  }
  /** 32 ô đang thấy, và con trỏ nếu bật */
  xem(): LcdHien {
    // Chưa khởi động thì LCD thật hiện một hàng ô vuông đặc ở dòng trên
    if (!this.mo) return { viec: 'cho', o: Array.from({ length: 32 }, (_, i) => (i < COT ? 255 : 32)), den: this.den, tro: null };
    const o = Array.from({ length: 32 }, (_, i) => (this.bat ? this.ram[(i < COT ? 0 : 0x40) + ((i % COT) + this.dich) % DAI] : 32));
    const y = this.diaChi >= 0x40 ? 1 : 0, x = ((this.diaChi & 0x3f) - this.dich + DAI) % DAI;
    return { viec: 'chay', o, den: this.den, ...(this.coCg && { cg: [...this.cg] }), tro: this.bat && !this.vaoCg && (this.gach || this.nhay) && x < COT ? { x, y, gach: this.gach, nhay: this.nhay } : null };
  }
}
