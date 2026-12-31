# M-Lab – Phòng thí nghiệm ảo

Ứng dụng web tiếng Việt để thiết kế và thử mạch điện, robot trước khi mua linh kiện. Chạy trên máy tính và điện thoại, dùng được khi không có mạng.

**Mở ứng dụng:** https://kenhugo9x.github.io/m-lab/

## Đang có (Giai đoạn 3A)

- 31 loại linh kiện, có vôn kế và ampe kế, kéo thả, nối dây, xoay, đổi thông số.
- Chạm gần chân là nhận chân đó, chân sát nhau thì có bảng chọn; đổi được đầu dây đã nối.
- Kéo linh kiện thả lên breadboard thì chân tự cắm vào lỗ; dời bảng thì các món đi theo.
- Tự lưu bài trên máy, sao lưu và mở lại bằng tệp.
- Cài lên điện thoại, máy tính như một ứng dụng.

- Bấm Chạy để tính điện áp, dòng điện, công suất (ngspice) và báo lỗi đấu nối bằng tiếng Việt.
- Báo thiếu điện trở cho LED, đấu ngược cực, nối sai vị trí, chỗ còn hở. Bảng số đo có V, A, Ω, W.
- Ngắt (attachInterrupt): chân đổi mức là xử lý ngay, kể cả lúc chương trình đang chờ.
- 17 bài mẫu mở sẵn để thử.
- Lập trình Arduino Uno, ESP32 bằng khối lệnh, xuất mã cho Arduino IDE.
- Viết mã C++ ngay trong ứng dụng, chạy không cần mạng: các lệnh Arduino thường dùng, String, mảng, struct, hàm, Serial, thư viện DHT. Lỗi được báo bằng tiếng Việt kèm số dòng.
- WiFi cho ESP32: nối router ảo hoặc tự phát WiFi, mở máy chủ web; thử bằng điện thoại ảo trong bảng Kết quả. Có khối lệnh và mã C++.
- Bluetooth cho ESP32: điện thoại ảo kết nối, gửi và nhận chữ.
- Cảm biến giả lập được: DHT22, quang trở, HC-SR04, PIR.
- Arduino, ESP32, DHT22, HC-SR04, cảm biến ánh sáng tiêu thụ dòng khác nhau giữa lúc nghỉ và lúc đo, phát sóng (số điển hình theo bảng dữ liệu; đợt phát ngắn được giữ 0,2 giây để kịp thấy).
- Servo SG90: đọc xung trên dây lệnh, quay đúng góc theo tốc độ thật, dòng khác nhau lúc quay và lúc giữ yên. Có khối lệnh, thư viện Servo và ESP32Servo.
- Màn hình LCD 16×2 loại I2C: nhận từng byte như chip HD44780 (con trỏ, cuộn, chữ tự vẽ, đèn nền). Có khối lệnh, thư viện LiquidCrystal_I2C và Wire để dò địa chỉ.
- Còi thụ động và chủ động, phát tiếng ra loa: `tone`, `noTone`, `ledcWriteTone`, tên nốt trong `pitches.h`, khối phát nốt nhạc.
- Cầu chì đứt nhanh hay chậm tùy mức quá dòng; PIR có thời gian ổn định, giữ tín hiệu và nghỉ.

Tụ điện nạp, xả theo thời gian thật (phương pháp SDIRK2), có biểu đồ điện áp.

Giới hạn: Bluetooth là loại cổ điển (BluetoothSerial), chưa có BLE. WiFi, Bluetooth của ESP32 là sóng ảo trong ứng dụng (một router ảo, hoặc ESP32 tự phát), không nối ra mạng thật; chưa có HTTPClient, MQTT. Mã C++ được ứng dụng tự đọc và chạy (không biên dịch), chưa có con trỏ, class tự viết, LCD loại 16 chân.

### Phòng Robot 3D

- Bàn 3D theo mm (Three.js), chỉ tải khi mở phòng. 32 loại món: servo, cánh servo, giá đỡ, khung, ốc vít, ống đệm, N20, động cơ bước, bánh xe, trục, khớp nối, tay gắp, ESP32, Arduino.
- Mỗi kích thước ghi rõ nguồn: nhà sản xuất, tham khảo, chưa xác minh, tự chọn. Sửa được theo món thật.
- Lắp bằng điểm nối thật (lỗ vít, trục, mặt lắp). Không vừa thì báo lý do. Khớp cố định, xoay, trượt có giới hạn.
- Lưu riêng trong kho `m-lab-robot`, tệp sao lưu `.mlab-robot.json`. Hai mẫu bắt đủ ốc: cánh tay 3 khớp, xe hai bánh.
- Báo đỏ khi hai món xuyên vào nhau, kèm tên hai món và độ sâu. Servo lắp dưới tay gắp thì kéo được ngón.
- Chưa có: trọng lực, va đập (các món đẩy nhau), sức nâng, cho chương trình Arduino điều khiển robot, cơ cấu khép vòng, nhập xuất mô hình 3D.

Chưa có: cơ khí, tự động hóa, danh sách vật tư.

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
| `src/khoi-lenh` | Khối lệnh, thông dịch, xuất mã Arduino; `cpp/` đọc và chạy mã C++ |
| `src/linh-kien` | Dữ liệu và hình linh kiện |
| `src/phong-dien-tu` | Bàn thiết kế, dây điện |
| `src/robot` | Phòng Robot: dữ liệu món, điểm nối, lắp ráp, bàn 3D |
| `src/tinh-toan` | Tính toán, không chứa giao diện |
| `src/luu-tru` | Lưu trên máy, tệp sao lưu |
| `kiem-thu` | Kiểm thử tự động |

Quy tắc dữ liệu: khi đổi cấu trúc bài làm, thêm phiên bản mới kèm bước chuyển đổi, không sửa phiên bản cũ.

Hình linh kiện dùng [wokwi-elements](https://github.com/wokwi/wokwi-elements) (giấy phép MIT). Tính mạch bằng [ngspice](https://ngspice.sourceforge.io) qua eecircuit-engine; `cong-cu/chuan-bi-ngspice.mjs` rút gọn gói này sau khi cài. Khối lệnh dùng [Blockly](https://github.com/google/blockly). Giấy phép đầy đủ nằm trong `giay-phep.txt` của ứng dụng.
