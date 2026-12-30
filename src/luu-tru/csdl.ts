import Dexie, { type EntityTable } from 'dexie';
import type { BanThietKe } from '../kieu';

export interface BaiLam { id: string; ten: string; suaLuc: number; ban: BanThietKe }

const db = new Dexie('m-lab') as Dexie & { bai: EntityTable<BaiLam, 'id'> };
/* Khi đổi cấu trúc dữ liệu: thêm version(2).upgrade(...), không sửa version(1). */
db.version(1).stores({ bai: 'id, suaLuc' });

export const luuBai = (b: BaiLam) => db.bai.put(b);
export const docBai = (id: string) => db.bai.get(id);
export const xoaBai = (id: string) => db.bai.delete(id);
export const dsBai = () => db.bai.orderBy('suaLuc').reverse().toArray();
