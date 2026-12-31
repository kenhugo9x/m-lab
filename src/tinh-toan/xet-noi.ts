import type { BanThietKe } from '../kieu';
import { timLinhKien } from '../linh-kien/danh-muc';
import { LED, NGUON, VI_DIEU_KHIEN, type KetQua } from './mach';
import type { taoMangNoi } from './mang-noi';

type LK = BanThietKe['linhKien'][number];
type Mang = ReturnType<typeof taoMangNoi>;
/** Hai chân chính của các linh kiện hai cực. */
const HAI_CHAN: Record<string, [string, string]> = {
  'dien-tro': ['1', '2'], led: ['duong', 'am'], diode: ['duong', 'am'], 'tu-dien': ['duong', 'am'], 'cong-tac': ['1', '2'], 'nut-nhan': ['1t', '2t'],
  'cau-chi': ['1', '2'], 'dong-co-dc': ['1', '2'], coi: ['duong', 'am'], 'von-ke': ['duong', 'am'], 'ampe-ke': ['duong', 'am'], ...Object.fromEntries(Object.keys(NGUON).map((n) => [n, ['duong', 'am']])),
};
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100];
/** Giá trị điện trở bán sẵn, không nhỏ hơn r. */
export function troChuan(r: number) {
  const mu = 10 ** Math.floor(Math.log10(Math.max(r, 10)) - 1);
  return Math.round(E12.find((x) => x * mu >= r - 1e-9)! * mu);
}

/**
 * LED thiếu điện trở: đi theo chiều dòng điện từ chân âm về chân dương của LED mà chỉ gặp nguồn, công tắc, cầu chì, LED khác...
 * nghĩa là trong vòng đó không có gì giới hạn dòng. Trả về điện áp dư mà điện trở phải gánh, hoặc null nếu không thiếu.
 */
export function thieuDienTro(ban: BanThietKe, m: Mang, kq: KetQua, led: LK): number | null {
  const canh: [string, string, number][] = [];
  const them = (l: LK, a: string, b: string, du = 0) => canh.push([m.diem(l.id, a), m.diem(l.id, b), du]);
  for (const l of ban.linhKien) {
    if (l === led) continue;
    const t = l.thongSo, hai = (a: string, b: string) => { them(l, a, b); them(l, b, a); };
    if (NGUON[l.loai]) them(l, 'am', 'duong', Number(t.dienAp));
    else if (l.loai === 'on-ap') them(l, 'gnd', 'ra', Number(t.dienAp));
    else if (l.loai === 'led') them(l, 'duong', 'am', -LED[String(t.mau)].vf);
    else if (l.loai === 'diode') them(l, 'duong', 'am', -0.7);
    else if ((l.loai === 'cong-tac' && t.trangThai === 'dong') || (l.loai === 'cau-chi' && !kq.bat[l.id]) || l.loai === 'ampe-ke') { const [a, b] = HAI_CHAN[l.loai]; hai(a, b); }
    else if (l.loai === 'nut-nhan' && Math.abs(kq.lk[l.id].i) > 1e-6) hai('1t', '2t');
    else if (l.loai === 'relay') hai('com', kq.bat[l.id] ? 'no' : 'nc');
    else if (VI_DIEU_KHIEN[l.loai] && kq.bat[l.id]) {
      const v = VI_DIEU_KHIEN[l.loai];
      for (const [chan, ap] of v.ray) them(l, 'GND1', chan, ap);
      for (const c of timLinhKien(l.loai)!.chan) if ((kq.dong[`${l.id}/g${c.id.toLowerCase()}`] ?? 0) > 5e-3) them(l, 'GND1', c.id, v.ap);
    }
  }
  const dich = m.diem(led.id, 'duong'), cho: [string, number][] = [[m.diem(led.id, 'am'), 0]], qua = new Set([cho[0][0]]);
  for (const [nut, du] of cho) {
    if (nut === dich) return du - LED[String(led.thongSo.mau)].vf;
    for (const [a, b, x] of canh) if (a === nut && !qua.has(b)) { qua.add(b); cho.push([b, du + x]); }
  }
  return null;
}

/** Những chỗ nối sai hoặc còn hở, chỉ xét cách nối dây. */
export function xetNoi(ban: BanThietKe, m: Mang) {
  const cam = new Map<string, Set<string>>();
  for (const l of ban.linhKien) {
    if (l.loai === 'breadboard' || l.loai === 'dau-noi') continue;
    for (const c of timLinhKien(l.loai)!.chan) { const d = m.diem(l.id, c.id); if (!cam.has(d)) cam.set(d, new Set()); cam.get(d)!.add(l.id); }
  }
  const noi = (l: LK, c: string) => cam.get(m.diem(l.id, c))!.size > 1;
  const ten = (l: LK, c: string) => (l.loai === 'nut-nhan' ? `cặp chân ${c[0]}` : timLinhKien(l.loai)!.chan.find((x) => x.id === c)!.ten.replace(/^./, (x) => x.toLowerCase()));
  const ho: { lk: LK; chan: string }[] = [], tat: LK[] = [];
  for (const l of ban.linhKien) {
    const c = HAI_CHAN[l.loai];
    if (!c) continue;
    if (m.cungDiem([l.id, c[0]], [l.id, c[1]])) { if (!NGUON[l.loai]) tat.push(l); continue; }
    const [a, b] = c.map((x) => noi(l, x));
    if (a !== b) ho.push({ lk: l, chan: ten(l, a ? c[1] : c[0]) });
  }
  /** Linh kiện hai chân nối tiếp ngay cạnh vôn kế: ở điểm nối đó chỉ có đúng hai món */
  const noiTiep = (v: LK) => HAI_CHAN['von-ke'].flatMap((c) => {
    const ds = [...cam.get(m.diem(v.id, c))!].filter((x) => x !== v.id);
    const k = ds.length === 1 ? ban.linhKien.find((l) => l.id === ds[0])! : null;
    return k && HAI_CHAN[k.loai] && !NGUON[k.loai] && k.loai !== 'tu-dien' && !ho.some((h) => h.lk === k) ? [k] : [];
  });
  return { ho, tat, noiTiep };
}
