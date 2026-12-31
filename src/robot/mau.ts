import { ktMacDinh, timLoai } from './danh-muc';
import type { Gan, KieuKhop, KT, Mon, V3 } from './kieu';
import { chinhGan, gan, hopCum, taoKhop, timDiem } from './lap-rap';

/** Lắp robot mẫu bằng đúng các hàm lắp ráp mà người dùng dùng, nên chỗ nào không vừa là báo lỗi ngay. */
class Xay {
  ds: Mon[] = [];
  them(loai: string, kt: KT = {}, p: V3 = [0, 0, 0]): string {
    const l = timLoai(loai)!, id = `${loai}-${this.ds.length + 1}`; let i = 1; while (this.ds.some((m) => m.ten === l.kyHieu + i)) i++;
    this.ds.push({ id, loai, ten: l.kyHieu + i, kt: { ...ktMacDinh(l), ...kt }, p, q: [0, 0, 0, 1] }); return id;
  }
  noi(con: string, dn: string, cha: string, dc: string, g: Partial<Pick<Gan, 'goc' | 'sau'>> & { gt?: number; min?: number; max?: number; kieu?: KieuKhop } = {}) {
    const r = gan(this.ds, { mon: con, diem: dn }, { mon: cha, diem: dc }); if ('loi' in r) throw new Error(`${con} → ${cha}: ${r.loi}`);
    this.ds = r.ds.map((m) => {
      if (m.id !== con) return m;
      const a = timDiem(r.ds.find((x) => x.id === cha)!, dc)!, b = timDiem(m, dn)!, cu = m.gan!, sau = g.sau ?? cu.sau, khop = g.kieu ? taoKhop(g.kieu, a, b, sau) : cu.khop;
      return { ...m, gan: chinhGan({ ...cu, goc: g.goc ?? 0, sau, khop: { ...khop, gt: g.gt ?? khop.gt, min: g.min ?? khop.min, max: g.max ?? khop.max } }, a, b) };
    });
    return con;
  }
  gan(loai: string, kt: KT, dn: string, cha: string, dc: string, g: Parameters<Xay['noi']>[4] = {}) { return this.noi(this.them(loai, kt), dn, cha, dc, g); }
  /** Bu lông xuyên từ lỗ `dc`, đai ốc vặn sát mặt bên kia. `day` là tổng bề dày các tấm. */
  bat(cha: string, dc: string, day: number, dai: number) { const b = this.gan('bu-long', { ren: '3', dai }, 'than', cha, dc); this.gan('dai-oc', { ren: '3' }, 'ren', b, 'ren', { sau: dai - day }); }
  xong(): Mon[] { const z = hopCum(this.ds, this.ds.map((m) => m.id)).min.z, g = this.ds.filter((m) => !m.gan).map((m) => m.id); return this.ds.map((m) => (g.includes(m.id) ? { ...m, p: [m.p[0], m.p[1], Math.round((m.p[2] - z) * 100) / 100] } : m)); }
}

export function canhTay(): Mon[] {
  const x = new Xay(), de = x.them('tam-khung', { dai: 120, rong: 100, mau: '#d8dcd6' });
  const g0 = x.gan('gia-dung-to', {}, 'de1d', de, 'l3-6t'); // chân 1, chân 2 rơi đúng lỗ cách 80 mm
  x.bat(g0, 'de1t', 6, 10); x.bat(g0, 'de2t', 6, 10);
  const eo = x.gan('servo-mg996r', {}, 'tai-d', g0, 'hoc-t'), c0 = x.gan('canh-servo-to', {}, 'rang', eo, 'truc', { gt: 90, goc: -90 });
  const g1 = x.gan('gia-l-to', {}, 'de1d', c0, 'l1t', { goc: -90 }), vai = x.gan('servo-mg996r', {}, 'tai-d', g1, 'hoc-t');
  const c1 = x.gan('canh-servo-to', { mau: '3' }, 'rang', vai, 'truc', { goc: -180, gt: 125 }), t1 = x.gan('canh-tay', { dai: 95 }, 'l4d', c1, 'l1t');
  const khuyu = x.gan('servo-mg90s', {}, 'tai-d', t1, 'hoc-t', { goc: 180 }), c2 = x.gan('canh-servo-nho', {}, 'rang', khuyu, 'truc', { goc: 90, gt: 140 });
  const t2 = x.gan('thanh-noi', { dai: 88, rong: 9, buoc: 6, ren: '2', mau: '#c4573a' }, 'l1d', c2, 'l3t'), k = x.gan('tay-gap', { buoc: 12, mo: 24 }, 'l2d', t2, 'l12t');
  x.gan('servo-sg90', {}, 'tai-d', k, 'hoc-t');
  return x.xong();
}
export function xeHaiBanh(): Mon[] {
  const x = new Xay(), san = x.them('tam-khung', { dai: 130, rong: 78, mau: '#c9a26b' });
  for (const [hang, goc, lo] of [['7', 0, 'de1d'], ['1', 180, 'de2d']] as const) {
    const g = x.gan('gia-n20', {}, lo, san, `l3-${hang}d`, { goc: goc + 90 });
    const dc = x.gan('dong-co-n20', {}, 'mat', g, 'hoc-s'); x.gan('banh-xe', {}, 'trong', dc, 'truc', { sau: 5 });
    x.bat(san, `l3-${hang}t`, 5.5, 10);
  }
  x.gan('bi-cau', { cao: 32.5, ren: '3', a: 20 }, 'l1t', san, 'l11-3d', { goc: -90 });
  x.gan('esp32', {}, 'l1d', san, 'l7-3t');
  return x.xong();
}
export const MAU = [
  { ten: 'Cánh tay robot 3 khớp', moTa: 'Đế xoay, vai, khuỷu dùng servo và một tay gắp. Mở bảng Khớp rồi kéo thanh trượt để cử động.', tao: canhTay },
  { ten: 'Xe robot hai bánh', moTa: 'Hai động cơ N20, hai bánh xe, một bánh bi đỡ phía trước và bo ESP32 trên sàn.', tao: xeHaiBanh },
];
