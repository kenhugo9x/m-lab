export const khongDau = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
/** Đọc số người Việt gõ: "4,7" hoặc "4.7". Không hiểu thì trả về null. */
export function docSo(s: string): number | null {
  const t = s.trim().replace(',', '.');
  return /^-?\d+(\.\d+)?$|^-?\.\d+$/.test(t) ? Number(t) : null;
}
export const vietSo = (n: number) => n.toLocaleString('vi-VN', { maximumFractionDigits: 6 });
