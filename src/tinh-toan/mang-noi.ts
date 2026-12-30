import type { BanThietKe } from '../kieu';
import { chanThongNhau } from '../linh-kien/danh-muc';

type Dau = [string, string];
/** Mọi chỗ hai chân chạm nhau: dây nối, và chân cắm vào lỗ breadboard. */
export const moiNoi = (ban: BanThietKe): [Dau, Dau][] => [...ban.day.map((d): [Dau, Dau] => [d.tu, d.den]), ...ban.linhKien.flatMap((l) => (l.cam ? Object.entries(l.cam.lo).map(([c, lo]): [Dau, Dau] => [[l.id, c], [l.cam!.bang, lo]]) : []))];

/** Gom các chân nối thông với nhau thành từng "điểm nối" (một mạng điện). */
export function taoMangNoi(ban: BanThietKe) {
  const cha = new Map<string, string>();
  const goc = (k: string): string => {
    let g = k;
    while (cha.has(g) && cha.get(g) !== g) g = cha.get(g)!;
    cha.set(k, g);
    return g;
  };
  const gop = (a: string, b: string) => void cha.set(goc(a), goc(b));
  const khoa = (lk: string, chan: string) => `${lk}/${chan}`;
  for (const l of ban.linhKien) for (const nhom of chanThongNhau(l.loai)) for (const p of nhom.slice(1)) gop(khoa(l.id, nhom[0]), khoa(l.id, p));
  for (const [a, b] of moiNoi(ban)) gop(khoa(...a), khoa(...b));
  return { diem: (lk: string, chan: string) => goc(khoa(lk, chan)), cungDiem: (a: [string, string], b: [string, string]) => goc(khoa(...a)) === goc(khoa(...b)) };
}

/** Bài 1: pin → điện trở → LED → pin. Chỉ xét cách nối. */
export function tienDoBai1(ban: BanThietKe) {
  const cua = (loai: string) => ban.linhKien.filter((l) => l.loai === loai);
  const [pin, tro, led] = [cua('pin-9v'), cua('dien-tro'), cua('led')];
  const m = taoMangNoi(ban);
  let tot = [false, false, false];
  for (const p of pin) for (const r of tro) for (const d of led) for (const [dau, cuoi] of [['1', '2'], ['2', '1']]) {
    const b = [
      m.cungDiem([p.id, 'duong'], [r.id, dau]),
      m.cungDiem([r.id, cuoi], [d.id, 'duong']),
      m.cungDiem([d.id, 'am'], [p.id, 'am']),
    ];
    if (b.filter(Boolean).length > tot.filter(Boolean).length) tot = b;
  }
  return { duTro: tro.some((r) => Number(r.thongSo.giaTri) >= 390), coDu: [pin.length > 0, tro.length > 0, led.length > 0], noi: tot };
}
