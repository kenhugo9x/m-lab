import { giayNhoNhat, type KhopDong, type XetBuoc } from './dieu-khien';
import { DongHoc } from './dong-hoc';
import type { Buoc, Goc, HuongTay, TuThe } from './kieu';
import { soBuocXet, XetDong } from './xet-dong';

/** Đường đi từ tư thế này sang tư thế kia. */
export interface DoanDi { /** Góc các khớp khi đã đi được phần `u` của đường, từ 0 tới 1 */ noi(u: number): Goc; /** Số nấc phải xét va chạm */ n: number; /** Số giây ngắn nhất để servo theo kịp */ giay: number }
/** Mỗi 5 mm trên đường thẳng thì tính góc khớp một lần. */
const MAU = 5;
/** Tâm kẹp được lệch khỏi đường thẳng tối đa 1 mm ở giữa hai lần tính. */
const LECH = 1;
const day = (ds: KhopDong[], tu: Goc): Goc => { const g: Goc = { ...tu }; for (const k of ds) g[k.id] ??= k.gt; return g; };

/** Quay khớp: mọi khớp quay đều, khởi hành và tới nơi cùng lúc. */
export function doanKhop(ds: KhopDong[], tu0: Goc, den: Goc): DoanDi {
  const tu = day(ds, tu0); return { n: soBuocXet(ds, tu, den), giay: giayNhoNhat(ds, tu, den).giay, noi: (u) => { const g: Goc = { ...tu }; for (const id in den) g[id] = tu[id] + (den[id] - tu[id]) * u; return g; } };
}
/** Đi thẳng: tâm kẹp chạy theo đường thẳng. Tới nơi thì các khớp ở đúng góc của `den`. Không đi hết được thì nói tới đâu. */
export function doanThang(dh: DongHoc, ds: KhopDong[], tu0: Goc, den: Goc, huong: HuongTay = 'tu-chon'): DoanDi | { loi: string } {
  const tu = day(ds, tu0), dich = { ...tu, ...den }, a = dh.q(tu), b = dh.q(dich), A = dh.xuoi(a), B = dh.xuoi(b).p, dai = A.p.distanceTo(B), n = Math.max(1, Math.ceil(dai / MAU), Math.ceil(Math.max(...a.map((v, i) => Math.abs(v - b[i]))) / 10));
  // Đang chúc xuống hoặc nằm ngang sẵn thì giữ hướng đó suốt đường
  const giu: HuongTay = (huong === 'xuong' && A.a.z < -0.999) || (huong === 'ngang' && Math.abs(A.a.z) < 0.035) ? huong : 'tu-chon', deu = (u: number) => a.map((v, i) => v + (b[i] - v) * u), cho = (u: number) => A.p.clone().lerp(B, u);
  let xa = 0;
  // Dò mỗi chỗ từ góc quay đều, hoặc từ chỗ ngay trước. Cách nào ra đường liền mạch thì dùng.
  for (const kieu of ['deu', 'truoc'] as const) for (const h of giu === 'tu-chon' ? [giu] : [giu, 'tu-chon' as const]) {
    const q = [a]; let i = 1;
    for (; i <= n; i++) {
      const tr = q[i - 1], mam = kieu === 'deu' ? deu(i / n) : tr.map((v, j) => v + (b[j] - a[j]) / n), r = i === n ? { q: b, dat: true } : dh.giai(cho(i / n), mam, h, false, 40); if (!r.dat) break;
      if (dh.xuoi(r.q.map((v, j) => (v + tr[j]) / 2)).p.distanceTo(cho((i - 0.5) / n)) > LECH) break; q.push(r.q);
    }
    xa = Math.max(xa, ((i - 1) / n) * dai); if (i <= n) continue;
    let nac = 1, giay = 0; for (let j = 1; j <= n; j++) { const x = dh.goc(q[j - 1]), y = dh.goc(q[j]); nac = Math.max(nac, soBuocXet(ds, x, y)); for (const k of dh.khop) giay = Math.max(giay, Math.abs(y[k.id] - x[k.id]) / k.tocDo); }
    const khac = Object.keys(den).filter((id) => !dh.khop.some((k) => k.id === id)), con = Object.fromEntries(khac.map((id) => [id, den[id]])), phu = doanKhop(ds, tu, con);
    return { n: Math.max(phu.n, n * nac), giay: Math.max(phu.giay, Math.ceil(giay * n * 10 - 1e-6) / 10), noi: (u) => { const g = phu.noi(u), x = Math.min(n - 1, Math.floor(u * n)), t = u * n - x; dh.khop.forEach((k, j) => { g[k.id] = q[x][j] + (q[x + 1][j] - q[x][j]) * t; }); return g; } };
  }
  return { loi: `Không đi thẳng hết được: đi khoảng ${Math.round(xa)} mm trên ${Math.round(dai)} mm thì cánh tay hết tầm hoặc phải đổi dáng đột ngột.` };
}
/** Đoạn đi của một bước trong chuỗi. */
export function doanBuoc(xet: XetDong, cho: Parameters<typeof DongHoc.tao>[1], tu: Goc, den: Goc, b: Buoc, t: TuThe): DoanDi | { loi: string } {
  if (!b.thang) return doanKhop(xet.khop, tu, den); const dh = DongHoc.tao(xet, cho); return 'loi' in dh ? dh : doanThang(dh, xet.khop, tu, den, t.diem?.huong);
}
/** Dùng cho phần xét chuỗi: bước đi thẳng cần ít nhất bao nhiêu giây, có đi được không. */
export function giayThang(xet: XetDong) { return (b: Buoc, tu: Goc, den: Goc, t: TuThe): XetBuoc | null => { if (!b.thang) return null; const d = doanBuoc(xet, {}, tu, den, b, t); return 'loi' in d ? { loi: `${d.loi} Hãy đổi bước này sang Quay khớp.` } : b.giay < d.giay - 1e-6 ? { can: d.giay, loi: `Quá nhanh: đi thẳng cần ít nhất ${String(d.giay).replace('.', ',')} giây để servo theo kịp.` } : {}; }; }
