/* Phiếu số liệu của linh kiện: mỗi số có đơn vị, điện áp, nguồn, ngày tra và mức xác minh. Phần tính khối lượng và mô-men lấy số từ đây, không ghi lại ở chỗ khác. */
export type XacMinh = 'hang' | 'noi-ban' | 'mot-bang';
export const TEN_XM: Record<XacMinh, [string, string]> = {
  hang: ['Theo hãng', 'Lấy từ trang hoặc bảng dữ liệu của hãng. M-Lab chưa đo món thật.'],
  'noi-ban': ['Theo nơi bán', 'Lấy từ trang bán hàng, chưa đối chiếu với hãng.'],
  'mot-bang': ['Chưa chắc chắn', 'Các bảng dữ liệu ghi khác nhau hoặc chỉ có một bảng, M-Lab lấy số an toàn hơn.'],
};
export interface SoLieu { loai: string; ten: string; gia: number; donVi: string; /** Vôn */ ap?: number; nguon: string; link: string; /** Ngày M-Lab tra số này */ ngay: string; xm: XacMinh; ghiChu?: string }
export const DOI_CHIEU = 'Hàng cùng tên nhưng khác xưởng, khác đời có thể khác số. Hãy xem đúng bảng dữ liệu của món bạn mua.';
const N = '2026-12-31', P = 'https://www.pololu.com', TP = 'https://towerpro.com.tw/product/mg90s-3/', M9 = 'https://courses.ece.cornell.edu/ece5990/ECE5725_Spring2020_Projects/May_15_Demo/Smart%20Lock/W_pp445_yl656/datasheet/MG996R_Tower-Pro.pdf', S9 = 'https://bit.nkust.edu.tw/~csshieh/teach/111A/mc/datasheet/SG90.pdf', N20 = `${P}/product/2380/specs`;
const s = (loai: string, ten: string, gia: number, donVi: string, nguon: string, link: string, xm: XacMinh = 'hang', them: Partial<SoLieu> = {}): SoLieu => ({ loai, ten, gia, donVi, nguon, link, xm, ngay: N, ...them });
export const SO_LIEU: SoLieu[] = [
  s('servo-sg90', 'Khối lượng', 9, 'g', 'Bảng dữ liệu SG90', S9, 'mot-bang'),
  s('servo-sg90', 'Mô-men tối đa', 1.2, 'kg·cm', 'Mức thấp trong các bảng dữ liệu SG90', S9, 'mot-bang', { ap: 4.8, ghiChu: 'Có bảng ghi 1,8. M-Lab lấy 1,2 cho an toàn.' }),
  s('servo-mg90s', 'Khối lượng', 13.4, 'g', 'TowerPro', TP), s('servo-mg90s', 'Mô-men tối đa', 1.8, 'kg·cm', 'TowerPro', TP, 'hang', { ap: 4.8 }), s('servo-mg90s', 'Mô-men tối đa', 2.2, 'kg·cm', 'TowerPro', TP, 'hang', { ap: 6.6 }),
  s('servo-mg996r', 'Khối lượng', 55, 'g', 'TowerPro', M9), s('servo-mg996r', 'Mô-men tối đa', 9.4, 'kg·cm', 'TowerPro', M9, 'hang', { ap: 4.8 }), s('servo-mg996r', 'Mô-men tối đa', 11, 'kg·cm', 'TowerPro', M9, 'hang', { ap: 6 }),
  s('dong-co-n20', 'Khối lượng', 9.5, 'g', 'Pololu 2380', N20), s('dong-co-n20', 'Tốc độ không tải', 290, 'vòng/phút', 'Pololu 2380', N20, 'hang', { ap: 6 }), s('dong-co-n20', 'Tỉ số hộp số', 75.81, ': 1', 'Pololu 2380', `${P}/product/2380`), s('dong-co-n20', 'Mô-men lúc kẹt trục', 0.78, 'kg·cm', 'Pololu 2380', N20, 'hang', { ap: 6, ghiChu: 'Số suy ra trên lý thuyết, để kẹt trục có thể hỏng động cơ.' }),
  s('dong-co-buoc', 'Khối lượng', 350, 'g', 'Pololu 1200', `${P}/catalog/product/1200`), s('dong-co-28byj', 'Khối lượng', 37, 'g', 'TinyTronics', 'https://www.tinytronics.nl/en/mechanics-and-actuators/motors/stepper-motors/28byj-48-stepper-motor-5v', 'noi-ban'),
  s('banh-xe', 'Khối lượng', 19, 'g', 'Pololu 1090', `${P}/catalog/product/1090`), s('banh-xe-nho', 'Khối lượng', 3, 'g', 'Pololu 1087', `${P}/product/1087/specs`), s('bi-cau', 'Khối lượng', 29.8, 'g', 'Pololu 955 (1,05 oz)', `${P}/product/955`, 'hang', { ghiChu: 'Chưa tính miếng đệm và vít.' }),
  s('arduino-uno', 'Khối lượng', 25, 'g', 'Arduino', 'https://store.arduino.cc/en-de/products/arduino-uno-rev3'),
  s('hop-pin', 'Khối lượng', 14.2, 'g', 'Pololu 1153 (0,5 oz)', 'https://pololu.com/product/1153/specs', 'hang', { ghiChu: 'Hộp trống.' }), s('hop-pin', 'Khối lượng 1 viên pin AA', 23, 'g', 'Energizer E91', 'https://data.energizer.com/pdfs/E91_Max_NA.pdf'),
];
export const soLieu = (loai: string, ten?: string) => SO_LIEU.filter((x) => x.loai === loai && (!ten || x.ten === ten));
