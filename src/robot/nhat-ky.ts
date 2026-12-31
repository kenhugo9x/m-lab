import type { Chang } from './duong-di';
import type { Goc } from './kieu';
import type { TrangThaiVat } from './xet-dong';

/* Nhớ những gì tay gắp vừa làm từ lần “Thêm vào chuỗi” trước, để bấm Đi tới, Kẹp, Thả trước rồi mới thêm vào chuỗi vẫn đủ các chặng. */
export interface Viec { loai: 'di' | 'kep'; chang: Chang[]; ten: string }
export interface NhatKy { goc0: Goc; vat0: TrangThaiVat; /** Góc khi làm xong việc cuối */ den: Goc; ds: Viec[] }
/** Đi loanh quanh nhiều chỗ rồi mới thêm thì chỉ giữ lần đi cuối; kẹp rồi thả tại chỗ cũng chỉ giữ lần cuối. */
export const gonViec = (ds: Viec[]) => ds.filter((v, i) => ds[i + 1]?.loai !== v.loai);
/** Ghép các việc thành từng chặng, mỗi chặng ghi đủ góc mọi khớp. */
export function thanhChang(goc0: Goc, ds: Viec[]): (Chang & { ten?: string })[] {
  let g = goc0; return ds.flatMap((v) => v.chang.map((c, i) => { g = { ...g, ...c.goc }; return { goc: g, thang: c.thang, ...(v.loai === 'kep' && i === v.chang.length - 1 && { ten: v.ten }) }; }));
}
