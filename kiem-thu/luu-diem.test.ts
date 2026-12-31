import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { chuanHoaDk, chupTuThe, dichTuThe, xetChuoi } from '../src/robot/dieu-khien';
import { giayThang } from '../src/robot/doan';
import { DongHoc } from '../src/robot/dong-hoc';
import { DongTac } from '../src/robot/dong-tac';
import type { DieuKhien } from '../src/robot/kieu';
import { docTep, xuatTep } from '../src/robot/luu';
import { dungCanhTay } from '../src/robot/mau';
import { MAU_DU } from '../src/robot/mau-day-du';
import { SucNang, vatToiDa, xetCaChuoi } from '../src/robot/suc-nang';
import { VAT_TRONG, XetDong } from '../src/robot/xet-dong';

const MAU = MAU_DU.find((m) => m.ten === 'Gắp theo điểm')!;
const chayHet = (lan = 1) => { const { mon, dk } = MAU.tao(), xet = new XetDong(mon), d = new DongTac(xet, {}, VAT_TRONG, dk.chuoi, dk.tuThe, false, { can: new SucNang(mon, dk), roi: true }), giu: number[] = []; for (let i = 0; i < 9000 * lan && d.viec === 'chay'; i++) { d.buoc(1 / 60); giu.push(Object.keys(d.vat.kep).length); } return { mon, dk, d, giu }; };

describe('Bài mẫu Gắp theo điểm', () => {
  it('mỗi tư thế đưa tâm kẹp tới đúng điểm đã ghi, tay chúc xuống', () => { const { mon, dk } = MAU.tao(), xet = new XetDong(mon), dh = DongHoc.tao(xet) as DongHoc, co = dk.tuThe.filter((t) => t.diem); expect(co).toHaveLength(8); for (const t of co) { const f = dh.xuoi(dh.q(dichTuThe(xet.khop, t))); expect(f.p.distanceTo(new Vector3(...t.diem!.p)), t.ten).toBeLessThan(0.5); expect(f.a.z).toBeLessThan(-0.999); } });
  it('chuỗi hợp lệ, chạy hết: gắp hộp, đặt sang chỗ mới, hộp nằm trên bàn', () => { const { mon, dk, d, giu } = chayHet(); expect(xetChuoi(new XetDong(mon).khop, dk.tuThe, dk.chuoi, true, giayThang(new XetDong(mon))).filter((x) => x.loi)).toEqual([]); expect(d.loi).toBe(''); expect(d.cham).toEqual([]); expect(d.viec).toBe('xong'); expect(Math.max(...giu)).toBe(1); const p = d.vat.cho['hop-1'].p; expect(Math.hypot(p[0] - 45, p[1] - 167)).toBeLessThan(3); expect(p[2]).toBeLessThan(0.6); });
  it('bật Lặp lại: hộp về chỗ cũ giữa các vòng nên vòng nào cũng gắp được', () => { const { mon, dk } = MAU.tao(), xet = new XetDong(mon), d = new DongTac(xet, {}, VAT_TRONG, dk.chuoi, dk.tuThe, true, { can: new SucNang(mon, dk), roi: true }, VAT_TRONG); let vong = 0, gap = 0, cu = 0, dangCam = false; for (let i = 0; i < 9000 && d.viec === 'chay' && vong < 3; i++) { d.buoc(1 / 60); const cam = !!Object.keys(d.vat.kep).length; if (cam && !dangCam) gap++; dangCam = cam; if (d.i < cu) { vong++; expect(d.vat.cho['hop-1']).toBeUndefined(); } cu = d.i; } expect([d.viec, vong, gap]).toEqual(['chay', 3, 3]); });
  it('chạy lại từ đầu thì ra đúng góc cũ', () => { const a = chayHet().d, b = chayHet().d; expect(a.goc).toEqual(b.goc); expect(a.vat.cho).toEqual(b.vat.cho); });
  it('phần xét cả chuỗi và vật nặng tối đa hiểu bước đi thẳng', () => { const { mon, dk } = MAU.tao(), s = new SucNang(mon, dk), r = xetCaChuoi(s, dk, {}, VAT_TRONG); expect(r.buoc).toHaveLength(9); expect(Math.max(...r.buoc.map((b) => b.tai.pct!))).toBeLessThan(100); expect(vatToiDa(s, dk)!.toi100).toBeGreaterThan(20); });
});

describe('Lưu điểm vào bài, phiên bản 4', () => {
  it('xuất ra tệp rồi đọc lại còn nguyên điểm, hướng tay, kiểu đi thẳng và góc', () => { const { mon, dk } = MAU.tao(), chu = xuatTep('Gắp', mon, dk), r = docTep(chu); expect(JSON.parse(chu).phienBan).toBe(4); expect(r.dk.tuThe).toEqual(dk.tuThe); expect(r.dk.chuoi).toEqual(dk.chuoi); expect(r.dk.batChat).toBe(true); });
  it('đọc được bài phiên bản 1, 2, 3 và không tự thêm gì vào tư thế cũ', () => { const { mon, dk } = dungCanhTay(4); for (const phienBan of [1, 2, 3]) { const r = docTep(JSON.stringify({ ungDung: 'M-Lab Robot', phienBan, ten: 'cũ', mon, ...(phienBan > 1 && { dk }) })); expect(r.mon).toHaveLength(mon.length); if (phienBan > 1) { expect(r.dk.tuThe).toEqual(dk.tuThe); expect(r.dk.chuoi).toEqual(dk.chuoi); expect(JSON.stringify(r.dk)).not.toMatch(/diem|thang/); } } });
  it('điểm bị hỏng thì bỏ điểm, giữ góc khớp', () => { const g = { a: 10 }, r = chuanHoaDk({ tuThe: [{ id: '1', ten: 'A', goc: g, diem: { p: [1, null, 3] } }, { id: '2', ten: 'B', goc: g, diem: { p: [1, 2, 3], huong: 'la' } }, { id: '3', ten: 'C', goc: g, diem: 5 }], chuoi: [{ tuThe: '1', giay: 1, thang: 'có' }] } as unknown as DieuKhien); expect(r.tuThe).toEqual([{ id: '1', ten: 'A', goc: g }, { id: '2', ten: 'B', goc: g, diem: { p: [1, 2, 3], huong: 'tu-chon' } }, { id: '3', ten: 'C', goc: g }]); expect(r.chuoi).toEqual([{ tuThe: '1', giay: 1 }]); });
  it('góc làm tròn khi lưu vẫn đưa tâm kẹp lệch dưới 0,1 mm', () => { const { mon } = dungCanhTay(6), xet = new XetDong(mon), dh = DongHoc.tao(xet) as DongHoc, r = dh.giai(new Vector3(60, 170, 90), dh.gocNghi()); expect(r.dat).toBe(true); expect(new Vector3(...dh.tam(chupTuThe(xet.khop, dh.goc(r.q)))).distanceTo(r.p)).toBeLessThan(0.1); });
});
