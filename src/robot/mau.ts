import { Vector3 } from 'three';
import { ktMacDinh, timLoai } from './danh-muc';
import type { Gan, KieuKhop, KT, Mon, V3 } from './kieu';
import { chinhGan, diemCua, gan, hopCum, taoKhop, theGioi, timDiem } from './lap-rap';
import { timCham } from './va-cham';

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
  private vit(loai: string, kt: KT, cha: string, dc: string, sauOc?: number): Mon[] { const cu = this.ds, b = this.gan(loai, kt, 'than', cha, dc); if (sauOc !== undefined) this.gan('dai-oc', { ren: kt.ren }, 'ren', b, 'ren', { sau: sauOc }); const kq = this.ds; this.ds = cu; return kq; }
  /** Bắt ốc vào mọi chỗ có lỗ của hai món trở lên nằm thẳng hàng: chọn chiều và chiều dài sao cho không vướng món nào. */
  batHetOc() {
    const w = theGioi(this.ds), lo = this.ds.flatMap((m) => diemCua(m).filter((d) => d.loai === 'lo').map((d) => ({ m, d, p: new Vector3(...d.p).applyMatrix4(w.get(m.id)!), n: new Vector3(...d.n).transformDirection(w.get(m.id)!) })));
    type Lo = (typeof lo)[number];
    const doi = (a: Lo) => lo.find((b) => b.m !== a.m && b.d.co === a.d.co && b.p.distanceTo(a.p) < 0.5 && b.n.dot(a.n) < -0.99), kia = (a: Lo) => lo.find((b) => b.m === a.m && b !== a && b.d.id.slice(0, -1) === a.d.id.slice(0, -1) && /[td]$/.test(a.d.id) && /[td]$/.test(b.d.id)), xet = new Set<string>();
    for (const dau of lo) {
      if (doi(dau) || xet.has(`${dau.m.id}/${dau.d.id}`)) continue;
      let day = 0, x: Lo | undefined = dau, cuoi: Lo | undefined, tang = 0;
      while (x) { const y = kia(x); tang++; if (!y) { cuoi = undefined; break; } day += y.p.distanceTo(x.p); cuoi = y; x = doi(y); }
      if (tang < 2 || !kia(dau)) continue;
      if (cuoi) xet.add(`${cuoi.m.id}/${cuoi.d.id}`);
      const ren = String(dau.d.co), CO = [3, 4, 5, 6, 8, 10, 12, 16, 20, 25], day0 = Math.round(day * 100) / 100, dayOc = { 1.6: 1.3, 2: 1.6, 2.5: 2, 3: 2.4 }[ren]!, thu: Mon[][] = [];
      if (cuoi) for (const loai of ['bu-long']) for (const dai of CO.filter((c) => c >= day0 + dayOc - 0.5).slice(0, 2)) for (const d of [dau, cuoi]) thu.push(this.vit(loai, { ren, dai }, d.m.id, d.d.id, dai - day0));
      else thu.push(this.vit('vit', { ren, dai: CO.find((c) => c >= day0 + 1.5)! }, dau.m.id, dau.d.id));
      const cham = thu.map((d) => timCham(d).length), tot = cham.indexOf(Math.min(...cham)); this.ds = thu[tot];
    }
  }
  /** Vít giữa, giữ cánh servo và bánh răng vào trục servo. */
  vitGiua() { for (const m of [...this.ds]) { const d = timDiem(m, 'giua'); if (d) this.ds = this.vit('vit', { ren: String(d.co), dai: d.co > 2 ? 6 : 4 }, m.id, 'giua'); } }
  xong(): Mon[] { const z = hopCum(this.ds, this.ds.map((m) => m.id)).min.z, g = this.ds.filter((m) => !m.gan).map((m) => m.id); return this.ds.map((m) => (g.includes(m.id) ? { ...m, p: [m.p[0], m.p[1], Math.round((m.p[2] - z) * 100) / 100] } : m)); }
}

export function canhTay(): Mon[] {
  const x = new Xay(), de = x.them('tam-khung', { dai: 120, rong: 100, mau: '#d8dcd6' });
  const g0 = x.gan('gia-dung-to', {}, 'de1d', de, 'l3-6t'); // chân 1, chân 2 rơi đúng lỗ cách 80 mm
  const eo = x.gan('servo-mg996r', {}, 'tai-d', g0, 'hoc-t'), c0 = x.gan('canh-servo-to', {}, 'rang', eo, 'truc', { gt: 90, goc: -90 });
  const g1 = x.gan('gia-l-to', {}, 'de1d', c0, 'l1t', { goc: -90 }), vai = x.gan('servo-mg996r', {}, 'tai-d', g1, 'hoc-t');
  const c1 = x.gan('canh-servo-to', {}, 'rang', vai, 'truc', { goc: -180, gt: 125 }), t1 = x.gan('canh-tay', { dai: 95 }, 'l4d', c1, 'l1t');
  const khuyu = x.gan('servo-mg90s', {}, 'tai-d', t1, 'hoc-t', { goc: 180 }), c2 = x.gan('canh-servo-nho', {}, 'rang', khuyu, 'truc', { goc: 90, gt: 140 });
  const t2 = x.gan('thanh-noi', { dai: 88, rong: 9, buoc: 8, ren: '2', mau: '#c4573a' }, 'l1d', c2, 'l4t'), k = x.gan('tay-gap', { buoc: 16, mo: 24 }, 'l2d', t2, 'l10t');
  x.gan('servo-sg90', {}, 'tai-t', k, 'hoc-s');
  x.batHetOc(); x.vitGiua();
  return x.xong();
}
export function xeHaiBanh(): Mon[] {
  // Bánh 32 mm nên trục cao 16 mm, giá N20 đưa mặt dưới sàn lên 27,5 mm, vừa bằng bánh bi có lót đệm
  const x = new Xay(), san = x.them('tam-khung', { dai: 130, rong: 78, mau: '#c9a26b', khoan1: 'bi-ngang', x1: 52, khoan2: 'esp32', x2: 8 });
  for (const [hang, goc, lo] of [['7', 0, 'de1d'], ['1', 180, 'de2d']] as const) {
    const g = x.gan('gia-n20', {}, lo, san, `l2-${hang}d`, { goc: goc + 90 });
    const dc = x.gan('dong-co-n20', {}, 'mat', g, 'hoc-s'); x.gan('banh-xe-nho', {}, 'trong', dc, 'truc', { sau: 4.5 });
  }
  x.gan('bi-cau', { cao: 27.5 }, 'l1t', san, 'k1-1d', { goc: -90 });
  const dem = [1, 2, 3, 4].map((i) => x.gan('ong-dem', {}, 'ld', san, `k2-${i}t`));
  x.gan('esp32', {}, 'l1d', dem[0], 'lt');
  x.batHetOc();
  return x.xong();
}
export const MAU = [
  { ten: 'Cánh tay robot 3 khớp', moTa: 'Đế xoay, vai, khuỷu dùng servo và một tay gắp có servo kéo. Đủ bu lông, đai ốc. Mở bảng Khớp rồi kéo thanh để cử động.', tao: canhTay },
  { ten: 'Xe robot hai bánh', moTa: 'Hai động cơ N20, hai bánh xe, một bánh bi đỡ phía trước, bo ESP32 kê trên ống đệm. Đủ bu lông, đai ốc.', tao: xeHaiBanh },
];
