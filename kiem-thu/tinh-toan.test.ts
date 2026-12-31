import { describe, expect, it } from 'vitest';
import type { BanThietKe } from '../src/kieu';
import { DANH_MUC, NHOM, kichThuoc, thongSoMacDinh, viTriChan } from '../src/linh-kien/danh-muc';
import { docTep, nangCap, xuatTep } from '../src/luu-tru/tep';
import { taoMangNoi, tienDoBai1 } from '../src/tinh-toan/mang-noi';
import { docSo, khongDau } from '../src/giao-dien/chu';

const lk = (id: string, loai: string) => ({ id, loai, ten: id, x: 0, y: 0, xoay: 0 as const, thongSo: thongSoMacDinh(DANH_MUC.find((l) => l.loai === loai)!) });
const day = (...ds: [string, string, string, string][]) => ds.map(([a, b, c, d], i) => ({ id: `d${i}`, tu: [a, b] as [string, string], den: [c, d] as [string, string], mau: '#c8372d' }));

describe('Danh mục linh kiện', () => {
  it('có ít nhất 15 loại, mã không trùng, nhóm hợp lệ', () => {
    expect(DANH_MUC.length).toBeGreaterThanOrEqual(15);
    expect(new Set(DANH_MUC.map((l) => l.loai)).size).toBe(DANH_MUC.length);
    for (const l of DANH_MUC) expect(NHOM).toContain(l.nhom);
  });
  it.each(DANH_MUC)('$ten: chân không trùng, nằm trong hình ở cả 4 hướng xoay', (l) => {
    expect(new Set(l.chan.map((p) => p.id)).size).toBe(l.chan.length);
    for (const xoay of [0, 90, 180, 270] as const) {
      const k = kichThuoc(l, xoay);
      for (const p of l.chan) {
        const v = viTriChan(l, p, xoay);
        expect(v.x).toBeGreaterThanOrEqual(-0.01); expect(v.x).toBeLessThanOrEqual(k.rong + 0.01);
        expect(v.y).toBeGreaterThanOrEqual(-0.01); expect(v.y).toBeLessThanOrEqual(k.cao + 0.01);
      }
    }
  });
  it('bo mạch và cảm biến số chỉ nhận là điều khiển được, không nhận là tính toán thật', () => expect(DANH_MUC.filter((l) => l.mucDo !== 'tinh-toan').map((l) => l.loai).sort()).toEqual(['arduino-uno', 'cam-bien-chuyen-dong', 'cam-bien-khoang-cach', 'cam-bien-nhiet', 'coi', 'esp32', 'man-hinh-lcd', 'servo']));
});

describe('Điểm nối', () => {
  it('breadboard: a1 thông e1, không thông f1 hay a2', () => {
    const m = taoMangNoi({ phienBan: 1, linhKien: [lk('bb', 'breadboard')], day: [] });
    expect(m.cungDiem(['bb', 'a1'], ['bb', 'e1'])).toBe(true);
    expect(m.cungDiem(['bb', 'a1'], ['bb', 'f1'])).toBe(false);
    expect(m.cungDiem(['bb', 'a1'], ['bb', 'a2'])).toBe(false);
  });
  const ba = [lk('p', 'pin-9v'), lk('r', 'dien-tro'), lk('d', 'led')];
  it('bài 1: đủ dây thì đạt, kể cả đảo đầu điện trở', () => {
    expect(tienDoBai1({ phienBan: 1, linhKien: ba, day: day(['p', 'duong', 'r', '2'], ['r', '1', 'd', 'duong'], ['d', 'am', 'p', 'am']) }).noi).toEqual([true, true, true]);
  });
  it('bài 1: LED ngược chiều thì chưa đạt', () => {
    expect(tienDoBai1({ phienBan: 1, linhKien: ba, day: day(['p', 'duong', 'r', '1'], ['r', '2', 'd', 'am'], ['d', 'duong', 'p', 'am']) }).noi).toEqual([true, false, false]);
  });
  it('bài 1: nối qua breadboard vẫn đạt', () => {
    expect(tienDoBai1({ phienBan: 1, linhKien: [...ba, lk('bb', 'breadboard')], day: day(['p', 'duong', 'bb', 'a1'], ['r', '1', 'bb', 'c1'], ['r', '2', 'bb', 'f5'], ['d', 'duong', 'bb', 'j5'], ['d', 'am', 'p', 'am']) }).noi).toEqual([true, true, true]);
  });
});

describe('Tệp sao lưu', () => {
  const ban: BanThietKe = { phienBan: 3, linhKien: DANH_MUC.map((l, i) => ({ ...lk(`x${i}`, l.loai), x: i * 10, xoay: 90 })), day: day(['x0', 'duong', 'x1', 'am']) };
  it('xuất rồi mở lại giống hệt', () => expect(docTep(xuatTep('Thử', ban))).toEqual({ ten: 'Thử', ban }));
  it.each([
    ['không phải JSON', 'xin chào'], ['tệp khác', '{"a":1}'],
    ['bản mới hơn', JSON.stringify({ ungDung: 'M-Lab', ...ban, phienBan: 4 })],
    ['linh kiện lạ', xuatTep('x', { ...ban, linhKien: [{ ...ban.linhKien[0], loai: 'la' }], day: [] })],
    ['dây trỏ vào chân không có', xuatTep('x', { ...ban, day: day(['x0', 'khong-co', 'x1', 'am']) })],
    ['trùng mã linh kiện', xuatTep('x', { ...ban, linhKien: [ban.linhKien[0], ban.linhKien[0]], day: [] })],
  ])('từ chối %s', (_t, chu) => expect(() => docTep(chu)).toThrow());
  it('bài của Giai đoạn 1 vẫn mở được, giữ nguyên vị trí, dây, thông số cũ và thêm thông số mới', () => {
    const cu = { ...ban, phienBan: 1 as const, linhKien: ban.linhKien.map((l) => (l.loai === 'dien-tro' ? { ...l, thongSo: { giaTri: 330 } } : { ...l, thongSo: {} })) };
    for (const moi of [docTep(xuatTep('Cũ', cu)).ban, nangCap(cu)]) {
      expect(moi.phienBan).toBe(3); expect(moi.day).toEqual(cu.day);
      expect(moi.linhKien.map(({ thongSo, ...l }) => l)).toEqual(cu.linhKien.map(({ thongSo, ...l }) => l));
      expect(moi.linhKien.find((l) => l.loai === 'dien-tro')!.thongSo).toEqual({ giaTri: 330, congSuat: '0.25' });
    }
  });
  it('chương trình khối lệnh được giữ khi sao lưu', () => {
    const b: BanThietKe = { phienBan: 3, linhKien: [{ ...lk('u', 'arduino-uno'), chuongTrinh: { blocks: { languageVersion: 0, blocks: [{ type: 'ml_lap_mai' }] } } }], day: [] };
    expect(docTep(xuatTep('x', b)).ban).toEqual(b);
  });
  it('thông số sai thì về mặc định', () => {
    const b = { ...ban, linhKien: [{ ...lk('r', 'dien-tro'), thongSo: { giaTri: -5 } }], day: [] };
    expect(docTep(xuatTep('x', b)).ban.linhKien[0].thongSo.giaTri).toBe(220);
  });
});

it('đọc số kiểu Việt Nam và tìm không dấu', () => {
  expect(docSo('4,7')).toBe(4.7); expect(docSo('1000')).toBe(1000); expect(docSo('abc')).toBeNull(); expect(docSo('')).toBeNull(); expect(docSo('1.000,5')).toBeNull();
  expect(khongDau('Điện trở')).toBe('dien tro');
});
