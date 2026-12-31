import { create } from 'zustand';
import { datAm, moAm } from './am-thanh';
import type { Cong } from './khoi-lenh/thong-dich';
import { MayChay, type TrangThaiPir } from './tinh-toan/chay';
import { tenNot } from './tinh-toan/coi';
import type { ThongDiep } from './tinh-toan/kiem-tra';
import type { SongHien } from './tinh-toan/song';
import { VI_DIEU_KHIEN, type BoTinh, type KetQua } from './tinh-toan/mach';
import { vietDo } from './tinh-toan/so-do';
import { timLinhKien } from './linh-kien/danh-muc';
import { dungKho, thanhBan, type DauDay } from './trang-thai';
import type { BanThietKe } from './kieu';

interface May {
  trangThai: 'dung' | 'nap' | 'chay' | 'tam-dung';
  kq: KetQua | null;
  bao: ThongDiep[];
  manHinh: MayChay['manHinh'];
  pir: Record<string, TrangThaiPir>;
  servo: MayChay['servo'];
  lcd: MayChay['lcd'];
  /** Tần số từng còi đang kêu */
  coi: MayChay['coi'];
  /** Còi bị người dùng tắt tiếng ở loa */
  im: Record<string, boolean>;
  doThi: MayChay['doThi'];
  song: SongHien[];
  /** Lý do không chạy được, để hiện cho người dùng */
  loi: string;
}
export const dungMay = create<May>(() => ({ trangThai: 'dung', kq: null, bao: [], manHinh: [], pir: {}, servo: {}, lcd: {}, coi: {}, im: {}, doThi: {}, song: [], loi: '' }));

let boTinh: Promise<BoTinh> | null = null;
/** Bộ tính chỉ được tải khi bấm Chạy lần đầu, sau đó giữ lại để dùng tiếp. */
function layBoTinh(): Promise<BoTinh> {
  return (boTinh ??= new Promise<BoTinh>((xong, hong) => {
    const tho = new Worker(new URL('./tinh-toan/tho-tinh.ts', import.meta.url), { type: 'module' });
    const cho = new Map<number, { xong(k: Record<string, number>): void; hong(e: Error): void }>();
    let so = 0;
    const vo = (e: string) => { hong(new Error(e)); cho.forEach((c) => c.hong(new Error(e))); cho.clear(); tho.terminate(); boTinh = null; };
    tho.onerror = (e) => vo(e.message || 'Không mở được bộ tính');
    tho.onmessage = ({ data }) => {
      if (data.hong) return vo(data.hong);
      if (data.sanSang) return xong((moTa) => new Promise((x, h) => { cho.set(++so, { xong: x, hong: h }); tho.postMessage({ so, moTa }); }));
      const c = cho.get(data.so); cho.delete(data.so);
      if (data.loi) c?.hong(new Error(data.loi)); else c?.xong(data.kq);
    };
  }));
}

let may: MayChay | null = null;
let luot = 0;
/** Chạy một bài mạch riêng, không phải bài đang mở ở phòng Điện tử. Phòng Robot dùng cách này nên bài mạch không bị khóa, không bị đổi. */
export interface ChayRieng {
  ban: BanThietKe;
  /** Góc ban đầu của từng servo, để chạy là đi tiếp từ góc đang đứng */
  goc: Record<string, number>;
  /** Gọi sau mỗi nhịp. `giay` là thời gian vừa trôi trong mô phỏng. */
  nhip(m: MayChay, giay: number): void;
  /** Tốc độ so với thời gian thật: 1 là đúng giờ, nhỏ hơn là quay chậm */
  heSo(): number;
}
let rieng: ChayRieng | null = null, tam = false, chayTiep: (() => void) | null = null;
const banHienTai = () => { const { nut, day } = dungKho.getState(); return thanhBan(nut, day); };

export function dung(loi = '') {
  luot++; may?.tat(); may = null; rieng = null; tam = false; chayTiep = null; datAm({});
  if (dungKho.getState().khoa) dungKho.setState({ khoa: false });
  dungMay.setState({ trangThai: 'dung', kq: null, bao: [], song: [], loi, ...(loi ? {} : { manHinh: [] }) });
}

/** Phát ra loa những còi đang kêu mà không bị tắt tiếng */
const phatLoa = () => { const { coi, im, trangThai } = dungMay.getState(); datAm(trangThai === 'chay' ? Object.fromEntries(Object.entries(coi).filter(([id]) => !im[id])) : {}); };
export const tatTieng = (id: string) => { dungMay.setState((s) => ({ im: { ...s.im, [id]: !s.im[id] } })); phatLoa(); };

/** Tạm dừng: mọi thứ đứng yên ở mức đang có, bấm Tiếp tục thì đi tiếp từ đúng chỗ đó. */
export function tamDung() { if (dungMay.getState().trangThai !== 'chay') return; tam = true; datAm({}); dungMay.setState({ trangThai: 'tam-dung' }); }
export function tiepTuc() { if (!tam) return; tam = false; dungMay.setState({ trangThai: 'chay' }); phatLoa(); const f = chayTiep; chayTiep = null; f?.(); }

export async function chay(r?: ChayRieng) {
  if (dungMay.getState().trangThai !== 'dung') dung();
  if ((r ? r.ban.linhKien : dungKho.getState().nut.map((n) => n.data)).some((l) => l.loai === 'coi')) moAm();
  const cua = ++luot; rieng = r ?? null;
  if (!r) { dungKho.getState().huyNoi(); dungKho.setState({ khoa: true }); }
  dungMay.setState({ trangThai: 'nap', kq: null, bao: [], manHinh: [], loi: '' });
  let tinh: BoTinh;
  try { tinh = await layBoTinh(); } catch { if (cua === luot) dung('Chưa mở được bộ tính mạch. Lần đầu cần có mạng để tải khoảng 2,5 MB. Hãy kiểm tra mạng rồi bấm Chạy lại.'); return; }
  if (cua !== luot) return;
  const m = (may = new MayChay(r ? r.ban : banHienTai(), tinh));
  if (r) for (const id in r.goc) m.servo[id] = { goc: r.goc[id], viec: 'cho' };
  let truoc = performance.now(), lan = -1, dong = m.manHinh;
  const nhip = async () => {
    if (cua !== luot) return;
    const nay = performance.now(), dt = Math.min(100, nay - truoc) * (r ? r.heSo() : 1);
    truoc = nay;
    try { await m.buoc(dt); } catch { if (cua === luot) dung('Bộ tính không giải được mạch này. Hãy kiểm tra xem có hai nguồn hoặc hai chân xuất nối thẳng vào nhau không.'); return; }
    if (cua !== luot) return;
    if (r) { r.nhip(m, dt / 1000); if (cua !== luot) return; }
    if (m.lan !== lan || m.manHinh !== dong) { lan = m.lan; dong = m.manHinh; dungMay.setState({ trangThai: tam ? 'tam-dung' : 'chay', kq: m.kq, bao: m.bao, manHinh: m.manHinh, pir: m.pir, servo: m.servo, lcd: m.lcd, coi: m.coi, doThi: m.doThi, song: m.song });
      phatLoa();
      // Cầu chì đứt thì ghi vào bài, để dừng rồi chạy lại vẫn đứt cho tới khi thay mới
      const { nut, chinhNhanh } = dungKho.getState();
      if (!r) for (const n of nut) if (n.data.loai === 'cau-chi' && n.data.thongSo.trangThai !== 'dut' && m.kq.bat[n.id]) chinhNhanh(n.id, { trangThai: 'dut' });
    }
    if (tam) { chayTiep = () => { truoc = performance.now(); requestAnimationFrame(() => void nhip()); }; return; }
    requestAnimationFrame(() => void nhip());
  };
  await nhip();
}

// Gạt công tắc hoặc đổi thông số khi đang chạy thì tính lại ngay; mở bài khác thì dừng
dungKho.subscribe((s, cu) => {
  if (rieng || dungMay.getState().trangThai === 'dung') return;
  if (s.id !== cu.id) dung();
  else if (s.nut !== cu.nut && s.nut.some((n, i) => n.data !== cu.nut[i]?.data)) may?.doiBan(banHienTai());
});

export const guiChu = (id: string, cong: Cong, chu: string) => may?.guiChu(id, cong, chu);
/** Điện thoại ảo mở một trang web do ESP32 ảo phục vụ */
export const moTrang: MayChay['mo'] = async (...a) => { if (!may) throw new Error('Mô phỏng đã dừng.'); return may.mo(...a); };
export const noiBt = (id: string, noi: boolean) => may?.noiBt(id, noi);
export const giuNut = (id: string, giu: boolean) => may?.giuNut(id, giu);

/** Bấm vào một chân: khi dừng thì nối dây, khi chạy thì đo điện áp. */
export function bamChan(d: DauDay) {
  const { kq } = dungMay.getState(), kho = dungKho.getState();
  if (!kho.khoa) return kho.bamChan(d);
  const n = kho.nut.find((x) => x.id === d.lk);
  if (!kq || !n) return;
  const p = timLinhKien(n.data.loai)!.chan.find((x) => x.id === d.chan)!;
  kho.bao(`${n.data.ten}, ${p.ten}: ${vietDo(kq.ap[`${d.lk}/${d.chan}`], 'V')} so với cực âm`);
}

/** Thứ cần vẽ lên một linh kiện khi đang chạy. */
export interface HienThi { chu: string; muc?: ThongDiep['muc']; thuocTinh?: Record<string, unknown>; quay?: number; hut?: boolean; /** Số hiện trên mặt đồng hồ đo */ so?: string }
export function hienThi(id: string, loai: string, ts: Record<string, string | number>, { kq, bao, pir, servo, lcd, coi, im }: May): HienThi | null {
  if (!kq) return null;
  const s = kq.lk[id], xau = bao.filter((b) => b.lk === id && b.muc !== 'goi-y')[0]?.muc;
  const h: HienThi = { chu: '', ...(xau && { muc: xau }) };
  const ap = (c: string) => kq.ap[`${id}/${c}`] ?? 0;
  if (s) h.chu = vietDo(Math.abs(s.i) < 1e-6 ? 0 : s.i, 'A');
  const coDien = s && Math.abs(s.u) > 2.9;
  switch (loai) {
    case 'led': { const sang = s.i > 5e-4; h.thuocTinh = { value: sang, brightness: sang ? Math.round(Math.min(1, 0.25 + 0.75 * Math.sqrt(s.i / 0.02)) * 50) / 50 : 0 }; break; }
    case 'tu-dien': { const v = s.i / (Number(ts.giaTri) * 1e-6); h.chu = vietDo(s.u, 'V') + (Math.abs(v) < 0.01 ? '' : v * s.u > 0 ? ', đang nạp' : ', đang xả'); break; }
    case 'von-ke': h.so = vietDo(s.u, 'V'); h.chu = ''; break;
    case 'ampe-ke': h.so = vietDo(Math.abs(s.i) < 1e-6 ? 0 : s.i, 'A'); h.chu = ''; break;
    case 'dong-co-dc': { const v = Math.round((s.u / Number(ts.dienAp)) * 100); h.quay = Math.abs(v) < 5 ? 0 : v; h.chu = h.quay ? `${Math.abs(v)}% tốc độ, khoảng ${Math.round((Math.abs(s.u) / Number(ts.dienAp)) * Number(ts.rpm ?? 290))} vòng/phút${v < 0 ? ', quay ngược' : ''}` : 'đứng yên'; break; }
    case 'relay': h.hut = kq.bat[id]; h.chu = h.hut ? 'đang hút' : 'đang nhả'; break;
    case 'arduino-uno': h.thuocTinh = { ledPower: kq.bat[id], led13: ap('D13') - ap('GND1') > 1.5 }; h.chu = kq.bat[id] ? `có điện, ${vietDo(s.i, 'A')}` : 'chưa có điện'; break;
    case 'esp32': h.thuocTinh = { ledPower: kq.bat[id], led1: ap('D2') - ap('GND1') > 1.2 }; h.chu = kq.bat[id] ? `có điện, ${vietDo(s.i, 'A')}` : 'chưa có điện'; break;
    case 'cam-bien-sang': h.thuocTinh = { ledPower: coDien, ledDO: coDien && kq.bat[id] }; h.chu = `${ts.anhSang} lux`; break;
    case 'on-ap': h.chu = `ra ${vietDo(s.u, 'V')}`; break;
    case 'cau-chi': if (ts.trangThai === 'dut' || kq.bat[id]) h.chu = 'đã đứt, bấm để thay'; break;
    case 'cam-bien-chuyen-dong': {
      const p = pir[id], con = `còn ${p?.con} giây`;
      h.chu = { 'khong-dien': 'chưa đủ điện', 'on-dinh': `đang ổn định, ${con}`, cho: 'không có ai, bấm để thử', bao: 'có người đi qua', giu: `đang giữ tín hiệu, ${con}`, nghi: `đang nghỉ, ${con}` }[p?.viec ?? 'khong-dien'];
      break;
    }
    case 'man-hinh-lcd': { const x = lcd[id]; if (x) h.thuocTinh = { characters: x.o, backlight: x.den, cg: x.cg, cursor: !!x.tro?.gach, blink: !!x.tro?.nhay, cursorX: x.tro?.x ?? 0, cursorY: x.tro?.y ?? 0 }; h.chu = x?.viec === 'khong-dien' ? 'chưa đủ điện' : x?.viec === 'cho' ? 'có điện, chưa nhận lệnh' : h.chu; break; }
    case 'coi': { const hz = coi[id] ?? 0, ten = tenNot(hz); h.thuocTinh = { hasSignal: hz > 0 }; h.chu = (hz ? `kêu ${Math.round(hz)} Hz${ten && ` (${ten})`}` : 'im lặng') + (im[id] ? ', đã tắt loa' : ''); break; }
    case 'servo': { const s = servo[id] ?? { goc: 0, viec: 'cho' }, goc = Math.round(s.goc); h.thuocTinh = { angle: goc }; h.chu = s.viec === 'khong-dien' ? 'chưa đủ điện' : `${goc}°${{ cho: ', chưa có lệnh', quay: ', đang quay', giu: '' }[s.viec]}`; break; }
    case 'cam-bien-nhiet': h.chu = `${ts.nhietDo} °C, ${ts.doAm}%`; break;
    case 'cam-bien-khoang-cach': h.chu = `${ts.khoangCach} cm`; break;
  }
  h.chu = h.chu.replace(/(\d)\.(\d)/g, '$1,$2');
  return h;
}
export const laViDieuKhien = (loai: string) => loai in VI_DIEU_KHIEN;
