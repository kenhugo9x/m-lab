import { create } from 'zustand';

export type Phong = 'robot' | 'dien-tu';
/** Nhớ bài đang học và bước đang đọc, để đóng bảng ra làm rồi mở lại vẫn đúng chỗ. */
interface Nho { mo: Partial<Record<Phong, string>>; buoc: Record<string, number>; xong: string[] }
const KHOA = 'm-lab-bai-hoc', TRONG: Nho = { mo: {}, buoc: {}, xong: [] };
function doc(): Nho {
  try { const d = JSON.parse(localStorage.getItem(KHOA) ?? '{}') as Partial<Nho>; return { mo: { ...d.mo }, buoc: { ...d.buoc }, xong: Array.isArray(d.xong) ? d.xong : [] }; } catch { return TRONG; }
}
export const dungNho = create<Nho>(doc);
dungNho.subscribe((s) => { try { localStorage.setItem(KHOA, JSON.stringify(s)); } catch { /* máy không cho lưu thì chỉ nhớ tới khi tắt ứng dụng */ } });
export const moBai = (p: Phong, id?: string) => dungNho.setState((s) => ({ mo: { ...s.mo, [p]: id } }));
export const toiBuoc = (id: string, n: number) => dungNho.setState((s) => ({ buoc: { ...s.buoc, [id]: n } }));
export const hocXong = (p: Phong, id: string) => dungNho.setState((s) => ({ mo: { ...s.mo, [p]: undefined }, buoc: { ...s.buoc, [id]: 0 }, xong: s.xong.includes(id) ? s.xong : [...s.xong, id] }));
