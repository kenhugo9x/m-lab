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

/** Chương trình khối lệnh, đúng dạng Blockly lưu ra. */
export interface Khoi { type: string; id?: string; fields?: Record<string, any>; inputs?: Record<string, { block?: Khoi; shadow?: Khoi }>; next?: { block?: Khoi }; extraState?: any; x?: number; y?: number }
export interface ChuongTrinh { blocks?: { languageVersion?: number; blocks?: Khoi[] }; variables?: { name: string; id: string }[];
  /** Mã C++ tự viết, và đang chạy bằng khối lệnh hay bằng mã */
  ma?: string; dung?: 'khoi' | 'ma' }

/** Linh kiện đang cắm trên breadboard: mã bảng, và mỗi chân nằm ở lỗ nào. */
export interface Cam { bang: string; lo: Record<string, string> }
export type DuLieuNut = { cam?: Cam; loai: string; ten: string; xoay: Xoay; thongSo: Record<string, GiaTri>; chuongTrinh?: ChuongTrinh };
export type NutLK = Node<DuLieuNut, 'lk'>;
export type DayLK = Edge<{ mau: string }, 'day'>;

export interface BanThietKe {
  /** 1: Giai đoạn 1. 2: thêm chương trình khối lệnh và thông số mới. 3: thêm cắm breadboard và mã C++. Bản cũ luôn mở được, xem luu-tru/tep.ts */
  phienBan: 1 | 2 | 3;
  linhKien: { id: string; loai: string; ten: string; x: number; y: number; xoay: Xoay; thongSo: Record<string, GiaTri>; chuongTrinh?: ChuongTrinh; cam?: Cam }[];
  day: { id: string; tu: [string, string]; den: [string, string]; mau: string }[];
}
