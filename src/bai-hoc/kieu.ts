/** Một bước trong bài học. Chữ nằm giữa hai dấu ** sẽ in đậm, dùng cho tên nút. */
export interface BuocHoc {
  ten: string;
  /** Giải thích, đọc để hiểu */
  doc?: string[];
  /** Việc cần làm, mỗi dòng một việc */
  lam?: string[];
  /** Tên tệp trong thư mục hinh, không có đuôi */
  hinh?: string;
  ta?: string;
  /** Làm đúng thì thấy gì */
  dung?: string;
  /** Khi làm không được: [bạn thấy gì, sửa thế nào] */
  sai?: [string, string][];
  /** Chỗ khác khi dùng máy tính */
  may?: string;
}
export interface BaiHoc { id: string; ten: string; moTa: string; buoc: BuocHoc[] }
