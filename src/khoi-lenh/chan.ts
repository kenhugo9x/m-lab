import { timLinhKien } from '../linh-kien/danh-muc';

export type ViecChan = 'ra' | 'manh' | 'vao' | 'nut' | 'analog' | 'ngat';
const UNO_PWM = [3, 5, 6, 9, 10, 11].map((n) => `D${n}`);
const CHI_DOC = ['D34', 'D35', 'VP', 'VN'];

/** Chân nào của bo mạch dùng được cho việc gì. Bỏ các chân dành cho dây USB. */
export function dsChan(bo: string, viec: ViecChan): string[] {
  const tatCa = timLinhKien(bo)!.chan.filter((c) => c.loai === 'tin-hieu').map((c) => c.id);
  if (bo === 'arduino-uno') {
    if (viec === 'manh') return UNO_PWM;
    if (viec === 'ngat') return ['D2', 'D3'];
    if (viec === 'analog') return tatCa.filter((c) => /^A\d$/.test(c));
    return tatCa.filter((c) => /^(D\d+|A\d)$/.test(c) && c !== 'D0' && c !== 'D1');
  }
  if (viec === 'analog') return tatCa.filter((c) => ['D32', 'D33', ...CHI_DOC].includes(c));
  const dung = tatCa.filter((c) => /^(D\d+|VP|VN|TX2|RX2)$/.test(c));
  return viec === 'vao' || viec === 'ngat' ? dung : dung.filter((c) => !CHI_DOC.includes(c));
}
/** Tên chân trên bo → số chân trong mã Arduino. */
export const soChan = (c: string) => ({ VP: '36', VN: '39', TX2: '17', RX2: '16' })[c] ?? c.replace(/^D/, '');
/** Số chân trong mã → tên chân trên bo, không có thì trả về undefined. */
export function chanTuSo(bo: string, n: number): string | undefined {
  const ds = timLinhKien(bo)!.chan.filter((c) => c.loai === 'tin-hieu').map((c) => c.id);
  if (bo === 'arduino-uno') return ds.find((c) => c === (n >= 14 ? `A${n - 14}` : `D${n}`));
  return ds.find((c) => c === (({ 36: 'VP', 39: 'VN', 17: 'TX2', 16: 'RX2', 1: 'TX0', 3: 'RX0' } as Record<number, string>)[n] ?? `D${n}`));
}
