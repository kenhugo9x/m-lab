import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { DongHoc, het, SAI } from '../src/robot/dong-hoc';
import { keCham, timCach, xepCach, type BoiCanh, type Cach } from '../src/robot/giai-diem';
import type { DieuKhien, Goc, HuongTay, Mon, V3 } from '../src/robot/kieu';
import { dungCanhTay } from '../src/robot/mau';
import { MAU_DU } from '../src/robot/mau-day-du';
import { SucNang } from '../src/robot/suc-nang';
import { BAN, VAT_TRONG, XetDong, type TrangThaiVat } from '../src/robot/xet-dong';

const canh = ({ mon, dk }: { mon: Mon[]; dk: DieuKhien }, goc: Goc = {}, vat: TrangThaiVat = VAT_TRONG): { c: BoiCanh; dh: DongHoc } => { const xet = new XetDong(mon, goc, vat), dh = DongHoc.tao(xet, vat.cho); if ('loi' in dh) throw new Error(dh.loi); return { c: { xet, suc: new SucNang(mon, dk), dk, goc, vat }, dh }; };
const tim = (r: Parameters<typeof canh>[0], p: V3, huong: HuongTay = 'tu-chon', goc?: Goc) => { const x = canh(r, goc); return { ...x, r: het(timCach(x.c, x.dh, p, huong)) }; };
const B4 = dungCanhTay(4), B6 = dungCanhTay(6), DAI = MAU_DU[2].tao(), hop = (p: V3, kt = {}): Mon => ({ id: 'h', loai: 'hop-gap', ten: 'HG1', kt: { ...ktMacDinh(timLoai('hop-gap')!), ...kt }, p, q: [0, 0, 0, 1] });

describe('Đưa tay gắp tới một điểm: mỗi tình huống một thông báo', () => {
  it('tới được: tâm kẹp nằm đúng điểm, không chạm gì, servo đủ sức, không đổ', () => {
    const { r, c, dh } = tim(B4, [-88, -55, 40]); expect(r.loi).toBeNull(); expect(new Vector3(...r.tam!).distanceTo(new Vector3(-88, -55, 40))).toBeLessThan(SAI); expect(c.xet.cham(r.cach!.goc, r.cach!.vat)).toEqual([]); for (const t of r.cach!.tai) expect(t.pct ?? 0).toBeLessThanOrEqual(100); expect(r.cach!.vung!.viec).not.toBe('do'); expect(dh.tam(r.cach!.goc)[2]).toBeCloseTo(40, 0);
  });
  it('quá xa: nói xa thêm bao nhiêu mm, dời về chỗ gần nhất thì tới được', () => {
    const { r } = tim(B4, [16, 700, 150]); expect(r.loi).toMatchObject({ loai: 'xa' }); const n = Number(/xa hơn tầm với (\d+) mm/.exec(r.loi!.chu)![1]); expect(Math.abs(new Vector3(...r.gan!).distanceTo(new Vector3(16, 700, 150)) - n)).toBeLessThan(1.01); expect(r.cach).toBeNull(); expect(tim(B4, r.gan!).r.so).toBeGreaterThan(0);
  });
  it('vượt giới hạn khớp: gọi đúng tên khớp, góc cần tới và khoảng quay được', () => {
    const { r, dh } = tim(B4, [16, -115, 5]); expect(r.loi).toMatchObject({ loai: 'gioi-han', chu: 'Eo cần quay tới 240 độ, nhưng khớp này chỉ quay được từ 0 đến 180 độ.' });
    // Kiểm lại: cho eo đúng góc đó thì có tư thế tới được
    const ho = het(dh.moiCach(new Vector3(16, -115, 5), dh.gocNghi(), 'tu-chon', true)).ds; expect(ho.some((q) => Math.abs(q[0] - 240) < 1.5)).toBe(true);
  });
  it('sai hướng tay: tới được nhưng không chúc xuống được, chọn Tự chọn thì được', () => { expect(tim(B4, [-88, -55, 40], 'xuong').r.loi).toMatchObject({ loai: 'huong', chu: expect.stringContaining('không chúc xuống được') }); expect(tim(B4, [-88, -55, 40]).r.loi).toBeNull(); });
  it('chúc xuống và nằm ngang được thì đúng hướng', () => { for (const [h, z] of [['xuong', -1], ['ngang', 0]] as const) { const { r, dh } = tim({ ...B6, dk: { ...B6.dk, batChat: true } }, [16, 185, 60], h); expect(r.loi, h).toBeNull(); expect(dh.xuoi(r.cach!.q).a.z).toBeCloseTo(z, 1); } });
  it('chạm mặt bàn: báo đúng món và đưa ra để tô đỏ', () => { const { r } = tim(B4, [-88, -55, 5]); expect(r.loi).toMatchObject({ loai: 'cham', chu: 'TG1 chạm mặt bàn.' }); expect(r.loi!.cham![0]).toMatchObject({ b: BAN }); expect(r.cach).not.toBeNull(); expect(r.an).toBe(0); });
  it('chạm hộp: hộp to chắn đúng chỗ thì báo tên hộp, bỏ hộp ra thì tới được', () => {
    const chan = { ...B4, mon: [...B4.mon, hop([-88, -55, 0], { dai: 60, rong: 60, cao: 80 })] }, { r, c } = tim(chan, [-88, -55, 40]); expect(r.loi?.loai).toBe('cham'); expect(r.loi!.chu).toContain('HG1'); expect(keCham(c, r.loi!.cham!)).toContain('HG1');
  });
  it('servo quá tải: gọi tên servo, phần trăm vượt; tắt cảnh báo thì không chặn', () => {
    const p: V3 = [-192, -115, 220], { r } = tim(DAI, p); expect(r.loi).toMatchObject({ loai: 'qua-tai' }); expect(r.loi!.chu).toMatch(/Khuỷu \(SV3\).*vượt \d+%/); expect(tim({ ...DAI, dk: { ...DAI.dk, tatCanh: true } }, p).r.loi).toBeNull();
  });
  it('dễ đổ: nói đổ về phía nào; bắt chặt đế thì tới được', () => { const p: V3 = [119, 65, 40], { r } = tim(B6, p, 'ngang'); expect(r.loi).toMatchObject({ loai: 'do', chu: expect.stringContaining('đổ về phía') }); expect(r.cach!.vung!.cach).toBeLessThan(0); expect(tim({ ...B6, dk: { ...B6.dk, batChat: true } }, p, 'ngang').r.loi).toBeNull(); });
  it('hộp đang kẹp cũng tính vào sức nặng và đi theo tay', () => {
    const { mon, dk } = MAU_DU[0].tao(), nang = mon.map((m) => (m.id === 'hop-1' ? { ...m, nang: 400 } : m)), g3 = dk.tuThe.find((t) => t.id === 'g3')!.goc, k = new XetDong(nang).gap(g3, VAT_TRONG); expect(Object.keys(k.vat.kep)).toEqual(['hop-1']);
    const x = canh({ mon: nang, dk }, k.goc, k.vat), p = x.dh.tam(k.goc), r = het(timCach(x.c, x.dh, [p[0], p[1], p[2] + 60], 'tu-chon')); expect(r.loi?.loai).toBe('qua-tai'); expect(r.cach!.vat.cho['hop-1'].p[2]).toBeGreaterThan(30);
  });
});

describe('Chọn tư thế tốt nhất', () => {
  it('ưu tiên tư thế an toàn, rồi tới tư thế ít phải quay khớp', () => { const { r, dh } = tim(B6, [16, 185, 120]); expect(r.so).toBeGreaterThan(2); expect(r.ds[0].loi).toBeNull(); const an = r.ds.filter((x) => !x.loi); for (const x of an) expect(r.ds[0].quay).toBeLessThanOrEqual(x.quay + 15); const cu = r.ds.findIndex((x) => x.loi); if (cu >= 0) expect(r.ds.slice(cu).every((x) => x.loi)).toBe(true); expect(xepCach([...r.ds].reverse(), dh.khop)[0].quay).toBeCloseTo(r.ds[0].quay, 5); });
  it('quay gần bằng nhau thì lấy tư thế nhẹ servo hơn, rồi tới tư thế xa giới hạn khớp hơn', () => { const { dh } = canh(B4), tao = (quay: number, pct: number, v: number) => ({ q: [90, 90, 90, v], quay, tai: [{ pct }], loi: null }) as unknown as Cach, a = tao(60, 40, 90), b = tao(62, 20, 90), c = tao(62, 20, 5); expect(xepCach([a, c, b], dh.khop)).toEqual([b, c, a]); });
  it('đang đứng sẵn ở điểm thì không phải quay khớp nào', () => { const { c, dh } = canh(B4), r = het(timCach(c, dh, dh.tam({}), 'tu-chon')); expect(r.cach!.quay).toBeLessThan(0.1); });
});
