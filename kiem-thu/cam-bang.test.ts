import { describe, expect, it } from 'vitest';
import type { BanThietKe, NutLK, Xoay } from '../src/kieu';
import { CAM_DUOC, camVao, viTriLo, xoayTheo } from '../src/linh-kien/cam-bang';
import { DANH_MUC, thongSoMacDinh, timLinhKien, viTriChan } from '../src/linh-kien/danh-muc';
import { docTep, xuatTep } from '../src/luu-tru/tep';
import { taoMangNoi } from '../src/tinh-toan/mang-noi';

const nut = (id: string, loai: string, x: number, y: number, xoay: Xoay = 0): NutLK => ({ id, type: 'lk', position: { x, y }, data: { loai, ten: id, xoay, thongSo: thongSoMacDinh(timLinhKien(loai)!) } });
const ban = (ds: NutLK[]): BanThietKe => ({ phienBan: 3, day: [], linhKien: ds.map((n) => ({ id: n.id, ...n.data, x: n.position.x, y: n.position.y })) });
/** Đặt sao cho chân đầu nằm ở điểm p. */
const datTai = (id: string, loai: string, p: { x: number; y: number }, xoay: Xoay = 0) => { const l = timLinhKien(loai)!, c = viTriChan(l, l.chan[0], xoay); return nut(id, loai, p.x - c.x, p.y - c.y, xoay); };

describe('Cắm linh kiện vào breadboard', () => {
  const B = nut('B', 'breadboard', 100, 100);
  it('mọi món cắm được: đủ chân, mỗi chân một lỗ, chân lệch lỗ không quá 10 điểm, cắm lại không đổi', () => {
    for (const loai of CAM_DUOC) for (const xoay of [0, 90] as Xoay[]) {
      const l = timLinhKien(loai)!; let n = datTai('X', loai, viTriLo(B, 'b3'), xoay), r = camVao([B, n], new Set(['X'])).nut[1];
      for (const lo of ['b8', 'g3', 'e14', 'a16', 'c16', 'f16', 'j3', 'i8', 'd3']) if (!r.data.cam) { n = datTai('X', loai, viTriLo(B, lo), xoay); r = camVao([B, n], new Set(['X'])).nut[1]; }
      expect(r.data.cam, `${loai} xoay ${xoay}`).toBeTruthy();
      expect(new Set(Object.values(r.data.cam!.lo)).size).toBe(l.chan.length);
      for (const c of l.chan) { const p = viTriChan(l, c, xoay), q = viTriLo(B, r.data.cam!.lo[c.id]); expect(Math.hypot(r.position.x + p.x - q.x, r.position.y + p.y - q.y), `${loai}/${c.id}`).toBeLessThan(10); }
      expect(camVao([B, r], new Set(['X'])).nut[1].data.cam).toEqual(r.data.cam);
    }
  });
  it('LED cắm vào hai cột cạnh nhau, chân thông với cột, đúng cực', () => {
    const r = camVao([B, datTai('D', 'led', viTriLo(B, 'c5'))], new Set(['D'])).nut; expect(r[1].data.cam!.lo).toEqual({ am: 'c5', duong: 'c6' });
    const m = taoMangNoi(ban(r)); expect(m.cungDiem(['D', 'am'], ['B', 'a5'])).toBe(true); expect(m.cungDiem(['D', 'duong'], ['B', 'e6'])).toBe(true); expect(m.cungDiem(['D', 'am'], ['D', 'duong'])).toBe(false); expect(m.cungDiem(['D', 'am'], ['B', 'f5'])).toBe(false);
  });
  it('module bốn chân sát nhau giãn ra bốn cột liền nhau', () => {
    const r = camVao([B, datTai('H', 'cam-bien-khoang-cach', viTriLo(B, 'j7'))], new Set(['H'])).nut[1]; const cot = Object.values(r.data.cam!.lo).map((x) => Number(x.slice(1))); expect(cot).toEqual([cot[0], cot[0] + 1, cot[0] + 2, cot[0] + 3]);
  });
  it('lỗ đã có chân khác thì không cắm chồng; ra ngoài bảng thì rút ra', () => {
    const r = camVao([B, datTai('D', 'led', viTriLo(B, 'c5')), datTai('E', 'led', viTriLo(B, 'c6'))], new Set(['D', 'E'])); expect(r.nut[1].data.cam).toBeTruthy(); expect(r.nut[2].data.cam).toBeUndefined(); expect(r.nhan).toContain('đang có chân của D');
    const xa = camVao([B, { ...r.nut[1], position: { x: 700, y: 0 } }], new Set(['D'])).nut[1]; expect(xa.data.cam).toBeUndefined();
  });
  it('xoay bảng thì món cắm xoay theo, vẫn đúng lỗ', () => {
    const [b, d] = camVao([B, datTai('D', 'led', viTriLo(B, 'c5'))], new Set(['D'])).nut, bx: NutLK = { ...b, position: { x: b.position.x + 44, y: b.position.y - 44 }, data: { ...b.data, xoay: 90 } };
    const dx = xoayTheo(d, b, bx); expect(camVao([bx, dx], new Set(['D'])).nut[1].data.cam!.lo).toEqual(d.data.cam!.lo);
  });
  it('sao lưu rồi mở lại vẫn còn cắm; dữ liệu cắm hỏng thì bỏ qua phần cắm', () => {
    const b = ban(camVao([B, datTai('D', 'led', viTriLo(B, 'c5'))], new Set(['D'])).nut); expect(docTep(xuatTep('x', b)).ban.linhKien[1].cam).toEqual(b.linhKien[1].cam);
    const h = structuredClone(b); h.linhKien[1].cam!.lo.am = 'z99'; expect(docTep(xuatTep('x', h)).ban.linhKien[1].cam).toBeUndefined();
  });
  it('danh sách món cắm được đều có trong thư viện', () => { for (const x of CAM_DUOC) expect(DANH_MUC.some((l) => l.loai === x)).toBe(true); });
});
