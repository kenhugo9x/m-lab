/** Còi. Thụ động: tấm gốm áp điện, kêu theo đúng tần số bật tắt của chân. Chủ động: có mạch tạo tiếng bên trong, cứ có điện là kêu. */
export const COI = {
  /** Điện dung của tấm gốm (F), cỡ hay gặp ở loại đường kính 12–22 mm; mỗi chu kỳ nạp rồi xả một lần */
  dienDung: 15e-9,
  /** Loại chủ động 5 V: tối đa 30 mA, tiếng 2300 Hz, dùng được 4–8 V theo bảng dữ liệu YMD-12095 */
  dong: 0.03, hz: 2300, uMax: 8, uKeu: 2.5, uTot: 3.6,
};
const TEN = ['Đô', 'Đô thăng', 'Rê', 'Rê thăng', 'Mi', 'Fa', 'Fa thăng', 'Son', 'Son thăng', 'La', 'La thăng', 'Si'];
/** Tên nốt gần nhất, bỏ trống nếu lệch quá một phần tư khoảng giữa hai nốt */
export function tenNot(hz: number) {
  const n = 12 * Math.log2(hz / 440) + 69, g = Math.round(n);
  return hz >= 30 && hz < 5000 && Math.abs(n - g) < 0.26 ? TEN[g % 12] : '';
}
/** Tần số của analogWrite trên từng bo */
export const hzPwm = (bo: string, chan: string) => (bo === 'esp32' ? 1000 : chan === 'D5' || chan === 'D6' ? 980 : 490);
