/** Viết số đo cho dễ đọc: 0,01406 A → "14,1 mA". */
const tron = (n: number) => { const a = Math.abs(n); return n.toLocaleString('vi-VN', { maximumFractionDigits: a >= 100 ? 0 : a >= 10 ? 1 : 2 }); };
export function vietDo(n: number, donVi: 'V' | 'A' | 'W') {
  if (Math.abs(n) < (donVi === 'V' ? 5e-4 : 5e-7)) return `0 ${donVi}`;
  const a = Math.abs(n);
  if (a >= 1) return `${tron(n)} ${donVi}`;
  return a >= 1e-3 || donVi === 'V' ? `${tron(n * 1e3)} m${donVi}` : `${tron(n * 1e6)} µ${donVi}`;
}
