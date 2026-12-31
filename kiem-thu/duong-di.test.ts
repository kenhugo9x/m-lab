import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { gocCua, xetChuoi } from '../src/robot/dieu-khien';
import { doanThang, giayThang } from '../src/robot/doan';
import { DongHoc, het } from '../src/robot/dong-hoc';
import { DongTac } from '../src/robot/dong-tac';
import { timDuong, type KetQuaDi, type KieuDi } from '../src/robot/duong-di';
import type { BoiCanh } from '../src/robot/giai-diem';
import type { DieuKhien, Goc, HuongTay, Mon, TuThe, V3 } from '../src/robot/kieu';
import { dungCanhTay } from '../src/robot/mau';
import { SucNang } from '../src/robot/suc-nang';
import { VAT_TRONG, XetDong, type TrangThaiVat } from '../src/robot/xet-dong';

type R = { mon: Mon[]; dk: DieuKhien };
const dung = ({ mon, dk }: R, goc: Goc = {}, vat: TrangThaiVat = VAT_TRONG) => { const xet = new XetDong(mon, goc, vat); return { c: { xet, suc: new SucNang(mon, dk), dk, goc, vat } as BoiCanh, dh: DongHoc.tao(xet, vat.cho) as DongHoc }; };
const tim = (r: R, p: V3, kieu: KieuDi = 'khop', goc: Goc = {}, huong: HuongTay = 'tu-chon') => { const x = dung(r, goc); return { ...x, r: het(timDuong(x.c, x.dh, p, huong, kieu)) }; };
const B = (n: number): R => { const x = dungCanhTay(n); return { ...x, dk: { ...x.dk, batChat: true } }; }, B4 = B(4), B5 = B(5), B6 = B(6);
const hop = (id: string, p: V3, kt = {}): Mon => ({ id, loai: 'hop-gap', ten: id, kt: { ...ktMacDinh(timLoai('hop-gap')!), ...kt }, p, q: [0, 0, 0, 1] });
const chay = (c: BoiCanh, dh: DongHoc, r: KetQuaDi, huong: HuongTay = 'tu-chon') => { const tt = r.chang.map((x, i): TuThe => ({ id: `${i}`, ten: 'đích', goc: x.goc, diem: { p: [0, 0, 0], huong } })), d = new DongTac(c.xet, c.goc, c.vat, r.chang.map((x, i) => ({ tuThe: `${i}`, giay: 0, ...(x.thang && { thang: true as const }) })), tt, false, { can: c.suc }), ds: V3[] = [dh.tam(c.goc)]; for (let i = 0; i < 5000 && d.viec === 'chay'; i++) { d.buoc(1 / 60); ds.push(dh.tam(d.goc)); } return { d, ds }; };
const xaDuong = (p: V3, ds: V3[]) => { let m = Infinity; const v = new Vector3(...p); for (let i = 1; i < ds.length; i++) { const a = new Vector3(...ds[i - 1]), b = new Vector3(...ds[i]).sub(a), t = Math.min(1, Math.max(0, v.clone().sub(a).dot(b) / (b.lengthSq() || 1))); m = Math.min(m, a.addScaledVector(b, t).distanceTo(v)); } return m; };

describe('Đường đi tới điểm', () => {
  it.each([['quay khớp', 'khop'], ['đi thẳng', 'thang']] as const)('%s: robot chạy đúng trên đường đã vẽ trước, tới đúng điểm', (_, kieu) => {
    const bat = tim(B5, [120, 140, 160]).r.cach!.goc, { c, dh, r } = tim(B5, [40, 200, 90], kieu, bat); expect(r.loi).toBeNull(); const { d, ds } = chay(c, dh, r); expect(d.viec).toBe('xong'); for (const p of ds) expect(xaDuong(p, r.duong)).toBeLessThan(0.5); for (const p of r.duong) expect(xaDuong(p, ds)).toBeLessThan(1.5); expect(new Vector3(...ds.at(-1)!).distanceTo(new Vector3(40, 200, 90))).toBeLessThan(0.5);
  });
  it('đi thẳng: tâm kẹp không lệch khỏi đường thẳng quá 1 mm; quay khớp thì đường cong', () => {
    const goc = tim(B5, [120, 140, 160]).r.cach!.goc, thang = [[120, 140, 160], [40, 200, 90]] as V3[], a = tim(B5, thang[1], 'thang', goc).r, b = tim(B5, thang[1], 'khop', goc).r; for (const p of a.duong) expect(xaDuong(p, thang)).toBeLessThan(1); expect(Math.max(...b.duong.map((p) => xaDuong(p, thang)))).toBeGreaterThan(2);
  });
  it('đi thẳng: đang chúc xuống thì giữ chúc xuống suốt đường', () => { const goc = tim(B6, [60, 170, 80], 'khop', {}, 'xuong').r.cach!.goc, { r, c, dh } = tim(B6, [10, 180, 80], 'thang', goc, 'xuong'); expect(r.loi).toBeNull(); const { d } = chay(c, dh, r, 'xuong'); expect(d.viec).toBe('xong'); const x = doanThang(dh, c.xet.khop, goc, r.chang[0].goc, 'xuong'); if ('loi' in x) throw new Error(x.loi); for (let u = 0; u <= 1; u += 0.05) expect(dh.xuoi(dh.q(x.noi(u))).a.z).toBeLessThan(-0.998); });
  it('đi thẳng không hết được thì báo trước, quay khớp vẫn tới được', () => { const p: V3 = [-88, -55, 40], a = tim(B4, p, 'thang').r, b = tim(B4, p).r; expect(a.loi).toMatchObject({ loai: 'duong', chu: expect.stringMatching(/Không đi thẳng hết được: đi khoảng \d+ mm trên \d+ mm/), goiY: expect.stringContaining('Quay khớp') }); expect(a.chang).toEqual([]); expect(b.loi).toBeNull(); });
  it('hộp chắn giữa đường: nhấc tay lên cao rồi sang, chạy thật không chạm', () => {
    const goc = tim(B5, [150, 60, 45], 'khop').r.cach!.goc, chan = { ...B5, mon: [...B5.mon, hop('HG9', [130, 130, 0], { dai: 40, rong: 40, cao: 100 })] }, t = tim(chan, [60, 190, 45], 'khop', goc), thoang = tim(B5, [60, 190, 45], 'khop', goc).r; expect(thoang.nhac).toBe(false); expect(t.r.loi).toBeNull(); expect(t.r.nhac).toBe(true); expect(t.r.chang.length).toBeGreaterThan(1); expect(chay(t.c, t.dh, t.r).d.viec).toBe('xong');
  });
  it('không tránh được thì báo tới được đích nhưng giữa đường chạm hộp nào, và chỉ ra chỗ bắt đầu vướng', () => {
    const goc = tim(B4, [150, 60, 60], 'khop').r.cach!.goc, tuong = { ...B4, mon: [...B4.mon, ...[80, 120, 160, 200, 240, 280].flatMap((r, i) => [0, 60, 120, 180, 240, 300, 360].map((z, j) => hop(`T${i}${j}`, [16 + r * 0.7, 5 + r * 0.72, z], { dai: 40, rong: 40, cao: 60 })))] }, { r } = tim(tuong, [50, 190, 60], 'khop', goc); expect(r.loi?.loai).toBe('duong'); expect(r.loi!.chu).toMatch(/^Tới được đích nhưng giữa đường .*chạm T\d\d|T\d\d chạm/); expect(r.chan).toBeGreaterThan(0); expect(r.duong.length - 1).toBe(r.chan);
  });
  it('bước đi thẳng trong chuỗi: nhanh quá thì báo số giây cần; không đi được thì báo đổi kiểu', () => {
    const { c, dh } = dung(B5), ds = c.xet.khop, ga = tim(B5, [120, 140, 160]).r.cach!.goc, tt: TuThe[] = [{ id: 'a', ten: 'A', goc: { ...gocCua(ds), ...ga } }, { id: 'b', ten: 'B', goc: tim(B5, [40, 200, 90], 'thang', ga).r.chang[0].goc }], x = xetChuoi(ds, tt, [{ tuThe: 'a', giay: 5 }, { tuThe: 'b', giay: 0.1, thang: true }], false, giayThang(c.xet)); expect(x[1].can).toBeGreaterThan(0.1); expect(x[1].loi).toMatch(/đi thẳng cần ít nhất/); expect(dh).toBeTruthy();
    const c4 = dung(B4).c, y = xetChuoi(c4.xet.khop, [{ id: 'a', ten: 'A', goc: gocCua(c4.xet.khop) }, { id: 'b', ten: 'B', goc: tim(B4, [-88, -55, 40]).r.chang[0].goc }], [{ tuThe: 'a', giay: 5 }, { tuThe: 'b', giay: 5, thang: true }], false, giayThang(c4.xet)); expect(y[1].loi).toMatch(/Quay khớp/);
  });
});
