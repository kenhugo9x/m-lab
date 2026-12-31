import { describe, expect, it } from 'vitest';
import { ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { DongHoc, het } from '../src/robot/dong-hoc';
import { DongTac } from '../src/robot/dong-tac';
import { timDuong, type Chang } from '../src/robot/duong-di';
import { doNghieng, xemKep } from '../src/robot/kep';
import type { DieuKhien, Goc, Mon, V3 } from '../src/robot/kieu';
import { dungCanhTay } from '../src/robot/mau';
import { MAU_DU } from '../src/robot/mau-day-du';
import { SucNang } from '../src/robot/suc-nang';
import { VAT_TRONG, XetDong, type TrangThaiVat } from '../src/robot/xet-dong';

const hop = (id: string, p: V3, do_ = 0, kt = {}): Mon => ({ id, loai: 'hop-gap', ten: id, kt: { ...ktMacDinh(timLoai('hop-gap')!), ...kt }, nang: 20, p, q: [0, 0, Math.sin(do_ / 114.592), Math.cos(do_ / 114.592)] });
/** Làm đúng như người dùng: chỉ điểm, Đi tới, Kẹp, Thả. */
class Tay {
  goc: Goc = {}; vat: TrangThaiVat = VAT_TRONG; suc: SucNang; constructor(readonly mon: Mon[], readonly dk: DieuKhien) { this.suc = new SucNang(mon, dk); }
  private bo() { const xet = new XetDong(this.mon, this.goc, this.vat), dh = DongHoc.tao(xet, this.vat.cho) as DongHoc; return { xet, dh }; }
  private chay(xet: XetDong, ch: Chang[]) { const d = new DongTac(xet, this.goc, this.vat, ch.map((x, i) => ({ tuThe: `${i}`, giay: 0, ...(x.thang && { thang: true as const }) })), ch.map((x, i) => ({ id: `${i}`, ten: '', goc: x.goc })), false, { can: this.suc, roi: true }); for (let i = 0; i < 9000 && d.viec === 'chay'; i++) d.buoc(1 / 60); this.goc = d.goc; this.vat = d.vat; for (let i = 0; i < 30; i++) this.vat = xet.roi(this.goc, this.vat, 1 / 60); return d.viec; }
  tim(p: V3, h?: Mon) { const { xet, dh } = this.bo(); return het(timDuong({ xet, suc: this.suc, dk: this.dk, goc: this.goc, vat: this.vat }, dh, p, 'tu-chon', 'khop', h)); }
  toi(p: V3, h?: Mon) { const r = this.tim(p, h); return r.loi ? r.loi.chu : this.chay(this.bo().xet, r.chang); }
  kep() { const { xet } = this.bo(), k = xemKep(xet, this.goc, this.vat); if (!k) return 'không có hộp'; const v = this.chay(xet, [{ goc: k.den, thang: false }]); return v; }
  get cam() { return Object.keys(this.vat.kep); }
  cao(id: string) { const { dh } = this.bo(); return dh.tam(this.goc)[2] - this.vat.cho[id].p[2] + 0.2; }
}
const chuyen = (t: Tay, h: Mon) => { expect(t.toi([h.p[0], h.p[1], 25], h)).toBe('xong'); expect(t.cam).toEqual([]); expect(t.kep()).toBe('xong'); expect(t.cam).toEqual([h.id]); expect(t.toi([20, 175, t.cao(h.id)])).toBe('xong'); expect(t.cam).toEqual([h.id]); expect(t.kep()).toBe('xong'); expect(t.cam).toEqual([]); const p = t.vat.cho[h.id].p; expect(Math.hypot(p[0] - 20, p[1] - 175)).toBeLessThan(5); expect(p[2]).toBeLessThan(0.6); expect(t.toi([100, 100, 150])).toBe('xong'); expect(t.vat.cho[h.id].p[2]).toBeLessThan(0.6); };

describe('Tự gắp hộp: chỉ vào hộp, đi tới, kẹp, sang chỗ mới, thả', () => {
  it('bài mẫu Gắp theo điểm và hộp HG2 của Cánh tay gắp đồ', () => { for (const [i, id] of [[3, 'hop-1'], [0, 'hop-2']] as const) { const { mon, dk } = MAU_DU[i].tao(); chuyen(new Tay(mon, dk), mon.find((m) => m.id === id)!); } });
  it('kẹp được cả ba hộp của Cánh tay gắp đồ, kể cả hộp nằm sát giới hạn khớp', () => { const { mon, dk } = MAU_DU[0].tao(); for (const h of mon.filter((m) => m.loai === 'hop-gap')) { const t = new Tay(mon, dk); expect(t.toi([Math.round(h.p[0]), Math.round(h.p[1]), 25], h), h.ten).toBe('xong'); t.kep(); expect(t.cam).toEqual([h.id]); } });
  it.each([[4, 0], [5, 0], [5, 25], [6, 0], [6, 25]])('cánh tay %i khớp, hộp xoay %i độ', (n, do_) => { const { mon, dk } = dungCanhTay(n), h = hop('HG1', [144, 108, 0], do_); chuyen(new Tay([...mon, h], { ...dk, batChat: true }), h); });
  it('hộp nằm xéo mà cánh tay 4 khớp không ôm được: nói xéo bao nhiêu, xoay đúng góc đó thì gắp được', () => { const { mon, dk } = dungCanhTay(4), h = hop('HG1', [60, 170, 0]), l = new Tay([...mon, h], { ...dk, batChat: true }).tim([60, 170, 25], h).loi!; expect(l).toMatchObject({ loai: 'hop', chu: expect.stringMatching(/HG1 đang nằm xéo \d+ độ/) }); const v = hop('HG1', [60, 170, 0], l.xoay!.goc); chuyen(new Tay([...mon, v], { ...dk, batChat: true }), v); });
  it('hộp to hơn độ mở của tay gắp thì nói rõ', () => { const { mon, dk } = dungCanhTay(4), h = hop('HG1', [144, 108, 0], 0, { dai: 60, rong: 60 }); expect(new Tay([...mon, h], dk).tim([144, 108, 25], h).loi!.chu).toMatch(/HG1 rộng 60 mm, tay gắp chỉ mở được \d+ mm/); });
  it('không có hộp giữa hai ngón thì không có gì để kẹp', () => { const { mon, dk } = MAU_DU[3].tao(); expect(new Tay(mon, dk).kep()).toBe('không có hộp'); });
  it.each([4, 5, 6])('cánh tay %i khớp đặt hộp quanh bàn: đặt được thì hộp nằm phẳng, không thì báo trước', (n) => {
    const { mon, dk } = dungCanhTay(n), h = hop('HG1', n === 6 ? [126, 5, 0] : [166, 5, 0]), t = new Tay([...mon, h], { ...dk, batChat: true }), r0 = t.tim([h.p[0], h.p[1], 25], h); if (r0.loi?.xoay) { const a = r0.loi.xoay.goc / 114.592; h.q = [0, 0, Math.sin(a), Math.cos(a)]; } expect(t.toi([h.p[0], h.p[1], 25], h)).toBe('xong'); t.kep(); expect(t.cam).toEqual(['HG1']); const g = t.goc, v = t.vat; let dat = 0;
    for (const R of [140, 170]) for (let a = -30; a <= 120; a += 30) { t.goc = g; t.vat = v; const r = t.toi([Math.round(R * Math.cos(a / 57.3)), Math.round(R * Math.sin(a / 57.3)), t.cao('HG1')]); if (r !== 'xong') { expect(r.length).toBeGreaterThan(10); continue; } expect(t.kep()).toBe('xong'); expect(t.cam).toEqual([]); expect(doNghieng(t.vat.cho.HG1.q)).toBeLessThan(8); expect(t.vat.cho.HG1.p[2]).toBeLessThan(3); dat++; }
    expect(dat).toBeGreaterThan(n === 6 ? 9 : 2);
  }, 60000);
});
