import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { dsKhop } from '../src/robot/dieu-khien';
import { DongHoc, het, SAI, tamKep } from '../src/robot/dong-hoc';
import type { Mon } from '../src/robot/kieu';
import { dungCanhTay, xeHaiBanh } from '../src/robot/mau';
import { XetDong } from '../src/robot/xet-dong';

const rnd = (hat: number) => () => (hat = (hat * 1103515245 + 12345) % 2147483648) / 2147483648;
const dung = (mon: Mon[], cho = {}) => { const xet = new XetDong(mon), d = DongHoc.tao(xet, cho); if ('loi' in d) throw new Error(d.loi); return { xet, d }; };

describe('Tính xuôi: góc khớp ra vị trí tâm kẹp', () => {
  it.each([2, 3, 4, 5, 6])('cánh tay %i khớp: khớp đúng với hình 3D ở mọi góc, kể cả khi đế bị dời và xoay', (n) => {
    const { mon } = dungCanhTay(n), goc = mon.find((m) => !m.gan)!, ds = mon.map((m) => (m === goc ? { ...m, p: [70, -40, 25] as Mon['p'], q: [0, 0, Math.sin(0.4), Math.cos(0.4)] as Mon['q'] } : m)), r = rnd(n);
    for (const [m, cho] of [[mon, {}], [ds, {}], [mon, { [goc.id]: { p: [10, 20, 30], q: [0, 0, 0.6, 0.8] } }]] as const) { const { xet, d } = dung(m as Mon[], cho); expect(d.khop.length).toBe(n); for (let i = 0; i < 40; i++) { const q = d.khop.map((k) => k.min + r() * (k.max - k.min)), w = xet.theGioi(d.goc(q), cho as any).get(d.tay.id)!, x = d.xuoi(q); expect(x.p.distanceTo(tamKep(d.tay).applyMatrix4(w))).toBeLessThan(1e-4); expect(x.a.distanceTo(new Vector3(1, 0, 0).transformDirection(w))).toBeLessThan(1e-6); } }
  });
});

describe('Tính ngược: vị trí ra góc khớp', () => {
  it.each([[2, 'tu-chon'], [3, 'tu-chon'], [4, 'tu-chon'], [5, 'tu-chon'], [6, 'tu-chon'], [4, 'ngang'], [5, 'ngang'], [6, 'ngang']] as const)('cánh tay %i khớp, hướng %s: 200 điểm chắc chắn với tới được, tìm ra ít nhất 99%%, lệch dưới 0,5 mm, không vượt giới hạn', (n, huong) => {
    const { d } = dung(dungCanhTay(n).mon), r = rnd(n + 3); let duoc = 0, N = 0;
    while (N < 200) { let q = d.khop.map((k) => k.min + r() * (k.max - k.min)); if (huong === 'ngang') { const x = d.giai(d.xuoi(q).p, q, huong); if (!x.dat) continue; q = x.q; } N++; const T = d.xuoi(q).p, { ds } = het(d.moiCach(T, d.gocNghi(), huong)); if (ds.length) duoc++; for (const s of ds) { const f = d.xuoi(s); expect(f.p.distanceTo(T)).toBeLessThan(SAI); if (huong === 'ngang') expect(Math.abs(f.a.z)).toBeLessThan(0.02); s.forEach((v, i) => { expect(v).toBeGreaterThanOrEqual(d.khop[i].min); expect(v).toBeLessThanOrEqual(d.khop[i].max); }); } }
    expect(duoc / N).toBeGreaterThanOrEqual(0.99);
  }, 30_000);
  it('chúc xuống: ngón tay chĩa thẳng xuống bàn, lệch chưa tới 1 độ', () => {
    const { d } = dung(dungCanhTay(6).mon), { ds } = het(d.moiCach(new Vector3(150, 60, 40), d.gocNghi(), 'xuong')); expect(ds.length).toBeGreaterThan(0); for (const q of ds) expect(d.xuoi(q).a.z).toBeLessThan(-Math.cos(Math.PI / 180));
  });
  it('ngoài tầm với: không có cách nào, và chỉ ra chỗ gần nhất', () => {
    const { d } = dung(dungCanhTay(4).mon), T = new Vector3(900, 0, 100), { ds, gan } = het(d.moiCach(T, d.gocNghi(), 'tu-chon')); expect(ds).toEqual([]); let gm = Infinity; const r = rnd(5); for (let i = 0; i < 4000; i++) gm = Math.min(gm, d.xuoi(d.khop.map((k) => k.min + r() * (k.max - k.min))).p.distanceTo(T)); expect(gan.lech).toBeLessThanOrEqual(gm + 0.01); expect(d.giai(gan.p, gan.q).dat).toBe(true);
  });
  it('cùng một điểm thì lần nào cũng ra cùng góc', () => { const f = () => { const { d } = dung(dungCanhTay(5).mon); return het(d.moiCach(new Vector3(120, 90, 60), d.gocNghi(), 'tu-chon')).ds; }; expect(f()).toEqual(f()); });
  it('robot chưa hỗ trợ thì nói rõ lý do', () => {
    const loi = (mon: Mon[]) => { const d = DongHoc.tao(new XetDong(mon)); return 'loi' in d ? d.loi : ''; }; expect(loi(xeHaiBanh())).toMatch(/chưa có tay gắp/); const { mon } = dungCanhTay(3), rieng = (id: string): Mon => ({ id, loai: 'tay-gap', ten: id, kt: ktMacDinh(timLoai('tay-gap')!), p: [300, 0, 20], q: [0, 0, 0, 1] });
    expect(loi([rieng('a')])).toMatch(/chưa có khớp servo/); expect(loi([...mon, rieng('b')])).toMatch(/nhiều tay gắp/); const k = dsKhop(mon)[1].con; expect(loi(mon.map((m) => (m.id === k ? { ...m, gan: { ...m.gan!, khop: { ...m.gan!.khop, kieu: 'truot' as const } } } : m)))).toMatch(/không phải khớp xoay bằng servo/);
  });
});
