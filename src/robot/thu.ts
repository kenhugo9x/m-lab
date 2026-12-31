import { create } from 'zustand';
import type { Soat } from './ghep';
import type { Goc } from './kieu';
import type { Tai } from './suc-nang';
import type { Cham } from './va-cham';
import { DI_TRONG, type DuongDi } from './xe';
import { VAT_TRONG, type TrangThaiVat } from './xet-dong';

/** Lớp đang thử hoặc đang chạy: góc khớp và chỗ của hộp đè lên bài đã lưu. Không bao giờ tự ghi vào bài. */
export interface Thu {
  goc: Goc; vat: TrangThaiVat;
  viec: 'nghi' | 'nap' | 'chay' | 'tam-dung';
  /** tu-the, chuoi, diem, dong-co: chạy thử động tác. chuong-trinh: chương trình trong bo mạch điều khiển. */
  che: '' | 'tu-the' | 'chuoi' | 'diem' | 'dong-co' | 'chuong-trinh';
  buoc: number; tenBuoc: string; chamLai: boolean;
  /** Chỗ va chạm vừa làm robot dừng lại */
  chamDong: Cham[];
  loi: string; tin: string;
  /** Kết quả đối chiếu robot với mạch, và các việc kiểm tra đã qua trước khi chạy chương trình */
  soat: Soat[]; daQua: string[];
  /** Vòng mỗi phút của từng động cơ DC, âm là quay ngược */
  rpm: Record<string, number>;
  /** Mức điện chạy thử động cơ, phần trăm */
  muc: Record<string, number>;
  /** Servo quá tải vừa làm robot dừng */
  tai: Tai | null;
  /** Điện áp đo được ở từng servo khi mạch đang chạy */
  ap: Record<string, number>;
  /** Quãng đường xe đã đi kể từ chỗ đậu */
  xe: DuongDi;
  ngat?: () => void;
}
export const THU_TRONG = { goc: {}, vat: VAT_TRONG, viec: 'nghi', che: '', buoc: -1, tenBuoc: '', chamLai: false, chamDong: [], loi: '', tin: '', soat: [], daQua: [], rpm: {}, muc: {}, tai: null, ap: {}, xe: DI_TRONG } satisfies Omit<Thu, 'ngat'>;
export const dungThu = create<Thu>(() => ({ ...THU_TRONG }));
/** Những gì vẽ thêm trên bàn. Chỉ là cách nhìn, không ghi vào bài. */
export const dungXem = create<{ dauHieu: boolean; theoXe: boolean }>(() => ({ dauHieu: true, theoXe: true }));
