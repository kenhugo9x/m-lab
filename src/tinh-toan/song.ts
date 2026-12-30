import { GIU, TIEU_THU } from './mach';
import { tuByte } from '../khoi-lenh/cpp/gia-tri';

/** WiFi và Bluetooth của ESP32 ảo. Mọi thứ chỉ diễn ra trong ứng dụng, không dùng mạng thật. */
export const ROUTER = { ten: 'M-Lab', matKhau: '12345678' };
const NOI_LAU = 1500, HONG_LAU = 3000;
/** Điện thoại chờ trang web chừng này rồi báo hết giờ (mili giây) */
const HET_GIO = 5000;
export const WL = { WL_IDLE_STATUS: 0, WL_NO_SSID_AVAIL: 1, WL_SCAN_COMPLETED: 2, WL_CONNECTED: 3, WL_CONNECT_FAILED: 4, WL_CONNECTION_LOST: 5, WL_DISCONNECTED: 6 };

export interface TraLoi { ma: number; loai: string; than: string; chuyen?: string }
export interface YeuCau { cong: number; duong: string; cach: 'GET' | 'POST'; ts: [string, string][] }
interface DangCho extends YeuCau { xong(r: TraLoi): void; hong(ly: string): void; han: number }
/** Thứ điện thoại ảo nhìn thấy ở một bo mạch */
export interface SongHien { id: string; ten: string; ip: string | null; ap: { ten: string; matKhau: string } | null; web: boolean; wifi: boolean; bt: { ten: string; noi: boolean; tin: Tin[] } | null }
export interface Tin { tu: 'dien-thoai' | 'bo'; chu: string }

export class Song {
  private sta: { ten: string; tu: number; ket: number } | null = null;
  ap: { ten: string; matKhau: string } | null = null;
  private may = new Set<number>();
  private hang: DangCho[] = [];
  private lam: DangCho | null = null;
  mo = false;
  private phatWifi = -1e9; private phatBt = -1e9;
  /** Dòng cả bo đang dùng (A). Lúc phát sóng chỉ vài mili giây, được giữ 0,2 giây để kịp thấy */
  dongDung(t: number) {
    if (t - this.phatWifi < GIU) return TIEU_THU.espPhat;
    if (t - this.phatBt < GIU) return TIEU_THU.espBtPhat;
    // Nối xong thì phần sóng ngủ giữa các lần nghe router (modem-sleep là mặc định); còn dò mạng, tự phát mạng hay bật Bluetooth thì nghe liên tục
    return this.ap || this.bt || (this.sta && this.tinhTrang(t) !== WL.WL_CONNECTED) ? TIEU_THU.espThu : TIEU_THU.esp;
  }
  bt: { ten: string; noi: boolean; tin: Tin[] } | null = null;
  private dongBt = ''; private doBt = false;
  /** ESP32 gửi chữ qua Bluetooth, chỉ tới nơi khi điện thoại đang kết nối */
  guiBt(byte: string, t: number) {
    if (!this.bt?.noi) return;
    this.phatBt = t;
    byte.replace(/\r/g, '').split('\n').forEach((s, i) => {
      if (i || this.dongBt.length > 500) { this.dongBt = ''; this.doBt = false; }
      if (!s) return;
      this.dongBt += s; const moi: Tin = { tu: 'bo', chu: tuByte(this.dongBt) };
      this.bt!.tin = this.doBt ? [...this.bt!.tin.slice(0, -1), moi] : [...this.bt!.tin.slice(-60), moi]; this.doBt = true;
    });
  }
  /** Điện thoại bấm kết nối, ngắt, hoặc gửi một dòng */
  dtNoi(noi: boolean) { if (this.bt) { this.bt.noi = noi; this.dongBt = ''; this.doBt = false; if (noi) this.bt.tin = []; } }
  dtGui(chu: string) { if (this.bt?.noi) { this.bt.tin = [...this.bt.tin.slice(-60), { tu: 'dien-thoai', chu }]; this.doBt = false; this.dongBt = ''; } }
  constructor(private so: number) {}
  get ip() { return `192.168.1.${50 + this.so}`; }
  private tinhTrang(t: number) { return !this.sta ? WL.WL_DISCONNECTED : t - this.sta.tu < (this.sta.ket === WL.WL_CONNECTED ? NOI_LAU : HONG_LAU) ? WL.WL_DISCONNECTED : this.sta.ket; }
  coWeb = (cong = 80) => this.may.has(cong);

  /** Chương trình trên ESP32 gọi vào đây */
  goi(viec: string, ts: any[], t: number, mang: { ten: string; matKhau: string }[]): any {
    switch (viec) {
      case 'noi': { const m = mang.find((x) => x.ten === ts[0]); this.mo = true; this.phatWifi = t; this.sta = { ten: ts[0], tu: t, ket: !m ? WL.WL_NO_SSID_AVAIL : m.matKhau === ts[1] ? WL.WL_CONNECTED : WL.WL_CONNECT_FAILED }; return this.tinhTrang(t); }
      case 'noi-lai': if (this.sta) this.sta.tu = t; return 1;
      case 'phat': if (ts[1] && ts[1].length < 8) return 0; this.mo = true; this.ap = { ten: ts[0], matKhau: ts[1] }; return 1;
      case 'tinh-trang': return this.tinhTrang(t);
      case 'ngat': this.sta = null; return 1;
      case 'ngat-ap': this.ap = null; return 1;
      case 'ip': return this.tinhTrang(t) === WL.WL_CONNECTED ? this.ip : '0.0.0.0';
      case 'ip-ap': return this.ap ? '192.168.4.1' : '0.0.0.0';
      case 'ten': return this.tinhTrang(t) === WL.WL_CONNECTED ? this.sta!.ten : '';
      case 'mac': return `24:6F:28:4D:4C:${(16 + this.so).toString(16).toUpperCase()}`;
      case 'quet': this.mo = true; return mang.map((m) => m.ten);
      case 'bt-mo': this.bt = { ten: ts[0], noi: false, tin: [] }; return 1;
      case 'bt-tat': this.bt = null; return 1;
      case 'bt-noi': return this.bt?.noi ? 1 : 0;
      case 'bt-ngat': this.dtNoi(false); return 1;
      case 'mo-may': this.may.add(ts[0]); return 1;
      case 'dong-may': this.may.delete(ts[0]); return 1;
      case 'xem-khach': { this.lam = null; const i = this.hang.findIndex((h) => h.cong === ts[0]); if (i < 0) return null; [this.lam] = this.hang.splice(i, 1); const { duong, cach, ts: thamSo } = this.lam; return { duong, cach, ts: thamSo }; }
      case 'tra-khach': { const l = this.lam; this.lam = null; this.phatWifi = t; if (l) l.xong(ts[0]); return l ? 1 : 0; }
      case 'het-khach': { const l = this.lam; this.lam = null; l?.hong('Chương trình đã nhận yêu cầu nhưng không gọi server.send(…) để trả lời.'); return 1; }
    }
    throw new Error(`Chưa mô phỏng ${viec}`);
  }
  /** Địa chỉ của bo khi điện thoại ở mạng đó, null nếu không cùng mạng */
  diaChi(mang: string, id: string, t: number): string | null { return mang === id ? (this.ap ? '192.168.4.1' : null) : mang === 'router' && this.tinhTrang(t) === WL.WL_CONNECTED && this.sta!.ten === ROUTER.ten ? this.ip : null; }
  xin(y: YeuCau, t: number): Promise<TraLoi> { return new Promise((xong, hong) => this.hang.push({ ...y, xong, hong: (l) => hong(new Error(l)), han: t + HET_GIO })); }
  /** Bỏ những yêu cầu chờ quá lâu */
  troi(t: number) { const qua = this.hang.filter((h) => h.han < t); if (qua.length) { this.hang = this.hang.filter((h) => h.han >= t); qua.forEach((h) => h.hong('Chờ 5 giây mà ESP32 không trả lời. Trong loop() phải gọi server.handleClient() thường xuyên, tránh delay() quá dài.')); } }
  tat() { [...this.hang, ...(this.lam ? [this.lam] : [])].forEach((h) => h.hong('ESP32 đã tắt.')); this.hang = []; this.lam = null; }
}
