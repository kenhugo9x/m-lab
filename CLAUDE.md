# Nguyên tắc làm việc của dự án M-Lab

Do chủ dự án đặt ra. Mọi người và mọi trợ lý sửa mã đều phải theo.

## Làm đâu xong đó
- Hoàn thành hết phần chưa được của giai đoạn hiện tại rồi mới chuyển sang giai đoạn tiếp theo.
- Nhiệm vụ nào xong thì kiểm tra xong nhiệm vụ đó mới làm nhiệm vụ sau.
- Hết một giai đoạn thì báo cáo, dừng lại và chờ chủ dự án xác nhận.
- Phần còn thiếu hoặc còn giới hạn phải nói rõ, không giấu.

## Sửa an toàn
- Đọc mã hiện tại trước khi sửa. Chỉ sửa đúng phần được yêu cầu, không viết lại cả ứng dụng.
- Không xóa chức năng đang chạy, không làm mất bài của người dùng. Trước thay đổi lớn phải có bản sao lưu.
- Đổi cấu trúc bài lưu thì phải đọc được bài cũ.
- Phòng Điện tử và phòng Robot có kho lưu riêng, không ghi đè lên nhau.

## Trung thực
- Không báo hoàn thành khi chưa thật sự kiểm tra. Thử trên điện thoại giả lập thì phải nói là giả lập.
- Không làm nút hay chức năng giả.
- Không bịa thông số. Mỗi số ghi rõ: nhà sản xuất, tham khảo, chưa xác minh hoặc tự chọn, kèm nguồn nếu có.

## Ngôn ngữ và thiết bị
- Giao diện, thông báo, hướng dẫn đều bằng tiếng Việt đơn giản, học sinh lớp 9 hiểu được.
- Chạy được trên Android và máy tính RAM 8 GB, dùng được khi mất mạng.
- Ưu tiên thư viện miễn phí, mã nguồn mở. Three.js chỉ tải khi mở phòng Robot.

## Kiểm tra trước khi đưa lên web
```
npm test
npm run build && npm run test:web
```
Đẩy lên `main` thì GitHub tự kiểm thử và chỉ đưa lên web khi đạt hết. Sau đó phải mở trang thật để kiểm tra.
