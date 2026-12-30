import type { Edge, Node } from '@xyflow/react';

/** Mức độ mô phỏng, luôn hiện cho người dùng thấy. */
export type MucDo = 'xem' | 'dieu-khien' | 'tinh-toan';
export type LoaiChan = 'duong' | 'am' | 'tin-hieu' | 'thuong';
export type GiaTri = string | number;
export type Xoay = 0 | 90 | 180 | 270;

export interface Chan {
  id: string;
  ten: string;
  x: number;
  y: number;
  loai: LoaiChan;
}

export type ThongSo =
  | { id: string; ten: string; kieu: 'so'; macDinh: number; donVi: string; min: number; max: number; giaiThich?: string }
  | { id: string; ten: string; kieu: 'chon'; macDinh: string; luaChon: [giaTri: string, ten: string][]; giaiThich?: string };

export interface LinhKien {
  loai: string;
  ten: string;
  /** Tiền tố nhãn, ví dụ R → R1, R2 */
  kyHieu: string;
  nhom: string;
  moTa: string;
  luuY?: string;
  mucDo: MucDo;
  rong: number;
  cao: number;
  chan: Chan[];
  thongSo: ThongSo[];
}

export type DuLieuNut = { loai: string; ten: string; xoay: Xoay; thongSo: Record<string, GiaTri> };
export type NutLK = Node<DuLieuNut, 'lk'>;
export type DayLK = Edge<{ mau: string }, 'day'>;

export interface BanThietKe {
  phienBan: 1;
  linhKien: { id: string; loai: string; ten: string; x: number; y: number; xoay: Xoay; thongSo: Record<string, GiaTri> }[];
  day: { id: string; tu: [string, string]; den: [string, string]; mau: string }[];
}
