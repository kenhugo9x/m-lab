import { describe, expect, it } from 'vitest';
import { timChoHop } from '../src/robot/cho-hop';
import { ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { DongHoc, het } from '../src/robot/dong-hoc';
import { timDuong } from '../src/robot/duong-di';
import type { Mon, V3 } from '../src/robot/kieu';
import { dungCanhTay } from '../src/robot/mau';
import { MAU_DU } from '../src/robot/mau-day-du';
import { SucNang } from '../src/robot/suc-nang';
import { VAT_TRONG, XetDong } from '../src/robot/xet-dong';

const hop = (id: string, p: V3): Mon => ({ id, loai: 'hop-gap', ten: id, kt: ktMacDinh(timLoai('hop-gap')!), p, q: [0, 0, 0, 1] });
describe('Tìm chỗ gắp được cho hộp', () => {
  it.each([4, 5, 6])('cánh tay %i khớp: ba hộp lấy từ thư viện đều nằm chỗ gắp được, không chồng nhau', (n) => {
    const { mon, dk } = dungCanhTay(n); let ds = mon;
    for (let i = 1; i <= 3; i++) { const h = hop(`HG${i}`, [50 + i * 30, 0, 0]); ds = [...ds, h]; const c = het(timChoHop(ds, dk, {}, VAT_TRONG, h.id, 25))!; expect(c).not.toBeNull(); ds = ds.map((m) => (m.id === h.id ? { ...m, ...c } : m)); }
    const hs = ds.filter((m) => m.loai === 'hop-gap'); for (const a of hs) { expect(a.p[2]).toBe(0); for (const b of hs) if (a !== b) expect(Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1])).toBeGreaterThan(25);
      const xet = new XetDong(ds), dh = DongHoc.tao(xet) as DongHoc; expect(het(timDuong({ xet, suc: new SucNang(ds, dk), dk, goc: {}, vat: VAT_TRONG }, dh, [a.p[0], a.p[1], 25], 'tu-chon', 'khop', a)).loi, a.ten).toBeNull(); }
  }, 60000);
  it('hộp đã nằm chỗ gắp được thì để yên', () => { const { mon, dk } = MAU_DU[3].tao(), h = mon.find((m) => m.loai === 'hop-gap')!, c = het(timChoHop(mon, dk, {}, VAT_TRONG, h.id, 25))!; expect([c.p, c.q]).toEqual([h.p, h.q]); });
  it('robot không có tay gắp, hoặc hộp quá to: không có chỗ nào', () => { const { mon, dk } = dungCanhTay(4), h = hop('HG1', [80, 0, 0]); expect(het(timChoHop([h], dk, {}, VAT_TRONG, 'HG1', 25))).toBeNull(); expect(het(timChoHop([...mon, { ...h, kt: { ...h.kt, dai: 60, rong: 60 } }], dk, {}, VAT_TRONG, 'HG1', 25))).toBeNull(); });
});
