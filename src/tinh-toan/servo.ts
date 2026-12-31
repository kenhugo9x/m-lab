/** Điện áp tối thiểu để servo chạy được. Bảng dữ liệu ghi 4,8 V; chừa một ít cho dây dẫn làm sụt áp. */
export const SERVO_DU = 4.4;
export interface TrangThaiServo { goc: number; viec: 'khong-dien' | 'cho' | 'quay' | 'giu' }

/** Góc ứng với độ dài xung (µs), theo mức mặc định của thư viện Servo: 544 là 0 độ, 2400 là 180 độ. */
export const gocTuXung = (us: number) => Math.min(180, Math.max(0, ((us - 544) / (2400 - 544)) * 180));
export type LoaiServo = 'sg90' | 'mg90s' | 'mg996r';
/** `giay`: số giây để quay 60 độ ở 4,8 V, `giay6` là ở 6 V. `quay`: dòng khi đang quay (A), số tham khảo chứ không phải số đo. */
export const LOAI_SERVO: Record<LoaiServo, { ten: string; giay: number; giay6: number; quay: number; dong: string; nguon: string }> = {
  sg90: { ten: 'SG90', giay: 0.1, giay6: 0.09, quay: 0.15, dong: 'khoảng 0,1 đến 0,25 A khi quay nhẹ', nguon: 'Số tham khảo theo bảng dữ liệu servo 9 g' },
  mg90s: { ten: 'MG90S', giay: 0.1, giay6: 0.08, quay: 0.15, dong: 'chưa có số của hãng, tạm lấy như SG90', nguon: 'Tốc độ theo trang của hãng Tower Pro, dòng chưa xác minh' },
  mg996r: { ten: 'MG996R', giay: 0.17, giay6: 0.14, quay: 0.7, dong: 'khoảng 0,5 đến 0,9 A khi quay, tới 2,5 A khi bị kẹt (ở 6 V)', nguon: 'Theo bảng dữ liệu MG996R của Tower Pro' },
};
export const layLoaiServo = (loai: unknown) => LOAI_SERVO[loai as LoaiServo] ?? LOAI_SERVO.sg90;
/** Tốc độ quay (độ mỗi giây) theo điện áp. `giay` là số giây cho 60 độ ở 4,8 V mà người dùng nhập. */
export function tocDoServo(v: number, loai: unknown = 'sg90', giay?: number) {
  const l = layLoaiServo(loai), goc = 60 / l.giay, them = 60 / l.giay6 - goc, kep = Math.min(goc * (7 / 6), Math.max(goc * (2 / 3), goc + ((v - 4.8) / 1.2) * them));
  return kep * (l.giay / (giay && giay > 0 ? giay : l.giay));
}
/** Servo chỉ hiểu xung lặp lại khoảng 50 lần mỗi giây và dài chừng 0,4 đến 2,7 mili giây. */
export function xungServo(muc: number, hz?: number): number | null {
  const us = hz && hz >= 40 && hz <= 330 ? (muc / hz) * 1e6 : 0;
  return us >= 400 && us <= 2700 ? us : null;
}
/** Quay về phía góc cần tới trong `giay` giây. */
export function buocServo(goc: number, dich: number, v: number, giay: number, loai?: unknown, giay60?: number) {
  const d = dich - goc, max = tocDoServo(v, loai, giay60) * giay;
  return Math.abs(d) <= max ? dich : goc + Math.sign(d) * max;
}
