import { chay as chayMach, dung as dungMach, dungMay, tamDung as tamDungMach, tiepTuc as tiepTucMach } from '../mo-phong';
import { docBai, luuBai } from '../luu-tru/csdl';
import { nangCap } from '../luu-tru/tep';
import { dungKho } from '../trang-thai';
import { apDung, chupTuThe, dsKhop, tenMoi, trongHan, xetChuoi, type KhopDong } from './dieu-khien';
import { DongTac, type Tuy } from './dong-tac';
import { giayThang } from './doan';
import { duongVe, type Chang } from './duong-di';
import { xetGhep, type Soat } from './ghep';
import { LaiTheoMach, quayTheo } from './lai-theo-mach';
import { bao, dungRobot } from './kho';
import type { Buoc, Goc, TuThe } from './kieu';
import type { MauDu } from './mau-day-du';
import { dungThu, THU_TRONG, type Thu } from './thu';
import { BAN, soBuocXet, XetDong } from './xet-dong';
import { LOI_TAI, SucNang, taTai, type Tai } from './suc-nang';
import { DI_TRONG, XeChay } from './xe';
import type { Cham } from './va-cham';

const dat = (d: Partial<Thu>) => dungThu.setState(d), thu = () => dungThu.getState(), robot = () => dungRobot.getState();
export const tenKhopHien = () => dsKhop(robot().mon, robot().dk.tenKhop);
const ma = () => Math.random().toString(36).slice(2, 10);
export const taCham = (c: Cham) => { const t = (id: string) => (id === BAN ? 'mặt bàn' : robot().mon.find((m) => m.id === id)?.ten ?? 'một món'); return `${t(c.a)} chạm ${t(c.b)}`; };
export const dangChay = (t = thu()) => t.viec !== 'nghi';

/** Phần tính sức nặng dùng khi chạy, theo công tắc của bài. */
const tuyChay = (): Tuy => { const { mon, dk } = robot(); return { can: dk.tatCanh ? null : new SucNang(mon, dk), roi: !dk.tatRoi }; };
const loiTai = (t: Tai, ap?: number) => `${LOI_TAI}. ${taTai(t, ap ?? robot().dk.dienAp ?? 4.8)}. Robot đã dừng ở góc trước đó.`;
const quaTai = (t: Tai, dau: string, ap?: number): Partial<Thu> => ({ viec: 'nghi', chamLai: false, tai: t, loi: `${dau}${loiTai(t, ap)}` });
/** Hộp lơ lửng không ai giữ thì rơi xuống, kể cả khi robot đứng yên. */
function roiTuDo() {
  const { mon, dk } = robot(); if (dk.tatRoi || dangChay() || !mon.some((m) => m.loai === 'hop-gap')) return; const xet = new XetDong(mon), t = thu(); if (xet.roi(t.goc, t.vat, 1e-4) === t.vat) return;
  lap((g) => { const t = thu(), vat = xet.roi(t.goc, t.vat, g); if (robot().mon !== mon || vat === t.vat) return false; dat({ vat }); return Object.keys(vat.roi ?? {}).length > 0; });
}

let khungHinh = 0, dt: DongTac | null = null, truoc = 0, luot = 0;
const ngung = () => { luot++; cancelAnimationFrame(khungHinh); khungHinh = 0; dt = null; if (thu().che === 'chuong-trinh' && dungMay.getState().trangThai !== 'dung') dungMach(); };
/** Bị ngắt vì robot vừa bị sửa hoặc rời phòng. */
const ngat = () => { if (!dangChay()) return; ngung(); dat({ viec: 'nghi', che: '', rpm: {}, muc: {}, chamLai: false, buoc: -1, tenBuoc: '' }); };
dat({ ngat });

/* Máy yếu thì vẽ thưa ra (hai nhịp vẽ một lần), còn góc, thời gian và va chạm vẫn tính đủ từng nhịp. */
let cham = 0, le = 0;
const nhipVe = (giay: number, xong: boolean) => { cham = Math.max(0, Math.min(20, cham + (giay > 0.045 ? 1 : -0.5))); return xong || cham < 8 || ++le % 2 === 0; };
function lap(f: (giay: number) => boolean) {
  const cua = ++luot; truoc = performance.now(); cancelAnimationFrame(khungHinh);
  const nhip = () => { if (cua !== luot) return; const nay = performance.now(), g = Math.min(0.1, (nay - truoc) / 1000); truoc = nay; if (f(g) && cua === luot) khungHinh = requestAnimationFrame(nhip); };
  khungHinh = requestAnimationFrame(nhip);
}

/* ---------- Kéo thử ---------- */
/** Kéo một khớp để thử. Chỉ đổi trên bàn, không ghi vào bài hay tư thế. */
export function keoKhop(id: string, v: number) {
  if (dangChay()) return;
  const { mon } = robot(), t = thu(), xet = new XetDong(mon, t.goc, t.vat), k = xet.khop.find((x) => x.id === id); if (!k) return;
  const den = { [id]: trongHan(k, v) }, tu = t.goc[id] ?? k.gt, n = xet.mon.some((m) => m.loai === 'hop-gap') ? soBuocXet([k], t.goc, den) : 1; let goc = t.goc, vat = t.vat;
  for (let i = 1; i <= n; i++) { const r = xet.gap({ ...goc, [id]: tu + ((den[id] - tu) * i) / n }, vat); goc = r.goc; vat = r.vat; }
  dat({ goc, vat, chamDong: [], tai: null, loi: '', tin: '' }); roiTuDo();
}
const tronVat = (vat: Thu['vat'], goc: Goc) => ({ goc, vat });
/** Góc đang thử khác góc đã lưu không. */
export const coThu = (t: Thu) => Object.keys(t.goc).length > 0 || Object.keys(t.vat.cho).length > 0;
export function giuGoc() {
  if (dangChay()) return; const { mon, ghiGoc } = robot(), { goc, vat, xe } = thu(); if (!Object.keys(goc).length) return;
  ghiGoc(apDung(mon, goc)); if (Object.keys(vat.cho).length) dat({ ...tronVat(vat, {}), xe });
  bao('Đã ghi góc này vào bài. Bấm Hoàn tác nếu muốn lấy lại góc cũ.');
}
export function boThu() { ngung(); dat({ ...THU_TRONG }); }
export function traHop() { const t = thu(); if (dangChay()) return; ngung(); const { mon } = robot(); dat({ vat: { cho: Object.fromEntries(Object.entries(t.vat.cho).filter(([id]) => mon.find((m) => m.id === id)?.loai !== 'hop-gap')), kep: {} }, goc: t.goc }); }
/** Đưa xe về chỗ đậu ghi trong bài, xóa vệt đường. */
export function datXeVe() {
  const t = thu(), { mon } = robot(), xet = new XetDong(mon); if (dangChay()) return; ngung();
  const vat = { ...t.vat, cho: Object.fromEntries(Object.entries(t.vat.cho).filter(([id]) => mon.find((m) => m.id === id)?.loai === 'hop-gap')) };
  dat({ vat: Object.keys(vat.kep).length ? xet.gap(t.goc, vat).vat : vat, xe: DI_TRONG, tin: '', loi: '', chamDong: [] }); roiTuDo();
}
export const taXeDung = (x: XeChay) => x.dung!.chu || `Xe đụng: ${x.dung!.cham.slice(0, 2).map(taCham).join(', ')}. Xe đã dừng lại.`;

/* ---------- Tư thế ---------- */
export function luuTuThe(ten = '') {
  const { mon, dk, datDk } = robot(), goc = chupTuThe(dsKhop(mon), thu().goc), t = { id: ma(), ten: tenMoi(ten.trim().slice(0, 40) || 'Tư thế', dk.tuThe), goc };
  datDk({ tuThe: [...dk.tuThe, t] }); return t;
}
export function suaTuThe(id: string, d: { ten?: string; ghiGoc?: boolean }) {
  const { mon, dk, datDk } = robot(), khac = dk.tuThe.filter((t) => t.id !== id);
  // Ghi góc bằng tay thì tư thế không còn gắn với điểm đã tính
  datDk({ tuThe: dk.tuThe.map(({ diem, ...t }) => (t.id !== id ? { ...t, ...(diem && { diem }) } : { ...t, ...(diem && !d.ghiGoc && { diem }), ...(d.ten?.trim() && { ten: tenMoi(d.ten.trim().slice(0, 40), khac) }), ...(d.ghiGoc && { goc: { ...t.goc, ...chupTuThe(dsKhop(mon), thu().goc) } }) })) });
}
export const xoaTuThe = (id: string) => robot().datDk({ tuThe: robot().dk.tuThe.filter((t) => t.id !== id) });
export const datTenKhop = (id: string, ten: string) => { const { [id]: _, ...con } = robot().dk.tenKhop, t = ten.trim().slice(0, 40); robot().datDk({ tenKhop: t ? { ...con, [id]: t } : con }); };

/* ---------- Chạy thử động tác ---------- */
type CheThu = 'tu-the' | 'chuoi' | 'diem';
function chayDongTac(che: CheThu, buocs: Buoc[], tuThe: TuThe[], quayLai: boolean) {
  ngung(); const { mon } = robot(), t = thu(), xet = new XetDong(mon, t.goc, t.vat), x = (dt = new DongTac(xet, t.goc, t.vat, buocs, tuThe, quayLai, { ...tuyChay(), ...(che === 'chuoi' && { ve: (g, v) => { const b = buocs[0], x = tuThe.find((y) => y.id === b.tuThe); return x ? duongVe(xet, g, v, b, x) : []; } }) }, t.vat));
  dat({ viec: 'chay', che, tai: null, ap: {}, buoc: 0, tenBuoc: x.ten, loi: '', tin: '', chamDong: [], chamLai: false, rpm: {}, muc: {}, soat: [], daQua: [] });
  chayTiep(x, che);
}
/** Từ lúc chuỗi bắt đầu tới giờ, tay gắp đã cầm được hộp nào chưa. */
let daKep = false, veCho = false;
/** Chạy hết chuỗi mà không cầm được gì thì nói vì sao, kẻo tưởng robot hỏng. */
const chuaGap = () => { const { mon } = robot(); return daKep || !mon.some((m) => m.loai === 'tay-gap') ? '' : !mon.some((m) => m.loai === 'hop-gap') ? ' Trên bàn chưa có hộp nào để gắp. Hãy mở Linh kiện, đặt “Hộp nhỏ để gắp” lên bàn, rồi mở bảng Khớp và bấm “Chỉ điểm trên bàn”.' : ' Chuỗi này chưa gắp được hộp nào. Muốn gắp, mở bảng Khớp, bấm “Chỉ điểm trên bàn” rồi chạm vào hộp.'; };
function chayTiep(x: DongTac, che: CheThu) {
  lap((g) => {
    x.buoc(g); const xong = x.viec !== 'chay';
    if (nhipVe(g, xong)) dat({ goc: x.goc, vat: x.vat, buoc: x.i, tenBuoc: x.ten, chamLai: x.chamLai });
    if (Object.keys(x.vat.kep).length) daKep = true;
    if (!xong) return true;
    dt = null;
    if (x.viec === 'va-cham') dat({ viec: 'nghi', chamDong: x.cham, chamLai: false, loi: `${che === 'chuoi' ? `Bước ${x.i + 1} (${x.ten})` : `Đi tới “${x.ten}”`}: ${x.cham.slice(0, 2).map(taCham).join(', ')}. Robot đã dừng lại.` });
    else if (x.viec === 'loi') dat({ viec: 'nghi', chamLai: false, loi: `${che === 'chuoi' ? `Bước ${x.i + 1} (${x.ten}): ` : ''}${x.loi} Robot đã dừng lại.` });
    else if (x.viec === 'qua-tai') dat(quaTai(x.tai!, che === 'chuoi' ? `Bước ${x.i + 1} (${x.ten}): ` : ''));
    else dat({ viec: 'nghi', chamLai: false, tin: x.viec === 'xong' ? (che === 'chuoi' ? `Đã chạy hết chuỗi động tác.${chuaGap()}${veCho ? ' Trước khi chạy, M-Lab đã đặt hộp về chỗ cũ.' : ''}` : che === 'diem' ? 'Tay gắp đã tới điểm.' : `Đã tới tư thế “${x.ten}”.`) : 'Đã dừng.' });
    roiTuDo(); return false;
  });
}
/** Đi qua các tư thế vừa tính ở mục Đi tới điểm. Không lưu gì vào bài. */
export function chayDiem(chang: Chang[], diem: NonNullable<TuThe['diem']>) { const ds = chang.map((c, i): TuThe => ({ id: `diem-${i}`, ten: i === chang.length - 1 ? 'điểm đích' : 'chỗ nhấc tay', goc: c.goc, diem })); chayDongTac('diem', ds.map((t, i) => ({ tuThe: t.id, giay: 0, ...(chang[i].thang && { thang: true as const }) })), ds, false); }
export function toiTuThe(id: string) { const t = robot().dk.tuThe.find((x) => x.id === id); if (t) chayDongTac('tu-the', [{ tuThe: id, giay: 0 }], [t], false); }
export function chayChuoi() {
  const { mon, dk } = robot(); if (!dk.chuoi.length) return bao('Chuỗi động tác đang trống. Hãy thêm một tư thế.');
  const sai = xetChuoi(dsKhop(mon, dk.tenKhop), dk.tuThe, dk.chuoi, dk.lap, giayThang(new XetDong(mon))), i = sai.findIndex((s) => s.loi);
  if (i >= 0) { ngung(); return dat({ viec: 'nghi', che: 'chuoi', buoc: i, chamDong: [], tin: '', loi: `Bước ${i + 1}: ${sai[i].loi}` }); }
  // Lần chạy trước đã dời hộp đi chỗ khác: đặt lại chỗ cũ, nếu không tay sẽ kẹp vào khoảng trống
  const t = thu(); veCho = !dangChay() && Object.keys(t.vat.cho).some((id) => mon.find((m) => m.id === id)?.loai === 'hop-gap'); if (veCho) traHop(); daKep = false;
  chayDongTac('chuoi', dk.chuoi, dk.tuThe, dk.lap);
}
/** Chạy thử động cơ quay liên tục. `muc` là phần trăm điện áp, âm là quay ngược. */
export function quayThu(muc: Record<string, number>) {
  const t0 = thu(); if (dangChay() && t0.che !== 'dong-co') return bao('Hãy dừng việc đang chạy trước.'); ngung();
  const ds = dsKhop(robot().mon).filter((k) => k.kieu === 'quay'), m = { ...t0.muc, ...muc }, rpm = Object.fromEntries(ds.map((k) => [k.id, ((m[k.id] ?? 0) / 100) * Number(k.dongCo!.kt.rpm)]));
  if (!Object.values(rpm).some((v) => v)) { if (t0.che === 'dong-co') { ngung(); dat({ viec: 'nghi', rpm: {}, muc: m, tin: 'Động cơ đã dừng.' }); } else dat({ muc: m }); return; }
  dat({ viec: 'chay', che: 'dong-co', tai: null, muc: m, rpm, loi: '', tin: '', chamDong: [], buoc: -1 });
  lapQuay(ds);
}
const lapQuay = (ds: KhopDong[]) => {
  const t = thu(), xet = new XetDong(robot().mon, t.goc, t.vat), xe = new XeChay(xet, t.goc, t.vat, t.xe); let { goc, vat } = t;
  lap((g) => {
    goc = quayTheo(ds, goc, thu().rpm, g); vat = xe.buoc(goc, vat, thu().rpm, g);
    if (xe.dung) { dat({ goc, vat, xe: xe.di, viec: 'nghi', rpm: {}, muc: {}, chamDong: xe.dung.cham, loi: taXeDung(xe) }); return false; }
    if (nhipVe(g, false)) dat({ goc, vat, xe: xe.di }); return true;
  });
};

/* ---------- Chạy chương trình ---------- */
export async function chayChuongTrinh() {
  ngung(); const cua = ++luot, { mon, dk } = robot();
  // Lần chạy trước đã dời hộp hoặc để tay ở chỗ khác: đặt lại như lúc đầu, nếu không tay sẽ đâm vào hộp
  { const t = thu(); if (mon.some((m) => m.loai === 'hop-gap') && coThu(t)) { dat({ goc: {}, vat: { cho: Object.fromEntries(Object.entries(t.vat.cho).filter(([id]) => mon.find((m) => m.id === id)?.loai !== 'hop-gap')), kep: {} } }); bao('Trước khi chạy, M-Lab đã đặt hộp và cánh tay về chỗ ban đầu.'); } }
  dat({ viec: 'nap', che: 'chuong-trinh', tai: null, ap: {}, loi: '', tin: '', soat: [], daQua: [], chamDong: [], rpm: {}, muc: {}, chamLai: false, buoc: -1 });
  const dungLai = (loi: string, soat: Soat[] = thu().soat) => { luot++; if (dungMay.getState().trangThai !== 'dung') dungMach(); dat({ viec: 'nghi', loi, soat, rpm: {}, chamLai: false }); };
  let ban = null;
  try { if (dungKho.getState().luu === 'dang-luu') await dungKho.getState().luuNgay(); const b = dk.ghep && (await docBai(dk.ghep.bai)); if (b) ban = nangCap(b.ban); } catch { /* không đọc được kho thì coi như mất bài */ }
  if (cua !== luot) return;
  const soat = xetGhep(mon, dk, ban);
  if (soat.some((s) => s.muc === 'loi') || !ban) return dungLai('Chưa chạy được. Robot đứng yên, hãy sửa các lỗi bên dưới.', soat);
  const qua = ['Bài robot', 'Danh sách khớp', 'Bảng ghép', 'Chương trình'];
  dat({ soat, daQua: qua });
  const lai = new LaiTheoMach(mon, dk, thu().goc, thu().vat, tuyChay(), thu().xe); let lanCham = 0;
  await chayMach({
    ban, heSo: () => lai.heSo, goc: lai.gocDau(),
    nhip(m, giay) {
      if (cua !== luot) return;
      lai.nhip(m, giay); lanCham = lai.heSo < 1 ? lanCham + 1 : 0;
      const cu = thu(), het = lai.viec !== 'chay', gop = [...lai.soat, ...soat];
      if (het || nhipVe(giay / lai.heSo, false)) dat({ viec: cu.viec === 'tam-dung' ? 'tam-dung' : 'chay', goc: lai.goc, vat: lai.vat, chamLai: lanCham > 3, tin: lai.han, rpm: lai.rpm, xe: lai.xe.di, ap: { ...lai.ap } });
      if (JSON.stringify(gop) !== JSON.stringify(cu.soat)) dat({ soat: gop });
      if (lai.daSoat && cu.daQua.length < 6) dat({ daQua: [...qua, 'Giới hạn góc và tốc độ', 'Kết nối mạch'] });
      if (lai.viec === 'loi') dungLai('Mạch hoặc chương trình có lỗi nên robot đứng yên.', gop.sort((x, y) => +(x.muc !== 'loi') - +(y.muc !== 'loi')));
      if (lai.viec === 'va-cham') { dat({ chamDong: lai.cham }); dungLai(`Va chạm: ${lai.cham.slice(0, 2).map(taCham).join(', ')}. Robot và chương trình đã dừng lại.`); }
      if (lai.viec === 'xe-dung') { dat({ chamDong: lai.cham }); dungLai(`${taXeDung(lai.xe)} Chương trình cũng dừng.`); }
      if (lai.viec === 'qua-tai') { const x = quaTai(lai.tai!, '', lai.ap[lai.tai!.id]); dungLai(x.loi!); dat(x); }
    },
  });
  if (cua === luot && dungMay.getState().trangThai === 'dung') dat({ viec: 'nghi', loi: dungMay.getState().loi || 'Mô phỏng đã dừng.' });
}
// Bộ tính mạch tự dừng vì lỗi thì robot cũng dừng, không chạy ngầm
dungMay.subscribe((s, cu) => { if (s.trangThai === 'dung' && cu.trangThai !== 'dung' && thu().che === 'chuong-trinh' && dangChay() && s.loi) { luot++; dat({ viec: 'nghi', loi: s.loi, rpm: {}, chamLai: false }); } });

/* ---------- Nút chung ---------- */
export function tamDung() {
  const t = thu(); if (t.viec !== 'chay') return;
  if (t.che === 'chuong-trinh') tamDungMach(); else { luot++; cancelAnimationFrame(khungHinh); dt?.tamDung(); }
  dat({ viec: 'tam-dung' });
}
export function tiepTuc() {
  const t = thu(); if (t.viec !== 'tam-dung') return; dat({ viec: 'chay' });
  if (t.che === 'chuong-trinh') tiepTucMach(); else if (t.che === 'dong-co') lapQuay(dsKhop(robot().mon).filter((k) => k.kieu === 'quay')); else if (dt) { dt.tiepTuc(); chayTiep(dt, t.che as CheThu); }
}
/** Dừng khẩn cấp: mọi khớp và động cơ đứng ngay tại chỗ. */
export function dungKhan() { if (!dangChay()) return; ngung(); dat({ viec: 'nghi', rpm: {}, muc: {}, chamLai: false, tin: 'Đã dừng khẩn cấp. Mọi khớp đứng ở góc hiện tại.' }); roiTuDo(); }
export const roiPhong = () => { ngat(); dungThu.setState({ ...THU_TRONG }); };

/* ---------- Bài mẫu hoàn chỉnh ---------- */
/** Mở mẫu: bài mạch nằm ở kho của phòng Điện tử, bài robot nằm ở kho robot và nhớ bài mạch đã ghép. Bài mạch đang mở ở phòng Điện tử không bị đổi. */
export async function moMauDu(b: MauDu) {
  const { mon, dk, mach } = b.tao(); if (!mach) return dungRobot.getState().taoBai(b.ten, mon, dk);
  const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  await luuBai({ id, ten: mach.ten, suaLuc: Date.now(), ban: mach.ban }); await dungRobot.getState().taoBai(b.ten, mon, { ...dk, ghep: { ...dk.ghep!, bai: id, tenBai: mach.ten } });
}
