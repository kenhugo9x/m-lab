/** Điện áp tối thiểu để servo chạy được. Bảng dữ liệu ghi 4,8 V; chừa một ít cho dây dẫn làm sụt áp. */
export const SERVO_DU = 4.4;
export interface TrangThaiServo { goc: number; viec: 'khong-dien' | 'cho' | 'quay' | 'giu' }

/** Góc ứng với độ dài xung (µs), theo mức mặc định của thư viện Servo: 544 là 0 độ, 2400 là 180 độ. */
export const gocTuXung = (us: number) => Math.min(180, Math.max(0, ((us - 544) / (2400 - 544)) * 180));
/** Tốc độ quay (độ mỗi giây): 0,1 giây cho 60 độ ở 4,8 V, và 0,09 giây ở 6 V. */
export const tocDoServo = (v: number) => Math.min(700, Math.max(400, 600 + ((v - 4.8) / 1.2) * 66.7));
/** Servo chỉ hiểu xung lặp lại khoảng 50 lần mỗi giây và dài chừng 0,4 đến 2,7 mili giây. */
export function xungServo(muc: number, hz?: number): number | null {
  const us = hz && hz >= 40 && hz <= 330 ? (muc / hz) * 1e6 : 0;
  return us >= 400 && us <= 2700 ? us : null;
}
/** Quay về phía góc cần tới trong `giay` giây. */
export function buocServo(goc: number, dich: number, v: number, giay: number) {
  const d = dich - goc, max = tocDoServo(v) * giay;
  return Math.abs(d) <= max ? dich : goc + Math.sign(d) * max;
}
