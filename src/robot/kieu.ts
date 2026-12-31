export type V3 = [number, number, number];
/** Số liệu lấy từ đâu, luôn hiện cho người dùng thấy. */
export type Nguon = 'hang' | 'tham-khao' | 'chua' | 'tu-chon';
export const TEN_NGUON: Record<Nguon, [string, string]> = {
  hang: ['Nhà sản xuất', 'Lấy từ tài liệu của hãng.'],
  'tham-khao': ['Tham khảo', 'Lấy từ nơi bán hoặc trang kỹ thuật, có thể lệch 1 đến 3 mm tùy lô hàng.'],
  chua: ['Chưa xác minh', 'Chưa tìm được tài liệu chắc chắn. Hãy đo món thật rồi sửa lại.'],
  'tu-chon': ['Tự chọn', 'Món này tự cắt hoặc in, không có cỡ chuẩn. Bạn đặt số nào cũng được.'],
};

export type KichThuoc =
  | { id: string; ten: string; kieu: 'so'; macDinh: number; min: number; max: number; nguon: Nguon; link?: string; /** Giá trị của khớp bên trong món (tay gắp), không phải cỡ */ khop?: boolean; /** Bỏ trống là mm */ donVi?: string; giaiThich?: string; /** Số dùng cho bài lưu trước khi có kích thước này */ cu?: number }
  | { id: string; ten: string; kieu: 'chon'; macDinh: string; luaChon: [string, string][]; nguon: Nguon; link?: string; giaiThich?: string; cu?: string };
export type KT = Record<string, number | string>;

/** Khối hình đơn giản. `p` là tâm mặt đáy (riêng quả cầu là tâm), `r` là góc xoay theo độ quanh X, Y, Z. */
export type Khoi = { p?: V3; r?: V3; m: string; /** Dây mềm hoặc nét trang trí, không tính khi xét xuyên nhau */ mem?: boolean } & (
  | { k: 'hop'; s: V3 }
  | { k: 'tru'; d: number; d2?: number; h: number; canh?: number }
  | { k: 'bi'; d: number }
  | { k: 'tam'; s: V3; bo?: number; tron?: boolean; lo?: [x: number, y: number, d: number][]; khe?: [x: number, y: number, dai: number, rong: number][] });

/** Lỗ bắt vít, thân vít, ren, trục, lỗ trục, mặt lắp của động cơ, chỗ lắp động cơ. */
export type LoaiDiem = 'lo' | 'than-vit' | 'ren-ngoai' | 'ren-trong' | 'truc' | 'lo-truc' | 'bich' | 'hoc';
export type KieuTruc = 'tron' | 'D' | '2D' | 'rang-21' | 'rang-25';
/** Mẫu lỗ của mặt lắp động cơ: hai hàng lỗ cách nhau a (dài) và b (ngang), cỡ thân phải lọt qua. */
export interface MauLo { a: number; b: number; dai?: number; rong?: number; vong?: number; lech?: number }
export interface Diem {
  id: string;
  ten: string;
  loai: LoaiDiem;
  p: V3;
  /** Hướng chĩa ra ngoài */
  n: V3;
  /** Hướng làm mốc 0 độ, vuông góc với n */
  t: V3;
  /** Cỡ ren (M3 là 3) hoặc đường kính trục, mm */
  co: number;
  kieu?: KieuTruc;
  /** Phần dài của trục, ren hoặc độ sâu lỗ trục */
  dai?: number;
  /** Lỗ trục thông suốt hai đầu */
  xuyen?: boolean;
  mau?: MauLo;
  /** Trục tự quay được (động cơ), kèm giới hạn góc */
  quay?: { min: number; max: number; giua: number };
}

export interface LoaiMon {
  loai: string;
  ten: string;
  kyHieu: string;
  nhom: string;
  chucNang: string;
  luuY?: string;
  kichThuoc: KichThuoc[];
  thongSo: { ten: string; giaTri: string; nguon: Nguon; link?: string }[];
  hinh(k: KT): Khoi[];
  /** Phần cử động bên trong món, ví dụ hai ngón của tay gắp */
  dong?(k: KT): { hinh: Khoi[]; dich: V3; /** Góc xoay quanh Z, độ */ goc?: number }[];
  diem(k: KT): Diem[];
}

export type KieuKhop = 'co-dinh' | 'xoay' | 'truot';
export interface Khop { kieu: KieuKhop; gt: number; min: number; max: number }
export interface Gan {
  cha: string;
  diemCha: string;
  diemCon: string;
  /** Góc lắp, độ */
  goc: number;
  /** Trục hoặc vít cắm sâu bao nhiêu mm */
  sau: number;
  khop: Khop;
}
export interface Mon {
  id: string;
  loai: string;
  ten: string;
  kt: KT;
  /** Vị trí và hướng trên bàn. Món đang gắn thì tính theo món cha, hai số này chỉ dùng khi đứng riêng. */
  p: V3;
  q: [number, number, number, number];
  gan?: Gan;
  /** Vật liệu do người dùng chọn, không có thì theo mặc định của loại món */
  vl?: VatLieu;
  /** Khối lượng riêng tự nhập, g/cm³. Có số này thì không dùng số của vật liệu. */
  rho?: number;
  /** Số gam người dùng cân được rồi nhập */
  nang?: number;
  /** Mô-men tối đa của servo do người dùng nhập, kg·cm */
  luc?: number;
}
export type VatLieu = 'nhua' | 'mica' | 'go' | 'nhom' | 'thep';
/** Giá trị các khớp theo mã khớp: độ với khớp xoay, mm với khớp trượt và tay gắp. */
export type Goc = Record<string, number>;
/** Hướng của tay gắp khi tới điểm. */
export type HuongTay = 'tu-chon' | 'xuong' | 'ngang';
export interface TuThe { id: string; ten: string; goc: Goc; /** Tư thế được tính từ một điểm: tâm kẹp tới đâu, tay hướng nào */ diem?: { p: V3; huong: HuongTay } }
export interface Buoc { tuThe: string; /** Số giây để đi từ tư thế trước tới tư thế này */ giay: number; /** Tâm kẹp đi theo đường thẳng thay vì mọi khớp quay đều */ thang?: true }
/** Một động cơ trên robot ghép với một động cơ trong bài mạch điện. */
export interface Cap { lk: string; ten: string; loai: string }
export interface Ghep { bai: string; tenBai: string; noi: Record<string, Cap> }
/** Phần điều khiển của robot. Bài lưu từ bản 0.4.3 trở về trước không có phần này. */
export interface DieuKhien { tenKhop: Record<string, string>; tuThe: TuThe[]; chuoi: Buoc[]; lap: boolean; ghep?: Ghep;
  /** Điện áp cấp cho servo, dùng khi chưa chạy mạch. Không ghi là 4,8 V */ dienAp?: number;
  /** Đế bắt chặt vào bàn */ batChat?: boolean;
  /** Tắt cảnh báo sức nặng và không dừng khi servo quá tải */ tatCanh?: boolean;
  /** Hộp không rơi, như bản 0.5.0 */ tatRoi?: boolean }
export interface BanRobot { /** 1: tới bản 0.4.3. 2: thêm phần điều khiển. 3: thêm khối lượng, vật liệu, mô-men. 4: thêm điểm đích và kiểu đi thẳng */ phienBan: 1 | 2 | 3 | 4; mon: Mon[]; dk?: DieuKhien }
