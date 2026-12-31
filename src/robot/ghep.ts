import type { BanThietKe } from '../kieu';
import { SERVO_DU, layLoaiServo } from '../tinh-toan/servo';
import { NGUON, VI_DIEU_KHIEN } from '../tinh-toan/mach';
import { moiNoi } from '../tinh-toan/mang-noi';
import { dsChan } from '../khoi-lenh/chan';
import { chanThongNhau } from '../linh-kien/danh-muc';
import type { MayChay } from '../tinh-toan/chay';
import { dsKhop, LA_SERVO, loaiMach, type KhopDong } from './dieu-khien';
import type { DieuKhien, Mon } from './kieu';

/** Một điều phát hiện khi đối chiếu robot với mạch. `loi` thì không cho chạy. */
export interface Soat { muc: 'loi' | 'canh-bao'; chu: string; khop?: string }
type LK = BanThietKe['linhKien'][number];
/** Khớp có động cơ, cần ghép với một động cơ trong mạch. */
export const khopCanGhep = (mon: Mon[], ten: Record<string, string>) => dsKhop(mon, ten).filter((k) => k.kieu === 'quay' || LA_SERVO(k.dongCo?.loai));
export const loaiCan = (k: KhopDong) => (k.kieu === 'quay' ? 'dong-co-dc' : 'servo');
export const lkGhepDuoc = (ban: BanThietKe, k: KhopDong) => ban.linhKien.filter((l) => l.loai === loaiCan(k));
export const tenLk = (l: Pick<LK, 'ten' | 'loai' | 'thongSo'>) => (l.loai === 'servo' ? `${l.ten} (${layLoaiServo(l.thongSo.loaiServo).ten})` : `${l.ten} (động cơ DC)`);

/** Điện đi qua thông suốt: dây, lỗ breadboard, công tắc, cầu chì, ampe kế. Dùng để xét nối chung GND. */
function mangThong(ban: BanThietKe) {
  const cha = new Map<string, string>(), goc = (k: string): string => { let g = k; while (cha.has(g)) g = cha.get(g)!; return g; }, gop = (a: string, b: string) => { const [x, y] = [goc(a), goc(b)]; if (x !== y) cha.set(x, y); };
  for (const l of ban.linhKien) { for (const n of chanThongNhau(l.loai)) for (const p of n.slice(1)) gop(`${l.id}/${n[0]}`, `${l.id}/${p}`); if (l.loai === 'cong-tac' || l.loai === 'cau-chi') gop(`${l.id}/1`, `${l.id}/2`); if (l.loai === 'ampe-ke') gop(`${l.id}/duong`, `${l.id}/am`); }
  for (const [a, b] of moiNoi(ban)) gop(a.join('/'), b.join('/'));
  return (a: string, b: string) => goc(a) === goc(b);
}
const coDay = (ban: BanThietKe, id: string, c: string) => moiNoi(ban).some((x) => x.some(([l, p]) => l === id && p === c));

/** Bảng ghép có dùng được không. Chỉ xét, không tự ghép và không sửa bài mạch. */
export function xetGhep(mon: Mon[], dk: DieuKhien, ban: BanThietKe | null): Soat[] {
  const kq: Soat[] = [], khop = khopCanGhep(mon, dk.tenKhop), them = (muc: Soat['muc'], chu: string, k?: KhopDong) => kq.push({ muc, chu, ...(k && { khop: k.id }) });
  if (!khop.length) { them('loi', 'Robot chưa có khớp nào do servo hoặc động cơ DC quay.'); return kq; }
  if (!dk.ghep) { them('loi', 'Chưa chọn bài mạch điện để ghép.'); return kq; }
  if (!ban) { them('loi', `Mất kết nối: bài mạch “${dk.ghep.tenBai}” không còn trên máy. Robot vẫn dùng được, hãy chọn bài mạch khác.`); return kq; }
  const daGhep = khop.filter((k) => dk.ghep!.noi[k.id]); if (!daGhep.length) them('loi', 'Chưa ghép động cơ nào. Hãy chọn động cơ trong mạch cho từng khớp.');
  const thong = mangThong(ban), bo = ban.linhKien.filter((l) => VI_DIEU_KHIEN[l.loai]), am = bo.flatMap((b) => ['GND1', 'GND2', 'GND3', 'GND'].map((c) => `${b.id}/${c}`));
  for (const k of khop) {
    const c = dk.ghep.noi[k.id]; if (!c) { them('canh-bao', `${k.ten}: chưa ghép, khớp này sẽ đứng yên.`, k); continue; }
    const l = ban.linhKien.find((x) => x.id === c.lk), trung = khop.find((x) => x.id !== k.id && dk.ghep!.noi[x.id]?.lk === c.lk);
    if (!l) { them('loi', `${k.ten}: ${c.ten} đã bị xóa khỏi bài mạch.`, k); continue; }
    if (trung) them('loi', `${k.ten} và ${trung.ten} cùng ghép với ${l.ten}. Mỗi động cơ trong mạch chỉ ghép với một khớp.`, k);
    if (l.loai !== loaiCan(k)) { them('loi', `${k.ten} cần ${loaiCan(k) === 'servo' ? 'servo' : 'động cơ DC'}, nhưng ${l.ten} là loại khác.`, k); continue; }
    if (l.loai === 'dong-co-dc') { if (!coDay(ban, l.id, '1') || !coDay(ban, l.id, '2')) them('loi', `${l.ten}: chưa nối đủ hai dây.`, k); if (Number(l.thongSo.rpm) !== Number(k.dongCo!.kt.rpm)) them('canh-bao', `${k.ten}: trên robot ghi ${k.dongCo!.kt.rpm} vòng/phút, trong mạch ghi ${l.thongSo.rpm}. Khi chạy, M-Lab lấy số của động cơ trên robot.`, k); continue; }
    const [a, b] = [layLoaiServo(loaiMach(k.dongCo!.loai)).ten, layLoaiServo(l.thongSo.loaiServo).ten]; if (a !== b) them('canh-bao', `${k.ten} khác loại: trên robot là ${a}, trong mạch ${l.ten} là ${b}. Hãy đổi “Loại servo” cho giống nhau, nếu không tốc độ sẽ sai.`, k);
    if (!coDay(ban, l.id, 'vcc')) them('loi', `${l.ten}: thiếu nguồn, dây đỏ chưa nối.`, k);
    if (!coDay(ban, l.id, 'gnd')) them('loi', `${l.ten}: thiếu GND, dây nâu chưa nối.`, k);
    else if (bo.length && !am.some((g) => thong(g, `${l.id}/gnd`))) them('loi', `${l.ten}: thiếu GND chung. Hãy nối GND của bo mạch với cực âm của nguồn cấp cho servo.`, k);
    if (!coDay(ban, l.id, 'lenh')) them('loi', `${l.ten}: chưa nối dây lệnh (dây cam).`, k);
    else { const chan = bo.flatMap((x) => dsChan(x.loai, 'ra').filter((p) => thong(`${x.id}/${p}`, `${l.id}/lenh`))); if (!chan.length) them('loi', `${l.ten}: dây lệnh nối sai chân. Phải nối vào một chân xuất tín hiệu của bo mạch.`, k); }
  }
  if (!bo.length) them('loi', 'Bài mạch chưa có bo mạch điều khiển (Arduino hoặc ESP32).');
  else if (!bo.some((b) => b.chuongTrinh)) them('loi', 'Bo mạch chưa có chương trình. Hãy lập trình ở phòng Điện tử.');
  if (!ban.linhKien.some((l) => NGUON[l.loai]) && !bo.some((b) => b.thongSo.cap !== 'vin')) them('loi', 'Bài mạch chưa có nguồn điện.');
  return kq.sort((x, y) => +(x.muc !== 'loi') - +(y.muc !== 'loi'));
}
/** Đối chiếu khi mạch đã chạy: điện áp thật ở servo, dây lệnh, lỗi của mạch và của chương trình. */
export function xetDangChay(mon: Mon[], dk: DieuKhien, m: MayChay): Soat[] {
  const kq: Soat[] = [], giay = m.thoiGian / 1000; if (giay < 0.3) return kq;
  for (const b of m.bao) if (b.muc === 'loi') kq.push({ muc: 'loi', chu: `${b.tieuDe}. ${b.chiTiet}` });
  const khop = khopCanGhep(mon, dk.tenKhop);
  for (const k of khop) {
    const c = dk.ghep?.noi[k.id], l = c && m.ban.linhKien.find((x) => x.id === c.lk); if (!l || l.loai !== 'servo') continue;
    const s = m.servo[l.id], v = m.kq.ap[`${l.id}/vcc`] - m.kq.ap[`${l.id}/gnd`];
    if (s?.viec === 'khong-dien') { kq.push({ muc: 'loi', khop: k.id, chu: `${l.ten}: thiếu nguồn. Servo chỉ nhận ${v.toFixed(1).replace('.', ',')} V, cần ít nhất ${String(SERVO_DU).replace('.', ',')} V.` }); continue; }
    const b = m.bao.find((x) => x.lk === l.id && x.muc === 'canh-bao'); if (b) kq.push({ muc: /không nhận được lệnh|chưa nối dây lệnh|không đúng kiểu/.test(b.tieuDe) ? 'loi' : 'canh-bao', khop: k.id, chu: `${b.tieuDe}. ${b.chiTiet}` });
    else if (s?.viec === 'cho' && giay > 1.5) { const la = m.chanServoLe(); kq.push(la ? { muc: 'loi', khop: k.id, chu: `${l.ten} nối sai chân: chương trình gửi lệnh ra chân ${la.chan}, nhưng dây cam của ${l.ten} không nằm ở đó.` } : { muc: 'canh-bao', khop: k.id, chu: `${l.ten} chưa nhận lệnh nào từ chương trình.` }); }
  }
  return kq;
}
