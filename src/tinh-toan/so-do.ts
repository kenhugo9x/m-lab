import { NGUON, VI_DIEU_KHIEN } from './mach';

/** Viết số đo cho dễ đọc: 0,01406 A → "14,1 mA". */
const tron = (n: number) => { const a = Math.abs(n); return n.toLocaleString('vi-VN', { maximumFractionDigits: a >= 100 ? 0 : a >= 10 ? 1 : 2 }); };
export function vietDo(n: number, donVi: 'V' | 'A' | 'W') {
  if (Math.abs(n) < (donVi === 'V' ? 5e-4 : 5e-7)) return `0 ${donVi}`;
  const a = Math.abs(n);
  if (a >= 1) return `${tron(n)} ${donVi}`;
  return a >= 1e-3 || donVi === 'V' ? `${tron(n * 1e3)} m${donVi}` : `${tron(n * 1e6)} µ${donVi}`;
}
export const vietOm = (r: number) => (r >= 1e6 ? `${tron(r / 1e6)} MΩ` : r >= 1e3 ? `${tron(r / 1e3)} kΩ` : `${tron(r)} Ω`);
/** Điện trở của một món lúc đang chạy: điện trở thì lấy đúng giá trị ghi, món khác lấy điện áp chia dòng điện. */
export function dienTro(loai: string, thongSo: Record<string, string | number>, s: { u: number; i: number }): string {
  if (loai === 'dien-tro') return vietOm(Number(thongSo.giaTri));
  if (NGUON[loai] || loai === 'on-ap' || VI_DIEU_KHIEN[loai]) return '–'; // nguồn cấp điện, không phải vật cản dòng
  return s.u * s.i > 0 && Math.abs(s.i) > 1e-6 ? vietOm(s.u / s.i) : '–';
}
