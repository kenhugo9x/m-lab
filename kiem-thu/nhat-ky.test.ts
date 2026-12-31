import { describe, expect, it } from 'vitest';
import { gonViec, thanhChang, type Viec } from '../src/robot/nhat-ky';
const di = (n: number): Viec => ({ loai: 'di', chang: [{ goc: { a: n, k: 30 }, thang: false }, { goc: { a: n + 1 }, thang: true }], ten: '' }), kep = (k: number): Viec => ({ loai: 'kep', chang: [{ goc: { k }, thang: false }], ten: k < 20 ? 'Kẹp HG1' : 'Thả HG1' });
describe('Nhớ việc đã làm để thêm vào chuỗi', () => {
  it('đi thử nhiều chỗ thì chỉ giữ lần cuối, kẹp và thả vẫn giữ', () => { const a = di(1), b = di(5), c = kep(14), d = di(9); expect(gonViec([a, b, c, d])).toEqual([b, c, d]); expect(gonViec([kep(14), kep(34)])).toEqual([kep(34)]); });
  it('mỗi chặng ghi đủ góc, độ mở tay gắp được giữ sang chặng sau', () => { expect(thanhChang({ a: 0, k: 24 }, [di(1), kep(14), di(9)])).toEqual([{ goc: { a: 1, k: 30 }, thang: false }, { goc: { a: 2, k: 30 }, thang: true }, { goc: { a: 2, k: 14 }, thang: false, ten: 'Kẹp HG1' }, { goc: { a: 9, k: 30 }, thang: false }, { goc: { a: 10, k: 30 }, thang: true }]); });
});
