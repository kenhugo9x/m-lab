import { create } from 'zustand';
import type { Soat } from './ghep';
import type { Goc } from './kieu';
import type { Cham } from './va-cham';
import { VAT_TRONG, type TrangThaiVat } from './xet-dong';

/** Lớp đang thử hoặc đang chạy: góc khớp và chỗ của hộp đè lên bài đã lưu. Không bao giờ tự ghi vào bài. */
export interface Thu {
  goc: Goc; vat: TrangThaiVat;
  viec: 'nghi' | 'nap' | 'chay' | 'tam-dung';
  /** tu-the, chuoi, dong-co: chạy thử động tác. chuong-trinh: chương trình trong bo mạch điều khiển. */
  che: '' | 'tu-the' | 'chuoi' | 'dong-co' | 'chuong-trinh';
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
  ngat?: () => void;
}
export const THU_TRONG = { goc: {}, vat: VAT_TRONG, viec: 'nghi', che: '', buoc: -1, tenBuoc: '', chamLai: false, chamDong: [], loi: '', tin: '', soat: [], daQua: [], rpm: {}, muc: {} } satisfies Omit<Thu, 'ngat'>;
export const dungThu = create<Thu>(() => ({ ...THU_TRONG }));
