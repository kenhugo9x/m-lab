import Dexie, { type EntityTable } from 'dexie';
import { chuanHoaDk } from './dieu-khien';
import type { BanRobot, DieuKhien, Mon } from './kieu';
import { chuanHoa } from './lap-rap';

export interface BaiRobot { id: string; ten: string; suaLuc: number; ban: BanRobot }
/* Kho riêng của phòng Robot. Kho "m-lab" của phòng Điện tử không bị đụng tới. */
const db = new Dexie('m-lab-robot') as Dexie & { bai: EntityTable<BaiRobot, 'id'> };
db.version(1).stores({ bai: 'id, suaLuc' });
export const luuBai = (b: BaiRobot) => db.bai.put(b);
export const docBai = (id: string) => db.bai.get(id);
export const xoaBai = (id: string) => db.bai.delete(id);
export const dsBai = () => db.bai.orderBy('suaLuc').reverse().toArray();

export const xuatTep = (ten: string, mon: Mon[], dk?: DieuKhien) => JSON.stringify({ ungDung: 'M-Lab Robot', phienBan: 2, ten, mon, ...(dk && { dk }) }, null, 1);
export function docTep(chu: string): { ten: string; mon: Mon[]; dk: DieuKhien } {
  let d: any;
  try { d = JSON.parse(chu); } catch { throw new Error('Tệp này không đọc được. Hãy chọn đúng tệp sao lưu robot của M-Lab.'); }
  if (d?.ungDung === 'M-Lab') throw new Error('Đây là bài mạch điện. Hãy mở tệp này ở phòng Điện tử.');
  if (d?.ungDung !== 'M-Lab Robot') throw new Error('Đây không phải tệp sao lưu robot của M-Lab.');
  if (d.phienBan !== 1 && d.phienBan !== 2) throw new Error('Tệp này được tạo từ phiên bản M-Lab mới hơn. Hãy cập nhật ứng dụng rồi thử lại.');
  try { return { ten: String(d.ten || 'Robot mở từ tệp').slice(0, 60), mon: chuanHoa(d.mon), dk: chuanHoaDk(d.dk) }; } catch { throw new Error('Tệp sao lưu bị hỏng nên chưa mở được. Bài hiện tại vẫn giữ nguyên.'); }
}
