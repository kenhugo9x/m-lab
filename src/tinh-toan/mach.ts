import type { BanThietKe } from '../kieu';
import { timLinhKien } from '../linh-kien/danh-muc';
import { COI } from './coi';
import { moiNoi, taoMangNoi } from './mang-noi';

/** Bộ tính nhận một bản mô tả mạch kiểu SPICE, trả về điện áp từng điểm v(...) và dòng qua nguồn i(...). */
export type BoTinh = (moTa: string) => Promise<Record<string, number>>;

/** Chân vi điều khiển: xuất ra với mức 0–1 (phần thời gian bật), hoặc đọc vào. */
export type CheChan = { ra: true; muc: number; /** Tần số bật tắt, khi chương trình có đặt rõ (servo, còi) */ hz?: number } | { ra: false; keoLen: boolean; keoXuong?: boolean };
export interface DauVao {
  /** Nút nhấn đang được giữ */
  nhan: Record<string, boolean>;
  gpio: Record<string, Record<string, CheChan>>;
  /** Cảm biến khoảng cách đang phát xung ở chân ECHO */
  echo?: Record<string, boolean>;
  /** Dòng tự tiêu thụ lúc này (A) của bo mạch, cảm biến, theo việc đang làm; với còi thụ động là tần số (Hz). Bỏ trống thì lấy mức nghỉ. */
  tieuThu?: Record<string, number>;
  /** Tụ điện trong một bước thời gian: nguồn `vb` nối tiếp điện trở `r`. Bỏ trống thì tính như tụ đã nạp đầy. */
  tu?: Record<string, { vb: number; r: number }>;
}
export interface SoDo { u: number; i: number; p: number; iMax: number; /** Dòng hiệu dụng: dòng đều tạo ra cùng lượng nhiệt */ iHd: number }
export interface KetQua {
  lk: Record<string, SoDo>;
  /** Điện áp từng chân, khóa "mã linh kiện/chân", so với cực âm của cụm mạch */
  ap: Record<string, number>;
  /** Điện áp cao nhất/thấp nhất trong một chu kỳ bật tắt nhanh */
  apMax: Record<string, number>;
  apMin: Record<string, number>;
  /** Trạng thái: relay hút, mạch có điện, cầu H bật... */
  bat: Record<string, boolean>;
  dong: Record<string, number>;
  daoDong: boolean;
  /** Chân đọc không có gì giữ mức điện, khóa "mã linh kiện/chân" */
  tha: string[];
}

/** Bộ nhớ trạng thái giữa các lần tính (relay có độ trễ giữa mức hút và mức nhả). */
export type BoNho = Record<string, boolean>;

/** Điện trở trong của tụ (Ω). */
export const TRO_TU = 0.2;
const HO = 1e9; // coi như hở mạch
export const LED: Record<string, { vf: number; ten: string }> = {
  red: { vf: 1.95, ten: 'đỏ' }, yellow: { vf: 2.1, ten: 'vàng' }, green: { vf: 2.2, ten: 'xanh lá' }, blue: { vf: 3.1, ten: 'xanh dương' }, white: { vf: 3.1, ten: 'trắng' },
};
const VT = 0.025852;
/** Dòng bão hòa sao cho LED sụt đúng vf ở 20 mA. */
const heSo = (vf: number) => (vf > 2.5 ? 2.6 : 1.7);
const isLed = (vf: number) => 0.02 / Math.exp((vf - 0.02 * 5) / (heSo(vf) * VT));
const MAU = [
  ...Object.entries(LED).map(([m, { vf }]) => `.model LED_${m} D(IS=${isLed(vf).toExponential(4)} N=${heSo(vf)} RS=5)`),
  '.model D1N4007 D(IS=7.03n N=1.81 RS=0.034 BV=1000)',
  '.model D1N4148 D(IS=2.52n N=1.752 RS=0.568 BV=100)',
  '.model D1N5819 D(IS=31.7u N=1.373 RS=0.051 BV=40)',
].join('\n');

/** Dòng tự tiêu thụ (A). Uno: số đo thường gặp của cả bo, lệnh delay() vẫn bắt chip chạy nên không giảm.
 *  ESP32: chip chạy 240 MHz, tắt sóng, cả bo đo được 53–65 mA; khi thu sóng 95–100 mA, phát WiFi 190 mA, phát Bluetooth 130 mA theo bảng dữ liệu, cộng 10 mA cho đèn báo và chip USB.
 *  Servo SG90: giữ yên khoảng 10 mA, đang quay 100–250 mA theo bảng dữ liệu servo 9 g.
 *  LCD 16×2 loại I2C: khoảng 20 mA khi sáng đèn nền (người dùng đo 14–24 mA), khoảng 2 mA khi tắt.
 *  DHT22: nghỉ 40–50 µA, đo 1–1,5 mA. HC-SR04: nghỉ dưới 2 mA, đo 15 mA. */
export const GIU = 200;
export const TIEU_THU = { uno: 0.045, denL: 0.003, esp: 0.06, espThu: 0.11, espPhat: 0.2, espBtPhat: 0.14, dht: 5e-5, dhtDo: 1.5e-3, sr04: 2e-3, sr04Do: 0.015, servo: 0.01, servoQuay: 0.15, lcd: 0.002, lcdDen: 0.02 };
export const VI_DIEU_KHIEN: Record<string, { ap: number; rRa: number; vinBat: number; vinTat: number; ray: [string, number, number][]; iNen: number }> = {
  'arduino-uno': { ap: 5, rRa: 25, vinBat: 7, vinTat: 6, ray: [['5V', 5, 0.1], ['3V3', 3.3, 0.5]], iNen: TIEU_THU.uno },
  esp32: { ap: 3.3, rRa: 30, vinBat: 4.5, vinTat: 4, ray: [['3V3', 3.3, 0.2]], iNen: TIEU_THU.esp },
};
/** Nguồn điện: nội trở (Ω) và dòng nên cấp tối đa (A) khi thông số không ghi. */
export const NGUON: Record<string, { r: number; max: number }> = {
  'pin-1v5': { r: 0.3, max: 1 }, 'pin-3v7': { r: 0.05, max: 3 }, 'pin-9v': { r: 1.5, max: 0.5 }, 'nguon-5v': { r: 0.05, max: 2 },
  'nguon-12v': { r: 0.03, max: 7 }, 'bo-doi-nguon': { r: 0.05, max: 1 }, 'nguon-dc': { r: 0.01, max: 2 },
};
/** Ổn áp: phần điện áp tối thiểu phải mất đi, và điện áp vào tối đa. */
export const ON_AP: Record<string, { sut: number; vaoMax: number; ten: string }> = { '5': { sut: 2, vaoMax: 35, ten: '7805' }, '3.3': { sut: 1.2, vaoMax: 15, ten: 'AMS1117' } };
/** Cầu chì ống 5×20 mm loại đứt nhanh: [số lần so với mức ghi, giây cho tới khi đứt]. Từ 2,75 lần trở lên lấy khoảng giữa
 *  của giới hạn trong bảng nhà sản xuất (1,5 lần: trên 60 phút; 2,1 lần: dưới 30 phút; 2,75: 10 ms–2 s; 4: 3–300 ms; 10: dưới 20 ms). */
const DUT: [number, number][] = [[1.5, 3600], [2.1, 60], [2.75, 0.14], [4, 0.03], [10, 0.005]];
/** Số giây cầu chì chịu được dòng gấp `lan` lần mức ghi. */
export function giayDut(lan: number) {
  if (lan <= DUT[0][0]) return Infinity;
  const i = DUT.findIndex(([x]) => lan <= x);
  if (i < 0) return DUT[DUT.length - 1][1];
  const [[x0, y0], [x1, y1]] = [DUT[i - 1], DUT[i]];
  return y0 * (y1 / y0) ** (Math.log(lan / x0) / Math.log(x1 / x0));
}
/** Từ mức này cầu chì đứt trong chớp mắt, coi như ngay lập tức. */
const DUT_NGAY = 10;
/** Điện trở trong của đồng hồ đo (Ω). */
export const DONG_HO = { von: 1e7, ampe: 0.05 };
export const RELAY = { r: 70, hut: 3.75, nha: 0.5 };
const quangTro = (lux: number) => 50_000 * (lux / 10) ** -0.7;

/** Nhóm chân có liên hệ điện với nhau bên trong linh kiện. */
const nhomChan = (loai: string): string[][] =>
  loai === 'relay' ? [['cuon1', 'cuon2'], ['no', 'com', 'nc']] : loai === 'breadboard' || loai === 'dau-noi' ? [] : [timLinhKien(loai)!.chan.map((c) => c.id)];
const DIEM_CHUAN: [string, string][] = [['arduino-uno', 'GND1'], ['esp32', 'GND1'], ...Object.keys(NGUON).map((l): [string, string] => [l, 'am'])];

export function chuanBi(ban: BanThietKe) {
  const mang = taoMangNoi(ban);
  const so = new Map<string, number>();
  const coDay = new Set(moiNoi(ban).flatMap(([a, b]) => [mang.diem(...a), mang.diem(...b)]));
  // Gom thành từng cụm mạch rời, mỗi cụm chọn một điểm chuẩn 0 V
  const cha = new Map<string, string>();
  const goc = (k: string): string => { while (cha.has(k)) k = cha.get(k)!; return k; };
  for (const l of ban.linhKien) for (const n of nhomChan(l.loai)) {
    const g0 = mang.diem(l.id, n[0]);
    for (const c of n.slice(1)) { const [a, b] = [goc(g0), goc(mang.diem(l.id, c))]; if (a !== b) cha.set(a, b); }
  }
  const chuan = new Map<string, string>();
  for (const [loai, chan] of DIEM_CHUAN) for (const l of ban.linhKien) if (l.loai === loai) { const d = mang.diem(l.id, chan); if (!chuan.has(goc(d))) chuan.set(goc(d), d); }
  const dat = new Set(chuan.values());
  const nut = (lk: string, chan: string) => {
    const d = mang.diem(lk, chan);
    if (dat.has(d)) return '0';
    if (!so.has(d)) so.set(d, so.size + 1);
    return `n${so.get(d)}`;
  };
  return { ban, mang, nut, so, coDay: (lk: string, chan: string) => coDay.has(mang.diem(lk, chan)) };
}
type Mach = ReturnType<typeof chuanBi>;

const daDut = (l: BanThietKe['linhKien'][number], nho: BoNho) => l.thongSo.trangThai === 'dut' || !!nho[l.id];

function vietMach(m: Mach, vao: DauVao, nho: BoNho, nguong: number, roLen = false) {
  const d: string[] = [];
  m.ban.linhKien.forEach((l, k) => {
    const n = (c: string) => m.nut(l.id, c);
    const t = l.thongSo;
    const R = (ten: string, a: string, b: string, r: number) => d.push(`R${ten}_${k} ${a} ${b} ${Math.max(r, 1e-3)}`);
    const V = (ten: string, a: string, b: string, v: number) => d.push(`V${ten}_${k} ${a} ${b} DC ${v}`);
    if (NGUON[l.loai]) { V('m', `i${k}`, n('am'), Number(t.dienAp)); R('m', `i${k}`, n('duong'), NGUON[l.loai].r); }
    switch (l.loai) {
      case 'on-ap': {
        const vao = n('vao'), gnd = n('gnd'), ra = Number(t.dienAp);
        d.push(`Bm_${k} b${k} 0 V=v(${gnd})+max(0,min(${ra},v(${vao})-v(${gnd})-${ON_AP[String(t.dienAp)].sut}))`);
        V('m', `b${k}`, `i${k}`, 0); R('m', `i${k}`, n('ra'), 0.05); R('q', vao, gnd, 2000);
        // Dòng lấy ra ở OUT đi vào từ IN. Nhánh B ở trên nối về điểm 0, nên trả lại dòng đó cho GND
        d.push(`Fm_${k} ${vao} 0 Vm_${k} 1`);
        break;
      }
      case 'cau-chi': V('m', n('1'), `i${k}`, 0); R('m', `i${k}`, n('2'), daDut(l, nho) ? HO : 0.05 / Math.max(Number(t.dongMax), 0.05)); break;
      case 'cam-bien-chuyen-dong': V('m', n('vcc'), `i${k}`, 0); R('m', `i${k}`, n('gnd'), 77_000); if (nho[l.id] && nho[`${l.id}/ra`]) { V('o', `o${k}`, n('gnd'), 3.3); d.push(`Fo_${k} i${k} ${n('gnd')} Vo_${k} -1`); R('o', `o${k}`, n('out'), 1000); } else R('o', n('out'), n('gnd'), 1000); break;
      case 'dien-tro': V('m', n('1'), `i${k}`, 0); R('m', `i${k}`, n('2'), Number(t.giaTri)); break;
      case 'von-ke': case 'ampe-ke': V('m', n('duong'), `i${k}`, 0); R('m', `i${k}`, n('am'), l.loai === 'von-ke' ? DONG_HO.von : DONG_HO.ampe); break;
      case 'tu-dien': if (vao.tu?.[l.id]) { V('m', n('duong'), `i${k}`, 0); V('t', `t${k}`, n('am'), vao.tu[l.id].vb); R('m', `i${k}`, `t${k}`, vao.tu[l.id].r); break; }
        d.push(`Cm_${k} ${n('duong')} ${n('am')} ${Number(t.giaTri) * 1e-6}`); break;
      case 'diode': V('m', n('duong'), `i${k}`, 0); d.push(`Dm_${k} i${k} ${n('am')} D${t.ma}`); break;
      case 'led': V('m', n('duong'), `i${k}`, 0); d.push(`Dm_${k} i${k} ${n('am')} LED_${t.mau}`); break;
      case 'cong-tac': V('m', n('1'), `i${k}`, 0); R('m', `i${k}`, n('2'), t.trangThai === 'dong' ? 0.01 : HO); break;
      case 'nut-nhan': V('m', n('1t'), `i${k}`, 0); R('m', `i${k}`, n('2t'), vao.nhan[l.id] ? 0.01 : HO); break;
      case 'dong-co-dc': V('m', n('1'), `i${k}`, 0); R('m', `i${k}`, n('2'), Number(t.dienAp) / (Number(t.dong) / 1000)); break;
      case 'relay': {
        const hut = nho[l.id];
        V('m', n('cuon1'), `i${k}`, 0); R('m', `i${k}`, n('cuon2'), RELAY.r);
        V('c', n('com'), `c${k}`, 0); R('o', `c${k}`, n('no'), hut ? 0.05 : HO); R('d', `c${k}`, n('nc'), hut ? HO : 0.05);
        break;
      }
      case 'arduino-uno': case 'esp32': {
        const v = VI_DIEU_KHIEN[l.loai], gnd = n('GND1'), usb = t.cap !== 'vin', bat = usb || nho[l.id];
        for (const [chan, ap, r] of v.ray) if (bat) { V(`r${chan}`, `r${k}${chan}`, gnd, ap); R(`r${chan}`, `r${k}${chan}`, n(chan), r); }
        if (l.loai === 'esp32' && usb) { V('rVIN', `r${k}vin`, gnd, 4.7); R('rVIN', `r${k}vin`, n('VIN'), 0.3); }
        else if (!usb && bat) { d.push(`Inen_${k} ${n('VIN')} ${gnd} DC ${vao.tieuThu?.[l.id] ?? v.iNen}`); for (const [chan] of v.ray) d.push(`F${chan}_${k} ${n('VIN')} ${gnd} Vr${chan}_${k} -1`); }
        const ray = `r${k}${v.ray[0][0] === '5V' ? '5V' : '3V3'}`;
        for (const c of timLinhKien(l.loai)!.chan) {
          if (c.loai !== 'tin-hieu' || !m.coDay(l.id, c.id)) continue;
          const g = vao.gpio[l.id]?.[c.id];
          V(`g${c.id}`, `g${k}${c.id}`, n(c.id), 0);
          if (bat && g?.ra) R(`g${c.id}`, g.muc > nguong ? ray : gnd, `g${k}${c.id}`, v.rRa);
          else if (bat && g && !g.ra && g.keoLen) R(`g${c.id}`, ray, `g${k}${c.id}`, 35_000);
          else if (bat && g && !g.ra && g.keoXuong) R(`g${c.id}`, `g${k}${c.id}`, gnd, 45_000);
          else R(`g${c.id}`, `g${k}${c.id}`, roLen && bat && g ? ray : gnd, 1e8);
        }
        break;
      }
      case 'cam-bien-nhiet': V('m', n('vcc'), `i${k}`, 0); R('m', `i${k}`, n('gnd'), 5 / (vao.tieuThu?.[l.id] ?? TIEU_THU.dht)); R('s', n('sda'), n('gnd'), 1e8); break;
      case 'cam-bien-khoang-cach': V('m', n('vcc'), `i${k}`, 0); R('m', `i${k}`, n('gnd'), 5 / (vao.tieuThu?.[l.id] ?? TIEU_THU.sr04)); R('t', n('trig'), n('gnd'), 1e8); if (vao.echo?.[l.id]) R('e', n('echo'), `i${k}`, 100); else R('e', n('echo'), n('gnd'), 1000);
        break;
      case 'man-hinh-lcd': V('m', n('vcc'), `i${k}`, 0); R('m', `i${k}`, n('gnd'), 5 / (vao.tieuThu?.[l.id] ?? TIEU_THU.lcdDen)); for (const c of ['sda', 'scl']) R(c, n(c), n('gnd'), 1e8); break;
      case 'coi': V('m', n('duong'), `i${k}`, 0); R('m', `i${k}`, n('am'), t.kieu === 'chu-dong' ? 5 / COI.dong : 1 / (COI.dienDung * Math.max(vao.tieuThu?.[l.id] ?? 0, 50))); break;
      case 'servo': V('m', n('vcc'), `i${k}`, 0); R('m', `i${k}`, n('gnd'), 5 / (vao.tieuThu?.[l.id] ?? TIEU_THU.servo)); R('t', n('lenh'), n('gnd'), 100_000); break;
      case 'cam-bien-sang':
        V('m', n('vcc'), `i${k}`, 0); R('m', `i${k}`, n('gnd'), 6250);
        // Đèn báo nguồn, và đèn báo DO chỉ sáng khi DO xuống thấp
        R('p', `i${k}`, `p${k}`, 1000); d.push(`Dp_${k} p${k} ${n('gnd')} LED_green`); R('b', `i${k}`, `b${k}`, 1000); d.push(`Db_${k} b${k} ${n('do')} LED_green`);
        R('a', `i${k}`, n('ao'), 10_000); R('l', n('ao'), n('gnd'), quangTro(Number(t.anhSang)));
        if (nho[l.id]) R('o', n('do'), n('gnd'), 100); else R('o', `i${k}`, n('do'), 10_000);
        break;
      case 'l298n': {
        const gnd = n('gnd'), bat = nho[l.id];
        V('m', n('12v'), `i${k}`, 0); R('m', `i${k}`, gnd, bat ? 600 : 1e6);
        if (bat) { V('5', `r${k}`, gnd, 5); R('5', `r${k}`, n('5v'), 0.5); d.push(`F5_${k} i${k} ${gnd} V5_${k} -1`); }
        for (const c of ['ena', 'enb', 'in1', 'in2', 'in3', 'in4']) R(c, n(c), gnd, 100_000);
        for (const i of [1, 2, 3, 4]) {
          const out = n(`out${i}`);
          if (!bat || !nho[`${l.id}/${i <= 2 ? 'ena' : 'enb'}`]) { R(`q${i}`, out, gnd, HO); continue; }
          V(`q${i}`, `q${k}${i}`, out, 0);
          if (nho[`${l.id}/in${i}`]) { V(`h${i}`, `i${k}`, `h${k}${i}`, 0.9); R(`h${i}`, `h${k}${i}`, `q${k}${i}`, 0.3); }
          else { V(`h${i}`, `q${k}${i}`, `h${k}${i}`, 0.9); R(`h${i}`, `h${k}${i}`, gnd, 0.3); }
        }
        break;
      }
    }
  });
  // Điện trở rất lớn về điểm chuẩn để chân không nối đâu vẫn có mức xác định
  const ro = [...m.so.values()].map((i) => `Rro_${i} n${i} 0 ${HO}`);
  return ['M-Lab', ...d, ...ro, MAU, '.options gmin=1e-13', '.op', '.end'].join('\n');
}

const LOAI_NHANH = new Set(['cam-bien-sang', 'l298n']);

/** Tính mạch ở trạng thái đã ổn định. Chân bật tắt nhanh (PWM) được tính từng đoạn rồi lấy trung bình theo thời gian. */
export async function giaiMach(m: Mach, vao: DauVao, tinh: BoTinh, nhoCu: BoNho = {}): Promise<{ kq: KetQua; nho: BoNho }> {
  let nho = { ...nhoCu };
  const muc = [...new Set(Object.values(vao.gpio).flatMap((g) => Object.values(g)).flatMap((c) => (c.ra && c.muc > 0 && c.muc < 1 ? [c.muc] : [])))].sort((a, b) => a - b);
  const moc = [0, ...muc, 1];
  let daoDong = false;
  const ap = (r: Record<string, number>, lk: string, c: string) => { const n = m.nut(lk, c); return n === '0' ? 0 : (r[`v(${n})`] ?? 0); };

  const capNhat = (r: Record<string, number>, nhanh: boolean) => {
    const moi = { ...nho };
    for (const l of m.ban.linhKien) {
      if (LOAI_NHANH.has(l.loai) !== nhanh) continue;
      const u = (a: string, b: string) => ap(r, l.id, a) - ap(r, l.id, b);
      // Có tụ thì mạch biến đổi theo thời gian: MayChay quyết định lúc relay hút, nhả (cần vài mili giây)
      if (l.loai === 'relay' && !Object.keys(vao.tu ?? {}).length) { const v = Math.abs(u('cuon1', 'cuon2')); moi[l.id] = nho[l.id] ? v > RELAY.nha : v >= RELAY.hut; }
      if (l.loai === 'cau-chi') moi[l.id] = daDut(l, nho) || Math.abs(r[`i(vm_${m.ban.linhKien.indexOf(l)})`] ?? 0) > DUT_NGAY * Number(l.thongSo.dongMax);
      if (l.loai === 'cam-bien-chuyen-dong') moi[l.id] = u('vcc', 'gnd') >= 4.5;
      const v = VI_DIEU_KHIEN[l.loai];
      if (v && l.thongSo.cap === 'vin') moi[l.id] = u('VIN', 'GND1') >= (nho[l.id] ? v.vinTat : v.vinBat);
      if (l.loai === 'cam-bien-sang') moi[l.id] = u('ao', 'gnd') < u('vcc', 'gnd') / 2 && u('vcc', 'gnd') > 2;
      if (l.loai === 'l298n') {
        moi[l.id] = u('12v', 'gnd') >= (nho[l.id] ? 5.5 : 6);
        for (const c of ['in1', 'in2', 'in3', 'in4']) moi[`${l.id}/${c}`] = u(c, 'gnd') > 2.3;
        // Chân EN bỏ trống nghĩa là cầu nối (jumper) vẫn cắm: luôn bật
        for (const c of ['ena', 'enb']) moi[`${l.id}/${c}`] = !m.coDay(l.id, c) || u(c, 'gnd') > 2.3;
      }
    }
    const doi = Object.keys(moi).some((k) => !!moi[k] !== !!nho[k]);
    nho = moi;
    return doi;
  };

  let doan: { r: Record<string, number>; w: number }[] = [];
  let tb: Record<string, number> = {};
  for (let v = 0; ; v++) {
    doan = [];
    for (let i = 0; i + 1 < moc.length; i++) {
      let r = await tinh(vietMach(m, vao, nho, moc[i]));
      let lan = 0;
      while (capNhat(r, true)) { if (++lan > 8) { daoDong = true; break; } r = await tinh(vietMach(m, vao, nho, moc[i])); }
      doan.push({ r, w: moc[i + 1] - moc[i] });
    }
    tb = {};
    for (const { r, w } of doan) for (const k in r) tb[k] = (tb[k] ?? 0) + r[k] * w;
    if (!capNhat(tb, false)) break;
    if (v > 8) { daoDong = true; break; }
  }

  // Chân đọc bị thả nổi: đổi hướng rò rất nhỏ mà điện áp nhảy theo nghĩa là không có gì giữ mức
  const tha: string[] = [];
  const doc = Object.entries(vao.gpio).flatMap(([lk, g]) => Object.entries(g).flatMap(([c, x]) => (!x.ra && !x.keoLen && !x.keoXuong && m.coDay(lk, c) ? [[lk, c] as const] : [])));
  if (doc.length && !daoDong) {
    const r = await tinh(vietMach(m, vao, nho, moc[0], true));
    for (const [lk, c] of doc) if (Math.abs(ap(r, lk, c) - ap(doan[0].r, lk, c)) > 1) tha.push(`${lk}/${c}`);
  }

  const kq: KetQua = { lk: {}, ap: {}, apMax: {}, apMin: {}, bat: {}, dong: {}, daoDong, tha };
  m.ban.linhKien.forEach((l, k) => {
    for (const c of timLinhKien(l.loai)!.chan) {
      const ds = doan.map((x) => ap(x.r, l.id, c.id)), key = `${l.id}/${c.id}`;
      kq.ap[key] = ap(tb, l.id, c.id); kq.apMax[key] = Math.max(...ds); kq.apMin[key] = Math.min(...ds);
    }
    for (const [ten, chuoi] of Object.entries(tb)) {
      const g = /^i\(v([a-z0-9]+)_(\d+)\)$/.exec(ten);
      if (g && Number(g[2]) === k) kq.dong[`${l.id}/${g[1]}`] = chuoi;
    }
    const cap: Record<string, [string, string]> = { ...Object.fromEntries(Object.keys(NGUON).map((x) => [x, ['duong', 'am'] as [string, string]])), 'on-ap': ['ra', 'gnd'], 'cau-chi': ['1', '2'], 'cam-bien-chuyen-dong': ['vcc', 'gnd'], 'dien-tro': ['1', '2'], 'von-ke': ['duong', 'am'], 'ampe-ke': ['duong', 'am'], 'tu-dien': ['duong', 'am'], diode: ['duong', 'am'], led: ['duong', 'am'], 'cong-tac': ['1', '2'], 'nut-nhan': ['1t', '2t'], 'dong-co-dc': ['1', '2'], relay: ['cuon1', 'cuon2'], 'cam-bien-nhiet': ['vcc', 'gnd'], 'cam-bien-sang': ['vcc', 'gnd'], 'cam-bien-khoang-cach': ['vcc', 'gnd'], l298n: ['12v', 'gnd'], servo: ['vcc', 'gnd'], coi: ['duong', 'am'], 'man-hinh-lcd': ['vcc', 'gnd'] };
    const c = cap[l.loai];
    if (c) {
      const nguon = NGUON[l.loai] ? -1 : 1;
      const s: SoDo = { u: 0, i: 0, p: 0, iMax: 0, iHd: 0 };
      for (const { r, w } of doan) {
        const u = ap(r, l.id, c[0]) - ap(r, l.id, c[1]), i = nguon * (r[`i(vm_${k})`] ?? 0);
        s.u += u * w; s.i += i * w; s.p += u * i * w; s.iHd += i * i * w; if (Math.abs(i) > Math.abs(s.iMax)) s.iMax = i;
      }
      s.iHd = Math.sqrt(s.iHd);
      kq.lk[l.id] = s;
    }
    const v = VI_DIEU_KHIEN[l.loai];
    if (v) {
      // Cả bo: phần tự dùng cộng phần cấp ra các chân. Cắm USB thì tính ở phía USB 5 V
      const usb = l.thongSo.cap !== 'vin', co = usb || nho[l.id], tu = vao.tieuThu?.[l.id] ?? v.iNen, s: SoDo = { u: 0, i: 0, p: 0, iMax: 0, iHd: 0 };
      for (const { r, w } of doan) {
        const u = usb ? 5 : ap(r, l.id, 'VIN') - ap(r, l.id, 'GND1'), i = co ? tu + v.ray.reduce((t, [c]) => t - (r[`i(vr${c.toLowerCase()}_${k})`] ?? 0), 0) - (l.loai === 'esp32' && usb ? (r[`i(vrvin_${k})`] ?? 0) : 0) : 0;
        s.u += u * w; s.i += i * w; s.p += u * i * w; s.iHd += i * i * w; if (Math.abs(i) > Math.abs(s.iMax)) s.iMax = i;
      }
      s.iHd = Math.sqrt(s.iHd); kq.lk[l.id] = s;
    }
    kq.bat[l.id] = VI_DIEU_KHIEN[l.loai] && l.thongSo.cap !== 'vin' ? true : !!nho[l.id];
    if (l.loai === 'l298n') for (const x of ['ena', 'enb']) kq.bat[`${l.id}/${x}`] = !!nho[`${l.id}/${x}`];
  });
  return { kq, nho };
}

/** Điện tích còn trên tụ, tính bằng vôn, khóa là mã linh kiện. */
export type DienTu = Record<string, number>;
const farad = (l: BanThietKe['linhKien'][number]) => Number(l.thongSo.giaTri) * 1e-6;
const dsTu = (m: Mach) => m.ban.linhKien.filter((l) => l.loai === 'tu-dien');
/** Tính mạch tại đúng thời điểm này, tụ giữ nguyên điện áp đang có. */
export const giaiTucThoi = (m: Mach, vao: DauVao, tinh: BoTinh, nho: BoNho, dt: DienTu) =>
  giaiMach(m, { ...vao, tu: Object.fromEntries(dsTu(m).map((l) => [l.id, { vb: dt[l.id] ?? 0, r: TRO_TU }])) }, tinh, nho);
/** Tốc độ đổi điện áp nhanh nhất của các tụ (V mỗi giây). */
export const tocDoTu = (m: Mach, kq: KetQua) => Math.max(0, ...dsTu(m).map((l) => Math.abs(kq.lk[l.id].i) / farad(l)));

const G = 1 - Math.SQRT1_2;
/** Cho tụ nạp hoặc xả trong `h` giây. Phương pháp SDIRK2: chính xác bậc hai và luôn ổn định, kể cả khi tụ nạp nhanh hơn nhiều so với bước tính. */
export async function buocTu(m: Mach, vao: DauVao, tinh: BoTinh, nho: BoNho, dt: DienTu, h: number) {
  const ds = dsTu(m);
  const giai = (vb: DienTu) => giaiMach(m, { ...vao, tu: Object.fromEntries(ds.map((l) => [l.id, { vb: vb[l.id], r: TRO_TU + (G * h) / farad(l) }])) }, tinh, nho);
  const dau = Object.fromEntries(ds.map((l) => [l.id, dt[l.id] ?? 0]));
  const a = (await giai(dau)).kq;
  const giua = Object.fromEntries(ds.map((l) => [l.id, dau[l.id] + (((1 - G) * h) / farad(l)) * a.lk[l.id].i]));
  const b = await giai(giua);
  const moi: DienTu = Object.fromEntries(ds.map((l) => [l.id, giua[l.id] + ((G * h) / farad(l)) * b.kq.lk[l.id].i]));
  // Chân bật tắt nhanh: hai nửa chu kỳ phải được tính với cùng một điện áp trên tụ
  const nhanh = Object.values(vao.gpio).some((g) => Object.values(g).some((c) => c.ra && c.muc > 0 && c.muc < 1));
  return { dt: moi, ...(nhanh ? await giaiTucThoi(m, vao, tinh, b.nho, moi) : b) };
}
