# M-Lab – Phòng thí nghiệm ảo

Ứng dụng web tiếng Việt để thiết kế và thử mạch điện, robot trước khi mua linh kiện. Chạy trên máy tính và điện thoại, dùng được khi không có mạng.

**Mở ứng dụng:** https://kenhugo9x.github.io/m-lab/

## Đang có (Giai đoạn 1)

- 18 loại linh kiện, kéo thả, nối dây, xoay, đổi thông số.
- Tự lưu bài trên máy, sao lưu và mở lại bằng tệp.
- Cài lên điện thoại, máy tính như một ứng dụng.

Chưa có: tính điện áp, dòng điện và cảnh báo đấu sai (Giai đoạn 2), robot 3D, cơ khí, tự động hóa, danh sách vật tư.

## Dành cho người lập trình

```
npm ci
npm run dev        # chạy thử
npm test           # kiểm tra phần tính toán và dữ liệu
npm run build && npm run test:web   # kiểm tra trên trình duyệt
```

| Thư mục | Nội dung |
| --- | --- |
| `src/giao-dien` | Khung màn hình, các bảng |
| `src/linh-kien` | Dữ liệu và hình linh kiện |
| `src/phong-dien-tu` | Bàn thiết kế, dây điện |
| `src/tinh-toan` | Tính toán, không chứa giao diện |
| `src/luu-tru` | Lưu trên máy, tệp sao lưu |
| `kiem-thu` | Kiểm thử tự động |

Quy tắc dữ liệu: khi đổi cấu trúc bài làm, thêm phiên bản mới kèm bước chuyển đổi, không sửa phiên bản cũ.

Hình linh kiện dùng [wokwi-elements](https://github.com/wokwi/wokwi-elements) (giấy phép MIT).
