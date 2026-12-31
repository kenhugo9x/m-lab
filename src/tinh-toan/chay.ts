import type { BanThietKe } from '../kieu';
import { chayChuongTrinh, cheDoChan, type Chay, type CheDo, type Cong, type Hoi, type KieuNgat, type Lenh } from '../khoi-lenh/thong-dich';
import { LoiMa, bienDich, chayMa } from '../khoi-lenh/cpp/chay-ma';
import { canMa, maArduino } from '../khoi-lenh/ma-arduino';
import { ROUTER, Song, type SongHien, type TraLoi } from './song';
import { sangByte, tuByte } from '../khoi-lenh/cpp/gia-tri';
import { COI, hzPwm } from './coi';
import { LCD_DU, Lcd, type LcdHien } from './lcd';
import { SERVO_DU, buocServo, layLoaiServo, gocTuXung, xungServo, type TrangThaiServo } from './servo';
import { kiemTra, type ThongDiep } from './kiem-tra';
import { GIU, RELAY, TIEU_THU, VI_DIEU_KHIEN, buocTu, chuanBi, giaiTucThoi, tocDoTu, type DienTu, giayDut, type BoNho, type BoTinh, type CheChan, type KetQua } from './mach';

/** Số lệnh tối đa mỗi nhịp, để chương trình lặp không nghỉ không làm đứng máy. */
const TOI_DA_LENH = 400;
/** Mã C++ có nhiều câu lệnh nhỏ hơn khối lệnh nên được nhiều hơn */
const TOI_DA_CAU = 3000;
/** Hai lần tính mạch cách nhau ít nhất chừng này, trừ khi chương trình cần đọc chân. */
const NGHI_TINH = 45;

interface Bo { id: string; loai: string; cd: CheDo; ct: BanThietKe['linhKien'][number]['chuongTrinh']; may: Chay | null; tra: number; luc: number; hong: string;
  /** Mã C++ sẽ chạy; null là chạy thẳng khối lệnh */
  ma: string | null; song: Song;
  /** Lúc bo mạch khởi động, để tính millis() */
  batDau: number;
  /** Chữ gửi tới bo mà chương trình chưa đọc, từng byte */
  den: Record<Cong, string>;
  /** Dòng đang in dở trên màn hình */
  dongDo: { bo: string; chu: string } | null; byte: string;
  /** Xung cao vừa phát trên từng chân: lúc lên, lúc xuống */
  xung: Record<string, { len: number; xuong: number; ky?: number }>;
  /** Các ngắt đã đặt, mức của chân lần đo trước, và những ngắt đang chờ xử lý */
  ngat: Record<string, { kieu: KieuNgat; ham: () => Generator<Lenh, unknown, any>; muc: boolean }>; choNgat: { chan: string; luc: number; muc: boolean }[]; khoaNgat: boolean; /** Ngắt đang chạy, kèm mức của chân lúc nó xảy ra */ trongNgat: { chan: string; muc: boolean } | null;
  /** Các tiếng tone() đã gọi: từ lúc nào tới lúc nào */
  tieng: { chan: string; hz: number; tu: number; den: number }[] }

/** Cảm biến PIR HC-SR501: mất chừng này giây để ổn định sau khi có điện, và nghỉ sau mỗi lần báo. */
const PIR_ON_DINH: Record<string, number> = { that: 60, ngan: 5 };
const PIR_NGHI = 2.5;
/** Cầu chì nguội dần khi hết quá tải (giây). */
const NGUOI = 10;
export interface TrangThaiPir { viec: 'khong-dien' | 'on-dinh' | 'cho' | 'bao' | 'giu' | 'nghi'; con: number }

/** Máy chạy mô phỏng: cho thời gian trôi, chạy chương trình từng bo mạch và tính lại mạch khi có thay đổi. */
export class MayChay {
  kq!: KetQua;
  bao: ThongDiep[] = [];
  manHinh: { bo: string; chu: string }[] = [];
  thoiGian = 0;
  /** Tăng sau mỗi lần tính xong */
  lan = 0;
  private nho: BoNho = {};
  private nhan: Record<string, boolean> = {};
  private gpio: Record<string, Record<string, CheChan>> = {};
  ban: BanThietKe;
  private mach: ReturnType<typeof chuanBi>;
  private bo: Bo[];
  private ban_doi = true;
  private lanTinh = -1e9;
  private baoCamBien = new Map<string, ThongDiep>();

  constructor(ban: BanThietKe, private tinh: BoTinh) {
    this.ban = ban;
    this.mach = chuanBi(ban);
    this.bo = ban.linhKien.filter((l) => VI_DIEU_KHIEN[l.loai]).map((l, i) => ({ id: l.id, loai: l.loai, ct: l.chuongTrinh, song: new Song(i), ma: l.chuongTrinh?.dung === 'ma' ? l.chuongTrinh.ma ?? '' : l.chuongTrinh && canMa(l.chuongTrinh) ? maArduino(l.chuongTrinh, l.loai) : null, cd: cheDoChan(l.chuongTrinh), may: null, tra: 0, luc: 0, hong: '', batDau: 0, den: { serial: '', bt: '' }, dongDo: null, byte: '', xung: {}, tieng: [], ngat: {}, choNgat: [], khoaNgat: false, trongNgat: null }));
  }
  /** Cầu chì vừa được thay: quên việc nó đã đứt, kể cả khi đang tính dở */
  private thay = new Set<string>();
  /** Đổi thông số (gạt công tắc, kéo thanh cảm biến) mà không khởi động lại. */
  doiBan(ban: BanThietKe) {
    ban.linhKien.forEach((l, i) => { if (l.loai === 'cau-chi' && l.thongSo.trangThai === 'tot' && this.ban.linhKien[i]?.thongSo.trangThai === 'dut') this.thay.add(l.id); });
    this.ban = ban; this.mach = chuanBi(ban); this.ban_doi = true;
  }
  giuNut(id: string, giu: boolean) { this.nhan = { ...this.nhan, [id]: giu }; this.ban_doi = true; if (this.bo.some((b) => Object.keys(b.ngat).length)) this.lanTinh = -1e9; }

  /** Trạng thái từng cảm biến chuyển động, kèm số giây còn lại để hiện lên bàn */
  pir: Record<string, TrangThaiPir> = {};
  private pirNho: Record<string, { bat: number; ra: number | null; tat: number }> = {};
  /** Góc và việc đang làm của từng servo, để vẽ trục quay */
  servo: Record<string, TrangThaiServo> = {};
  private baoServo: Record<string, ThongDiep | null> = {};
  /** Chân đang phát lệnh servo mà không có servo nào nghe được: thường là nối sai chân */
  chanServoLe(): { bo: string; chan: string } | null {
    const sv = this.ban.linhKien.filter((l) => l.loai === 'servo');
    for (const b of this.bo) for (const [c, g] of Object.entries(this.gpio[b.id] ?? {})) if (g.ra && g.hz && xungServo(g.muc, g.hz) && !sv.some((l) => this.mach.mang.cungDiem([b.id, c], [l.id, 'lenh']))) return { bo: b.id, chan: c };
    return null;
  }
  /** Servo đọc xung ngay trên dây lệnh của nó, nên thiếu điện hoặc không chung GND thì không quay */
  private quayServo(l: BanThietKe['linhKien'][number], giay: number) {
    const ap = (c: string, k: 'ap' | 'apMax' | 'apMin' = 'ap') => this.kq[k][`${l.id}/${c}`], v = ap('vcc') - ap('gnd'), cu = this.servo[l.id] ?? { goc: 0, viec: 'cho' as const };
    const cao = ap('lenh', 'apMax') - ap('gnd', 'apMin'), doi = (c: string) => ap(c, 'apMax') - ap(c, 'apMin');
    // Không chung GND thì cực âm của servo trôi theo dây lệnh, giữa hai dây không có xung nào
    const xungDo = doi('lenh') - doi('gnd') > 2 && cao > 2 ? (ap('lenh') - ap('lenh', 'apMin')) / doi('lenh') : 0;
    let viec: TrangThaiServo['viec'] = v < SERVO_DU ? 'khong-dien' : 'cho', goc = cu.goc, bao: ThongDiep | null = null;
    if (v >= SERVO_DU) {
      const chan = this.bo.flatMap((b) => Object.entries(this.gpio[b.id] ?? {}).flatMap(([c, g]) => (g.ra && g.muc > 0 && g.muc < 1 ? [{ b, c, ...g, noi: this.mach.mang.cungDiem([b.id, c], [l.id, 'lenh']) }] : [])));
      const c = chan.find((x) => x.noi) ?? chan.find((x) => Math.abs(x.muc - xungDo) < 5e-4), xung = c && xungServo(c.muc, c.hz);
      const nhac = (tieuDe: string, chiTiet: string) => { bao = { muc: 'canh-bao', lk: l.id, tieuDe: `${l.ten} ${tieuDe}`, chiTiet }; };
      if (c && !xungDo && this.ban_doi) bao = this.baoServo[l.id] ?? null; // số đo còn cũ, chờ tính lại
      else if (!this.mach.coDay(l.id, 'lenh')) nhac('chưa nối dây lệnh', 'Dây cam của servo chưa nối vào chân nào của bo mạch, nên servo không biết phải quay tới đâu.');
      else if (c && !xungDo) nhac('không nhận được lệnh', `Chân ${c.c} của ${this.ten(c.b.id)} đang gửi lệnh nhưng servo không đọc được. Khi servo dùng nguồn riêng, phải nối thêm một dây từ GND của bo mạch tới cực âm của nguồn đó.`);
      else if (c && !xung) nhac('nhận lệnh không đúng kiểu', `Chân ${c.c} đang bật tắt kiểu analogWrite hoặc khối “đặt chân … mạnh”. Servo cần khối “quay servo”, hoặc thư viện Servo trong mã C++.`);
      else if (xung) { goc = buocServo(cu.goc, gocTuXung(xung), v, giay, l.thongSo.loaiServo, Number(l.thongSo.tocDo)); viec = goc === cu.goc ? 'giu' : 'quay'; }
      if (viec === 'quay') this.vuaDo[l.id] = this.thoiGian;
    }
    if ((this.baoServo[l.id]?.tieuDe ?? '') !== ((bao as ThongDiep | null)?.tieuDe ?? '')) { this.baoServo[l.id] = bao; this.soat(); this.lan++; }
    if (goc !== cu.goc || viec !== cu.viec || !this.servo[l.id]) { this.servo = { ...this.servo, [l.id]: { goc, viec } }; this.lan++; }
  }
  /** Những gì từng màn hình LCD đang hiện */
  lcd: Record<string, LcdHien> = {};
  private mayLcd: Record<string, Lcd> = {};
  private apLcd = (id: string) => this.kq.ap[`${id}/vcc`] - this.kq.ap[`${id}/gnd`];
  private xemLcd() {
    for (const l of this.ban.linhKien) {
      if (l.loai !== 'man-hinh-lcd') continue;
      const v = this.apLcd(l.id); if (!(v > 2.5)) delete this.mayLcd[l.id]; // mất điện thì quên hết
      const x = (this.mayLcd[l.id] ??= new Lcd()), h: LcdHien = v >= LCD_DU ? x.xem() : { viec: 'khong-dien', o: [], den: v > 3 && x.den, tro: null };
      const khoa = `dau|${l.id}`, dau = v >= LCD_DU && x.coDau;
      if (dau !== this.baoCamBien.has(khoa)) { if (dau) this.baoCamBien.set(khoa, { muc: 'canh-bao', lk: l.id, tieuDe: `${l.ten} hiện chữ lạ`, chiTiet: 'LCD loại này không có chữ tiếng Việt có dấu. Hãy viết không dấu, ví dụ “Nhiet do”. Ký hiệu độ thì viết lcd.write(223).' }); else this.baoCamBien.delete(khoa); }
      if (JSON.stringify(h) !== JSON.stringify(this.lcd[l.id])) { this.lcd = { ...this.lcd, [l.id]: h }; this.lan++; }
    }
  }
  private guiI2c(b: Bo, h: Extract<Hoi, { hoi: 'i2c' }>): number {
    const m = this.mach.mang, tai = (id: string, c: string, chan: string) => m.cungDiem([id, c], [b.id, chan]), so16 = (n: number) => `0x${n.toString(16).toUpperCase()}`;
    // Mỗi byte gửi tới LCD mất 1,3 mili giây ở tốc độ I2C 100 kHz
    b.luc += h.im ? 0.2 : 0.1 + 1.3 * h.goi.filter(([x]) => x === 'lenh' || x === 'chu').length;
    let co = false, vi = '';
    for (const l of this.ban.linhKien) {
      if (l.loai !== 'man-hinh-lcd') continue;
      const dung = tai(l.id, 'sda', h.sda) && tai(l.id, 'scl', h.scl), chung = Math.abs(this.kq.ap[`${l.id}/gnd`] - this.kq.ap[`${b.id}/GND1`]) < 0.2, dia = Number(l.thongSo.diaChi);
      if (tai(l.id, 'sda', h.scl) && tai(l.id, 'scl', h.sda)) vi = `Hai dây SDA và SCL của ${l.ten} đang cắm đảo chỗ cho nhau.`;
      else if (dung && dia !== h.dia) vi ||= `Chương trình gọi địa chỉ ${so16(h.dia)}, nhưng ${l.ten} có địa chỉ ${so16(dia)}. Hãy sửa số này trong mã, hoặc đổi địa chỉ ở phần Thông số của màn hình.`;
      else if (dung && !chung) vi ||= `${l.ten} chưa nối chung GND với ${this.ten(b.id)}.`;
      if (!dung || !chung || dia !== h.dia || !(this.apLcd(l.id) >= LCD_DU)) continue;
      co = true; const x = (this.mayLcd[l.id] ??= new Lcd());
      for (const [viec, v] of h.goi) if (viec === 'mo') x.khoiDong(); else if (viec === 'den') x.den = !!v; else x.nhan(viec === 'chu', v);
    }
    const khoa = `i2c|${b.id}|${h.dia}`;
    if (co) this.baoCamBien.delete(khoa);
    else if (!h.im) this.baoCamBien.set(khoa, { muc: 'canh-bao', lk: b.id, tieuDe: `${this.ten(b.id)} không tìm thấy màn hình LCD`, chiTiet: vi || `Cần nối SDA của màn hình vào chân ${h.sda}, SCL vào chân ${h.scl}, VCC vào 5 V, GND vào GND.` });
    return co ? 0 : 2;
  }
  /** Phần "tuổi thọ" cầu chì đã dùng khi quá tải; tới 1 thì đứt */
  private nong: Record<string, number> = {};
  /** Relay cần giữ mức mới chừng 20 mili giây thì tiếp điểm mới đổi */
  private relayCho: Record<string, number> = {};
  private datNho(khoa: string, v: boolean) { if (!!this.nho[khoa] !== v) { this.nho = { ...this.nho, [khoa]: v }; this.ban_doi = true; } }
  /** Những thứ phụ thuộc thời gian: cầu chì nóng dần rồi đứt, cảm biến chuyển động chờ và giữ tín hiệu. */
  private troi(giay: number) {
    const t = this.thoiGian / 1000;
    const coTu = this.coTu();
    for (const l of this.ban.linhKien) {
      if (coTu && l.loai === 'relay') {
        const v = Math.abs(this.kq.lk[l.id].u), muon = this.nho[l.id] ? v > RELAY.nha : v >= RELAY.hut;
        this.relayCho[l.id] = muon === !!this.nho[l.id] ? 0 : (this.relayCho[l.id] ?? 0) + giay;
        if (this.relayCho[l.id] >= 0.02) { this.relayCho[l.id] = 0; this.datNho(l.id, muon); }
      }
      if (l.loai === 'cau-chi' && !this.thay.has(l.id) && l.thongSo.trangThai !== 'dut' && !this.nho[l.id]) {
        const lau = giayDut(this.kq.lk[l.id].iHd / Number(l.thongSo.dongMax)), cu = this.nong[l.id] ?? 0;
        this.nong[l.id] = lau === Infinity ? cu * Math.exp(-giay / NGUOI) : cu + giay / lau;
        if (this.nong[l.id] >= 1) { this.nong[l.id] = 0; this.datNho(l.id, true); }
      }
      if (l.loai === 'servo') this.quayServo(l, giay);
      if (l.loai !== 'cam-bien-chuyen-dong') continue;
      const co = l.thongSo.chuyenDong === 'co', giu = Number(l.thongSo.giuTin), lap = l.thongSo.cheDo !== 'mot';
      let viec: TrangThaiPir['viec'] = 'khong-dien', con = 0;
      if (!this.nho[l.id]) delete this.pirNho[l.id];
      else {
        const p = (this.pirNho[l.id] ??= { bat: t, ra: null, tat: -1e9 });
        const conOn = p.bat + PIR_ON_DINH[String(l.thongSo.onDinh)] - t;
        if (conOn > 0) { viec = 'on-dinh'; con = conOn; }
        else {
          if (p.ra === null && co && t >= p.tat + PIR_NGHI) p.ra = t;
          if (p.ra !== null && lap && co) p.ra = t; // chế độ lặp lại: còn chuyển động thì đếm lại từ đầu
          if (p.ra !== null && t >= p.ra + giu) { p.ra = null; p.tat = t; }
          if (p.ra !== null) { viec = lap && co ? 'bao' : 'giu'; con = p.ra + giu - t; }
          else if (t < p.tat + PIR_NGHI) { viec = 'nghi'; con = p.tat + PIR_NGHI - t; }
          else viec = 'cho';
        }
      }
      this.datNho(`${l.id}/ra`, viec === 'bao' || viec === 'giu');
      con = viec === 'bao' ? 0 : Math.ceil(con);
      const cu = this.pir[l.id];
      if (cu?.viec !== viec || cu.con !== con) { this.pir = { ...this.pir, [l.id]: { viec, con } }; this.lan++; }
    }
  }

  /** Tụ điện: điện áp đang giữ, thời điểm đã tính tới (ms), tốc độ đổi (V/s) */
  private dienTu: DienTu = {};
  private lucTu = 0;
  private tocDo = 0;
  /** Điện áp từng tụ theo thời gian [giây, vôn], giữ 20 giây gần nhất */
  doThi: Record<string, [number, number][]> = {};
  private coTu = () => this.ban.linhKien.some((l) => l.loai === 'tu-dien');
  private ghiDoThi() {
    const t = this.lucTu / 1000, moi: typeof this.doThi = {};
    for (const l of this.ban.linhKien) if (l.loai === 'tu-dien') {
      const cu = this.doThi[l.id] ?? [], v = this.dienTu[l.id] ?? 0, cuoi = cu[cu.length - 1];
      moi[l.id] = cuoi && t - cuoi[0] < 0.04 ? cu : [...cu.filter(([x]) => x > t - 20.5), ...(cuoi && t - cuoi[0] > 0.3 ? [[t - 0.02, cuoi[1]] as [number, number]] : []), [t, v]];
    }
    this.doThi = moi;
  }
  /** Cho các tụ nạp hoặc xả tới thời điểm `den`. Tụ gần như đứng yên thì gộp nhiều nhịp lại cho nhẹ máy. */
  private async tienTu(den: number, ep = false) {
    if (!this.coTu()) return;
    if (this.ban_doi) await this.giai();
    const cho = den - this.lucTu;
    if (cho <= 0) return;
    if (this.tocDo < 1e-4) { this.lucTu = den; return; }
    if (!ep && cho < 250 && this.tocDo * cho / 1000 < 5e-4) return;
    for (let n = Math.ceil(cho / 25), i = 0; i < n; i++) {
      const r = await buocTu(this.mach, this.vao(), this.tinh, this.nho, this.dienTu, cho / n / 1000);
      if (Object.keys(r.nho).some((k) => !!r.nho[k] !== !!this.nho[k])) this.ban_doi = true;
      this.dienTu = r.dt; this.kq = r.kq; this.nho = r.nho; this.lucTu += cho / n; this.xetNgat();
      this.tocDo = tocDoTu(this.mach, r.kq); this.ghiDoThi();
    }
    this.lucTu = den; this.lanTinh = this.thoiGian; this.lan++;
    if (this.ban_doi) await this.giai(); else this.soat();
  }

  /** Cảm biến vừa đo lúc nào, để tính dòng lúc đo và lúc nghỉ */
  private vuaDo: Record<string, number> = {};
  private tieuThu: Record<string, number> = {};
  /** Dòng tự tiêu thụ đổi theo việc đang làm; có đổi thì tính lại mạch */
  private xemTieuThu() {
    const t = this.thoiGian, dang = (id: string) => t - (this.vuaDo[id] ?? -1e9) < GIU, moi: Record<string, number> = {};
    for (const l of this.ban.linhKien) {
      if (l.loai === 'cam-bien-nhiet') moi[l.id] = dang(l.id) ? TIEU_THU.dhtDo : TIEU_THU.dht;
      else if (l.loai === 'cam-bien-khoang-cach') moi[l.id] = dang(l.id) ? TIEU_THU.sr04Do : TIEU_THU.sr04;
      else if (l.loai === 'man-hinh-lcd') moi[l.id] = this.lcd[l.id]?.den ?? true ? TIEU_THU.lcdDen : TIEU_THU.lcd;
      else if (l.loai === 'coi') moi[l.id] = Math.min(this.coi[l.id] || 0, 400); // trên 400 Hz dòng vẫn rất nhỏ, khỏi tính lại mỗi nốt
      else if (l.loai === 'servo') moi[l.id] = dang(l.id) ? layLoaiServo(l.thongSo.loaiServo).quay : TIEU_THU.servo;
    }
    for (const b of this.bo) { const c = this.gpio[b.id]?.D13; moi[b.id] = b.loai === 'esp32' ? b.song.dongDung(t) : TIEU_THU.uno + (c?.ra ? c.muc * TIEU_THU.denL : 0); }
    if (Object.keys(moi).some((k) => moi[k] !== this.tieuThu[k])) { this.tieuThu = moi; this.ban_doi = true; }
  }
  private vao = (echo?: Record<string, boolean>) => ({ nhan: this.nhan, gpio: this.gpio, echo, tieuThu: this.tieuThu });
  private async giai() {
    for (let i = 0; i < 4; i++) {
      this.ban_doi = false;
      for (const id of this.thay) { delete this.nho[id]; delete this.nong[id]; }
      this.thay.clear();
      const { kq, nho } = await giaiTucThoi(this.mach, this.vao(), this.tinh, this.nho, this.dienTu);
      this.tocDo = tocDoTu(this.mach, kq);
      this.kq = kq; for (const id of this.thay) kq.bat[id] = false;
      this.nho = nho; this.lanTinh = this.thoiGian; this.lan++; this.xetNgat();
      // Bo mạch vừa có điện thì chạy lại từ đầu, mất điện thì dừng
      let doi = false;
      for (const b of this.bo) {
        const chay = kq.bat[b.id] && !b.hong && !!b.ct;
        if (chay && !b.may) {
          b.tra = 0; b.luc = b.batDau = this.thoiGian; b.den = { serial: '', bt: '' }; b.dongDo = null; b.byte = ''; b.xung = {}; b.tieng = []; b.ngat = {}; b.choNgat = []; b.khoaNgat = false; b.trongNgat = null; doi = true;
          b.song.tat(); b.song = new Song(this.bo.indexOf(b));
          if (b.ma !== null) {
            const { ct, loi } = bienDich(b.ma, b.loai);
            if (ct) { b.may = chayMa(ct, b.loai); this.gpio = { ...this.gpio, [b.id]: {} }; }
            else b.hong = `Mã C++ có lỗi nên chưa chạy được. Dòng ${loi[0].dong}: ${loi[0].chu}`;
            continue;
          }
          b.may = chayChuongTrinh(b.ct!);
          this.gpio = { ...this.gpio, [b.id]: Object.fromEntries([...b.cd.ra.map((c) => [c, { ra: true, muc: 0 }] as const), ...b.cd.vao.map((c) => [c, { ra: false, keoLen: false }] as const), ...b.cd.keoLen.map((c) => [c, { ra: false, keoLen: true }] as const)]) };
        } else if (!chay && b.may) { b.may = null; b.song.tat(); b.song = new Song(this.bo.indexOf(b)); this.gpio = { ...this.gpio, [b.id]: {} }; doi = true; }
      }
      if (!doi) break;
    }
    this.soat();
  }
  /** Mạch có chương trình thì lỗi có thể chỉ hiện trong chớp mắt (LED nháy). Giữ lại 1,5 giây để kịp đọc. */
  private tuLuc = new Map<string, number>();
  private giuLoi = new Map<string, { luc: number; t: ThongDiep }>();
  private soat() {
    const them: ThongDiep[] = [...this.baoCamBien.values(), ...Object.values(this.baoServo).filter((x) => x !== null)];
    for (const b of this.bo) {
      const ten = this.ten(b.id);
      if (b.hong) them.push({ muc: 'loi', lk: b.id, tieuDe: `${ten}: chương trình bị dừng`, chiTiet: b.hong });
      else if (!b.ct) them.push({ muc: 'goi-y', lk: b.id, tieuDe: `${ten} chưa có chương trình`, chiTiet: 'Dừng mô phỏng, chọn bo mạch này rồi bấm “Lập trình bằng khối lệnh” hoặc “Viết mã C++”.' });
    }
    this.bao = [...them.filter((x) => x.muc === 'loi'), ...kiemTra(this.ban, this.kq), ...them.filter((x) => x.muc !== 'loi')];
    if (!this.bo.some((b) => b.ct) && !this.coTu()) return;
    const khoa = (t: ThongDiep) => `${t.lk}|${t.tieuDe}`;
    // Điện trở nóng lên từ từ: dòng vọt trong chớp mắt lúc tụ nạp chưa làm cháy
    if (this.coTu()) {
      const co = new Set(this.bao.map(khoa));
      for (const k of this.tuLuc.keys()) if (!co.has(k)) this.tuLuc.delete(k);
      this.bao = this.bao.filter((t) => { const k = khoa(t); if (!this.tuLuc.has(k)) this.tuLuc.set(k, this.thoiGian); return !t.tieuDe.endsWith('bị quá tải') || this.thoiGian - this.tuLuc.get(k)! >= 300; });
    }
    for (const t of this.bao) this.giuLoi.set(khoa(t), { luc: this.thoiGian, t });
    const thu = { loi: 0, 'canh-bao': 1, 'goi-y': 2 };
    this.bao = [...this.giuLoi.values()].filter((x) => x.t.muc !== 'goi-y' || x.luc === this.thoiGian).map((x) => x.t).sort((a, b) => thu[a.muc] - thu[b.muc]);
  }
  private ten = (id: string) => this.ban.linhKien.find((l) => l.id === id)!.ten;

  /** Người dùng gửi một dòng chữ tới bo mạch */
  guiChu(id: string, cong: Cong, chu: string) { const b = this.bo.find((x) => x.id === id); if (b?.may && (cong === 'serial' || b.song.bt?.noi)) { if (cong === 'bt') b.song.dtGui(chu.trimEnd()); b.den[cong] = (b.den[cong] + sangByte(chu)).slice(-1000); } }
  /** Bo nào đang bật WiFi, để điện thoại ảo nhìn thấy */
  song: SongHien[] = [];
  private xemSong() {
    const moi = this.bo.filter((b) => b.may && (b.song.mo || b.song.bt)).map((b): SongHien => ({ id: b.id, ten: this.ten(b.id), ip: b.song.diaChi('router', b.id, this.thoiGian), ap: b.song.ap, web: b.song.coWeb(), wifi: b.song.mo, bt: b.song.bt && { ...b.song.bt } }));
    for (const b of this.bo) b.song.troi(this.thoiGian);
    if (JSON.stringify(moi) !== JSON.stringify(this.song)) { this.song = moi; this.lan++; }
  }
  /** Điện thoại ảo mở một địa chỉ. `mang` là 'router' hoặc mã bo mạch đang phát WiFi. */
  async mo(mang: string, url: string, cach: 'GET' | 'POST' = 'GET', than = ''): Promise<TraLoi & { url: string }> {
    for (let lan = 0; lan < 6; lan++) {
      const u = new URL(url), b = this.bo.find((x) => x.may && x.song.diaChi(mang, x.id, this.thoiGian) === u.hostname);
      if (!b) throw new Error(`Không tìm thấy ${u.hostname} trong mạng này. Có thể ESP32 chưa nối WiFi, hoặc điện thoại đang ở mạng khác.`);
      const cong = Number(u.port || 80);
      if (!b.song.coWeb(cong)) throw new Error(`Tìm thấy ${this.ten(b.id)} nhưng chưa có trang web nào đang mở. Chương trình cần gọi server.begin().`);
      const ts = [...u.searchParams, ...(cach === 'POST' ? [...new URLSearchParams(than)] : [])] as [string, string][];
      if (cach === 'POST' && than && !/^[^=\s{]+=/.test(than)) ts.push(['plain', than]);
      const r = await b.song.xin({ cong, duong: decodeURIComponent(u.pathname), cach, ts }, this.thoiGian);
      if (r.ma < 300 || r.ma > 399 || !r.chuyen) return { ...r, url: u.href };
      url = new URL(r.chuyen, u).href; cach = 'GET'; than = '';
    }
    throw new Error('Trang này chuyển hướng qua lại mãi không dừng.');
  }
  /** Điện thoại ảo bấm kết nối hoặc ngắt Bluetooth */
  noiBt(id: string, noi: boolean) { this.bo.find((b) => b.id === id)?.song.dtNoi(noi); }
  /** Tắt hẳn máy chạy: trả lời các yêu cầu còn chờ */
  tat() { this.bo.forEach((b) => b.song.tat()); }
  /** Bo nào đang chạy chương trình */
  get dangChay() { return this.bo.filter((b) => b.may).map((b) => b.id); }
  /** In tiếp vào dòng đang dở, gặp ký tự xuống dòng thì sang dòng mới */
  private inTiep(b: Bo, chu: string) {
    chu.replace(/\r/g, '').split('\n').forEach((s, i) => {
      if (i || b.byte.length > 500) { b.dongDo = null; b.byte = ''; }
      if (!s && (i || b.dongDo)) return;
      b.byte += s;
      const moi = { bo: this.ten(b.id), chu: tuByte(b.byte) };
      this.manHinh = b.dongDo && this.manHinh.includes(b.dongDo) ? this.manHinh.map((x) => (x === b.dongDo ? moi : x)) : [...this.manHinh.slice(-99), moi];
      b.dongDo = moi;
    });
  }

  private async dap(b: Bo, h: Hoi): Promise<any> {
    if (h.hoi === 'gio') return b.luc - b.batDau;
    if (h.hoi === 'song') { const r = b.song.goi(h.viec, h.ts, b.luc, [ROUTER, ...this.bo.flatMap((x) => (x !== b && x.song.ap ? [x.song.ap] : []))]); return r; }
    if (h.hoi === 'i2c') return this.guiI2c(b, h);
    if ('cong' in h) { const s = b.den[h.cong]; if (h.hoi === 'con') return s.length; if (h.hoi === 'doc') b.den[h.cong] = s.slice(1); return s ? s.charCodeAt(0) : -1; }
    await this.tienTu(b.luc);
    if (this.ban_doi) await this.giai();
    const v = (c: string) => this.kq.ap[`${b.id}/${c}`] - this.kq.ap[`${b.id}/GND1`];
    const vdd = VI_DIEU_KHIEN[b.loai].ap;
    if (b.trongNgat && 'chan' in h && h.chan === b.trongNgat.chan && (h.hoi === 'so' || h.hoi === 'nut')) return Number(b.trongNgat.muc === (h.hoi === 'so'));
    if (h.hoi === 'so') return Number(v(h.chan) > vdd / 2);
    if (h.hoi === 'nut') return Number(v(h.chan) < vdd / 2);
    if (h.hoi === 'analog') { const max = b.loai === 'esp32' ? 4095 : 1023; return Math.round(Math.min(1, Math.max(0, v(h.chan) / vdd)) * max); }
    const m = this.mach.mang, u = (id: string) => this.kq.ap[`${id}/vcc`] - this.kq.ap[`${id}/gnd`];
    const cungDat = (id: string) => m.cungDiem([id, 'gnd'], [b.id, 'GND1']) || Math.abs(this.kq.ap[`${id}/gnd`] - this.kq.ap[`${b.id}/GND1`]) < 0.2;
    const khoa = JSON.stringify([b.id, h]);
    const thay = (gt: number | null, tieuDe: string, chiTiet: string) => {
      if (gt === null) this.baoCamBien.set(khoa, { muc: 'canh-bao', lk: b.id, tieuDe, chiTiet }); else this.baoCamBien.delete(khoa);
      return gt ?? NaN;
    };
    if (h.hoi === 'cach') {
      for (const l of this.ban.linhKien) {
        if (l.loai !== 'cam-bien-khoang-cach' || !m.cungDiem([l.id, 'trig'], [b.id, h.trig]) || !cungDat(l.id) || !(u(l.id) >= 4.5 && u(l.id) < 6)) continue;
        const { kq } = await giaiTucThoi(this.mach, this.vao({ [l.id]: true }), this.tinh, this.nho, this.dienTu);
        if (kq.ap[`${b.id}/${h.echo}`] - kq.ap[`${b.id}/GND1`] > vdd * 0.6) { this.vuaDo[l.id] = b.luc; return thay(Number(l.thongSo.khoangCach), '', ''); }
      }
      return thay(null, `${this.ten(b.id)} không đọc được khoảng cách`, `Chương trình dùng TRIG ở ${h.trig} và ECHO ở ${h.echo}, nhưng không có cảm biến HC-SR04 nào nối đúng hai chân này và có đủ 5 V.`);
    }
    if (h.hoi === 'xung') {
      // Cảm biến HC-SR04: chỉ trả lời khi chân TRIG vừa nhận xung cao ít nhất 10 micro giây
      const cho = () => { b.luc += h.toiDa / 1000; return 0; };
      let co = false;
      for (const l of this.ban.linhKien) {
        if (l.loai !== 'cam-bien-khoang-cach' || !cungDat(l.id) || !(u(l.id) >= 4.5 && u(l.id) < 6)) continue;
        const trig = Object.keys(b.xung).find((c) => m.cungDiem([l.id, 'trig'], [b.id, c]));
        const { kq } = await giaiTucThoi(this.mach, this.vao({ [l.id]: true }), this.tinh, this.nho, this.dienTu);
        if (kq.ap[`${b.id}/${h.chan}`] - kq.ap[`${b.id}/GND1`] <= vdd * 0.6) continue;
        co = true;
        const x = trig && b.xung[trig];
        if (!x || x.xuong - x.len < 0.0099 || b.luc - x.xuong > 1 || !h.muc) continue;
        delete b.xung[trig]; this.vuaDo[l.id] = b.luc;
        const dai = Math.round(Number(l.thongSo.khoangCach) * 58);
        thay(0, '', '');
        if (dai > h.toiDa) return cho();
        b.luc += 0.45 + dai / 1000; return dai;
      }
      thay(co ? 0 : null, `${this.ten(b.id)} không nhận được xung`, `Chương trình dùng pulseIn ở chân ${h.chan}, nhưng không có cảm biến HC-SR04 nào nối chân ECHO vào đó và có đủ 5 V.`);
      return cho();
    }
    const l = this.ban.linhKien.find((x) => x.loai === 'cam-bien-nhiet' && m.cungDiem([x.id, 'sda'], [b.id, h.chan]) && cungDat(x.id) && u(x.id) >= 3 && u(x.id) < 6);
    if (l) this.vuaDo[l.id] = b.luc;
    return thay(l ? Number(l.thongSo[h.hoi === 'am' ? 'doAm' : 'nhietDo']) : null, `${this.ten(b.id)} không đọc được DHT22`, `Chương trình đọc DHT22 ở chân ${h.chan}, nhưng không có cảm biến nào nối chân SDA vào đó và có đủ điện.`);
  }

  private async datMuc(b: Bo, chan: string, muc: number, hz?: number) {
    const cu = this.gpio[b.id][chan];
    if (cu?.ra && cu.muc === muc && cu.hz === hz) return;
    await this.tienTu(b.luc, true);
    // Đang phát tiếng mà chỉ đổi nốt thì mạch không đổi, không cần tính lại
    if (!(cu?.ra && cu.muc === muc && cu.hz && hz && hz > 400 && cu.hz > 400)) this.ban_doi = true;
    this.gpio = { ...this.gpio, [b.id]: { ...this.gpio[b.id], [chan]: { ra: true, muc, ...(hz && { hz }) } } };
  }
  /** Đặt chân theo tiếng tone() đang phát ở thời điểm này */
  private async xemTieng(b: Bo, t: number) {
    if (!b.tieng.length || !b.may) return;
    const x = b.tieng.find((y) => t >= y.tu && t < y.den), chan = b.tieng[b.tieng.length - 1].chan;
    if (!x && b.tieng.some((y) => y.tu > t)) return;
    await this.datMuc(b, chan, x?.hz ? 0.5 : 0, x?.hz || undefined);
    if (!x || !x.hz) b.tieng = b.tieng.filter((y) => y.den > t && y.hz);
  }
  /** Tần số từng còi đang kêu, 0 là im */
  coi: Record<string, number> = {};
  /** Chân đã đo thấy có xung tới còi, để nốt sau kêu ngay không chờ tính lại mạch */
  private coiNoi: Record<string, string> = {};
  private coiCho: Record<string, number> = {};
  private xemCoi() {
    for (const l of this.ban.linhKien) {
      if (l.loai !== 'coi') continue;
      const m = this.mach.mang, s = this.kq.lk[l.id], chuDong = l.thongSo.kieu === 'chu-dong';
      const doi = (c: string) => this.kq.apMax[`${l.id}/${c}`] - this.kq.apMin[`${l.id}/${c}`], bien = Math.abs(doi('duong') - doi('am'));
      const noi = (b: Bo, c: string) => m.cungDiem([b.id, c], [l.id, 'duong']) || m.cungDiem([b.id, c], [l.id, 'am']);
      const nhanh = this.bo.flatMap((b) => Object.entries(this.gpio[b.id] ?? {}).flatMap(([c, g]) => (g.ra && g.muc > 0 && g.muc < 1 ? [{ khoa: `${b.id}/${c}`, hz: g.hz ?? hzPwm(b.loai, c), noi: noi(b, c) }] : [])));
      const x = nhanh.find((y) => y.noi) ?? (nhanh.length === 1 ? nhanh[0] : undefined);
      if (!this.ban_doi && x) { if (bien > 1.5) this.coiNoi[l.id] = x.khoa; else delete this.coiNoi[l.id]; }
      let hz = x && this.coiNoi[l.id] === x.khoa ? x.hz : 0;
      // Chương trình tự bật tắt chân bằng digitalWrite thật nhanh
      if (!x && !chuDong) for (const b of this.bo) for (const [c, y] of Object.entries(b.xung)) if (y.ky && y.ky < 50 && this.thoiGian - y.len < 60 && noi(b, c)) hz = Math.round(1000 / y.ky);
      if (!hz && !x && chuDong && s.u >= COI.uKeu) hz = COI.hz;
      if (hz < 20 || hz > 20_000) hz = 0;
      this.coiCho[l.id] = !chuDong && !hz && !x && Math.abs(s.u) > 2 ? (this.coiCho[l.id] ?? this.thoiGian) : NaN;
      if (Number.isNaN(this.coiCho[l.id])) delete this.coiCho[l.id];
      const bao: ThongDiep | null = this.thoiGian - (this.coiCho[l.id] ?? Infinity) > 300 ? { muc: 'canh-bao', lk: l.id, tieuDe: `${l.ten} có điện mà không kêu`, chiTiet: 'Còi thụ động chỉ kêu khi chân bật tắt thật nhanh. Hãy dùng khối “còi phát nốt” hoặc lệnh tone(). Nếu muốn cứ có điện là kêu, hãy chọn loại chủ động ở phần Thông số.' } : null;
      if (!!bao !== !!this.baoServo[l.id]) { this.baoServo[l.id] = bao; this.soat(); this.lan++; }
      if (this.coi[l.id] !== hz) { this.coi = { ...this.coi, [l.id]: hz }; this.lan++; }
    }
  }

  /** Thời điểm chân vừa bị chương trình đổi mức, để ngắt biết đúng lúc xảy ra */
  private lucCanh: number | null = null;
  private mucChan = (b: Bo, c: string) => this.kq.ap[`${b.id}/${c}`] - this.kq.ap[`${b.id}/GND1`] > VI_DIEU_KHIEN[b.loai].ap / 2;
  /** Sau mỗi lần tính mạch: chân nào vừa đổi mức đúng kiểu thì ngắt của nó phải chạy */
  private xetNgat(luc = this.lucCanh ?? this.thoiGian) {
    for (const b of this.bo) for (const [c, n] of Object.entries(b.ngat)) {
      const muc = this.mucChan(b, c);
      if (muc !== n.muc && (n.kieu === 'doi' || n.kieu === (muc ? 'len' : 'xuong'))) {
        // Đang khóa ngắt thì bo thật chỉ nhớ được một lần cho mỗi chân
        if (!(b.khoaNgat && b.choNgat.some((x) => x.chan === c)) && b.choNgat.length < 500) b.choNgat.push({ chan: c, luc, muc });
      }
      n.muc = muc;
    }
  }
  /** Chạy các hàm ngắt đang chờ, chen vào giữa chương trình chính. Trả về số câu lệnh đã chạy */
  private async xuLyNgat(b: Bo): Promise<number> {
    if (!b.may || b.trongNgat || b.khoaNgat) return 0;
    let dem = 0;
    const viec = b.choNgat.splice(0);
    for (const [c, n] of Object.entries(b.ngat)) if ((n.kieu === 'thap' && !n.muc) || (n.kieu === 'cao' && n.muc)) viec.push({ chan: c, luc: Math.min(b.luc, this.thoiGian), muc: n.muc });
    for (const v of viec) {
      const n = b.ngat[v.chan]; if (!n || !b.may) continue;
      const luc = b.luc, tra = b.tra; b.trongNgat = v; b.luc = v.luc;
      const g = n.ham();
      for (let k = 0, x = 0 as any; b.may; ) {
        const l = this.buocMa(b, g, x); if (!l) break;
        dem++;
        if (++k > 20_000) { this.dungBo(b, 'Hàm ngắt chạy mãi không xong, nên chương trình chính bị đứng. Hãy bỏ vòng lặp dài trong hàm ngắt.'); break; }
        x = 'nhip' in l ? 0 : await this.lamLenh(b, l);
      }
      b.trongNgat = null; b.tra = tra; b.luc = Math.max(luc, b.luc);
    }
    return dem;
  }
  private dungBo(b: Bo, vi: string) { b.hong = vi; b.may = null; this.gpio = { ...this.gpio, [b.id]: {} }; this.ban_doi = true; }
  /** Lấy câu lệnh kế tiếp. Chương trình lỗi hoặc đã hết thì trả về null */
  private buocMa(b: Bo, g: Generator<Lenh, unknown, any>, tra: any): Lenh | null {
    try { const r = g.next(tra); return r.done ? null : r.value; } catch (e) { this.dungBo(b, e instanceof LoiMa ? `Dòng ${e.dong}: ${e.message}` : (e as Error).message); return null; }
  }

  private async chayBo(b: Bo) {
    const toiDa = b.ma !== null ? TOI_DA_CAU : TOI_DA_LENH;
    for (let dem = 0; b.may && b.luc <= this.thoiGian; ) {
      dem += await this.xuLyNgat(b);
      if (!b.may) return;
      const l = this.buocMa(b, b.may, b.tra);
      if (!l) return;
      if ('nhip' in l) { if (++dem > toiDa) { b.luc = this.thoiGian + 0.001; return; } continue; }
      if ('hoi' in l && this.ban_doi) dem += 30;
      const r = await this.lamLenh(b, l);
      if ('hoi' in l) b.tra = r;
    }
  }
  /** Làm một câu lệnh của chương trình; câu hỏi thì trả về câu trả lời */
  private async lamLenh(b: Bo, l: Exclude<Lenh, { nhip: true }>): Promise<any> {
      if ('cho' in l) b.luc += l.cho;
      else if ('khoaNgat' in l) b.khoaNgat = l.khoaNgat;
      else if ('ngat' in l) {
        if (!l.kieu) { delete b.ngat[l.ngat]; b.choNgat = b.choNgat.filter((x) => x.chan !== l.ngat); }
        else { if (this.ban_doi) await this.giai(); b.ngat[l.ngat] = { kieu: l.kieu, ham: l.ham!, muc: this.mucChan(b, l.ngat) }; }
      }
      else if ('in' in l && l.cong === 'bt') b.song.guiBt(l.in, b.luc);
      else if ('in' in l && l.noi) this.inTiep(b, l.in);
      else if ('in' in l) this.manHinh = [...this.manHinh.slice(-99), { bo: this.ten(b.id), chu: l.in }];
      else if ('ghi' in l) {
        const cu = this.gpio[b.id][l.ghi];
        if (l.muc === 1 && !(cu?.ra && cu.muc === 1)) b.xung[l.ghi] = { len: b.luc, xuong: 1e18, ...(b.xung[l.ghi] && { ky: b.luc - b.xung[l.ghi].len }) };
        else if (l.muc === 0 && b.xung[l.ghi]?.xuong === 1e18) b.xung[l.ghi].xuong = b.luc;
        b.tieng = b.tieng.filter((x) => x.chan !== l.ghi);
        await this.datMuc(b, l.ghi, l.muc, l.hz);
        // Chân này nối thẳng tới một chân đang chờ ngắt: tính mạch ngay để không sót xung ngắn
        if (this.ban_doi && this.bo.some((x) => Object.keys(x.ngat).some((c) => this.mach.mang.cungDiem([x.id, c], [b.id, l.ghi])))) { this.lucCanh = b.luc; await this.giai(); this.lucCanh = null; }
      } else if ('tone' in l) {
        const cuoi = b.tieng[b.tieng.length - 1], tu = l.noi && l.hz && cuoi && cuoi.den < 1e17 ? Math.max(b.luc, cuoi.den) : b.luc;
        b.tieng = [...(l.noi && l.hz ? b.tieng.filter((x) => x.den > b.luc).map((x) => ({ ...x, den: Math.min(x.den, tu) })) : []), { chan: l.tone, hz: l.hz, tu, den: l.ms ? tu + l.ms : 1e18 }];
        await this.xemTieng(b, b.luc);
      } else if ('cheDo' in l) {
        await this.tienTu(b.luc, true);
        this.gpio = { ...this.gpio, [b.id]: { ...this.gpio[b.id], [l.cheDo]: l.kieu === 'ra' ? { ra: true, muc: l.muc } : { ra: false, keoLen: l.kieu === 'keo', keoXuong: l.kieu === 'keo-xuong' } } }; this.ban_doi = true;
      } else return this.dap(b, l);
  }
  /** Cho thời gian mô phỏng trôi thêm `ms` mili giây. */
  async buoc(ms: number) {
    if (!this.kq) await this.giai();
    this.thoiGian += ms;
    this.troi(ms / 1000);
    const cu = this.baoCamBien.size, giu = this.giuLoi.size;
    for (const [k, x] of this.giuLoi) if (this.thoiGian - x.luc > 1500 && this.lanTinh > x.luc) this.giuLoi.delete(k);
    for (const b of this.bo) { await this.chayBo(b); await this.xemTieng(b, this.thoiGian); }
    this.xemSong(); this.xemLcd(); this.xemCoi(); this.xemTieuThu();
    await this.tienTu(this.thoiGian);
    if (this.ban_doi && this.thoiGian - this.lanTinh >= NGHI_TINH) await this.giai();
    else if (cu !== this.baoCamBien.size || giu !== this.giuLoi.size) { this.soat(); this.lan++; }
    for (const b of this.bo) if (await this.xuLyNgat(b) && this.ban_doi) await this.giai();
  }
}
