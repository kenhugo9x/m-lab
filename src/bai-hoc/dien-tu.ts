import type { BaiHoc } from './kieu';

export const BAI_DIEN_TU: BaiHoc[] = [
  {
    id: 'd-quen', ten: 'Dòng điện, pin, điện trở, đèn LED', moTa: 'Hiểu từng món làm gì trước khi lắp.',
    buoc: [
      { ten: 'Dòng điện giống nước chảy', doc: ['Hãy nghĩ dòng điện như nước chảy trong ống.', '**Pin** là máy bơm. **Dây** là ống nước. **Đèn** là bánh xe nước, có nước chảy qua thì quay.', 'Nước phải đi hết một vòng và về lại máy bơm. Điện cũng vậy: phải nối thành **vòng kín** thì đèn mới sáng.'] },
      { ten: 'Pin có hai đầu', doc: ['Đầu **+** gọi là cực dương. Đầu **−** gọi là cực âm.', 'Dòng điện đi ra từ cực dương, qua các món, rồi về cực âm.', '**V** đọc là vôn. Số vôn càng lớn thì pin đẩy càng mạnh. Pin 9 V đẩy mạnh hơn pin 1,5 V.'] },
      { ten: 'Đèn LED có chân dài, chân ngắn', doc: ['**LED** là đèn nhỏ, chỉ cho điện đi qua một chiều.', '**Chân dài** là chân dương, nối về phía cực + của pin.', '**Chân ngắn** là chân âm, nối về phía cực − của pin.', 'Nối ngược thì đèn không sáng.'] },
      { ten: 'Điện trở để làm gì?', doc: ['**Điện trở** giống đoạn ống hẹp, làm nước chảy bớt lại.', 'LED rất nhỏ, điện chảy qua nhiều quá thì cháy. Vì vậy phải có điện trở đứng chung đường với LED.', '**Ω** đọc là ôm. Số ôm càng lớn thì dòng điện càng ít. Điện trở không có cực, nối chiều nào cũng được.'] },
      { ten: 'mA là gì?', doc: ['**mA** đọc là mi-li-ampe, cho biết dòng điện chảy nhiều hay ít.', 'LED loại nhỏ chịu được khoảng 20 mA. Trên 20 mA là bắt đầu nguy hiểm cho đèn.', 'Khi chạy mạch, M-Lab ghi số mA ngay dưới từng món.'], hinh: 'led-sang', ta: 'Mạch LED đang sáng, dòng 15 mA' },
    ],
  },
  {
    id: 'd-led', ten: 'Lắp mạch cho một đèn LED sáng', moTa: 'Đặt 3 món, nối 3 sợi dây, rồi bấm Chạy.',
    buoc: [
      { ten: 'Mở bài mới', doc: ['Bàn đang trống thì bỏ qua bước này.'], lam: ['Bấm **Bài làm**.', 'Bấm **Tạo bài mới**.'], dung: 'bàn trống. Bài cũ vẫn còn trong danh sách.' },
      { ten: 'Đặt pin', lam: ['Bấm **Linh kiện** ở hàng nút dưới cùng.', 'Bấm **Pin 9 V**.'], hinh: 'chon-pin', ta: 'Bấm Pin 9 V', dung: 'một cục pin nằm trên bàn.', may: 'bảng Linh kiện luôn mở ở cột bên trái.' },
      { ten: 'Đặt điện trở và đèn', lam: ['Mở lại **Linh kiện**, bấm **Điện trở**.', 'Mở lại **Linh kiện**, bấm **Đèn LED**.'], hinh: 'ba-mon', ta: 'Ba món đã nằm trên bàn', dung: 'có đủ 3 món. Nằm khác hình cũng được. Muốn dời món nào thì đặt ngón tay lên món đó rồi kéo.', sai: [['Lỡ đặt thừa một món', 'Chạm vào món đó, bấm hình thùng rác ở trên.']] },
      { ten: 'Cách nối dây', doc: ['Chấm tròn nhỏ ở đầu mỗi món gọi là **chân**.', 'Muốn nối dây: bấm chân thứ nhất, rồi bấm chân thứ hai. Không cần kéo.', 'Chân nhỏ quá thì chụm hai ngón tay để phóng to.'] },
      { ten: 'Dây 1: pin tới điện trở', lam: ['Bấm chân **+** của pin.', 'Bấm một đầu của điện trở.'], hinh: 'noi-day', ta: 'Bấm chân 1 rồi chân 2', dung: 'có sợi dây nối pin với điện trở.', sai: [['Bấm nhầm chân', 'Thanh ở trên ghi “Đang nối từ…”. Bấm **Hủy** rồi làm lại.'], ['Nối nhầm dây', 'Bấm mũi tên cong **Hoàn tác** ở trên.']] },
      { ten: 'Dây 2: điện trở tới đèn', lam: ['Bấm đầu còn lại của điện trở.', 'Bấm **chân dài** của LED. Chân này có dấu + và viền đỏ.'], hinh: 'dang-noi', ta: 'Thanh báo đang nối dây', dung: 'dây đi từ điện trở tới đèn.' },
      { ten: 'Dây 3: đèn về pin', lam: ['Bấm **chân ngắn** của LED.', 'Bấm chân **−** của pin.'], hinh: 'noi-xong', ta: 'Mạch đã nối xong', dung: 'dây đi thành một vòng kín: pin, điện trở, đèn, rồi về pin.' },
      { ten: 'Đổi số của điện trở', doc: ['Dùng 470 Ω thì đèn sáng rõ mà vẫn an toàn.'], lam: ['Chạm vào điện trở.', 'Mở **Thông số**, kéo xuống ô **Giá trị**.', 'Sửa số thành **470**.'], hinh: 'doi-470', ta: 'Sửa giá trị điện trở thành 470', dung: 'ô Giá trị ghi 470 Ω.' },
      { ten: 'Chạy mạch', lam: ['Đóng bảng.', 'Bấm **Chạy** ở góc trên bên phải.'], hinh: 'led-sang', ta: 'Đèn LED đang sáng', dung: 'đèn sáng đỏ, có chữ “Mạch chạy bình thường”, mỗi món ghi khoảng **15 mA**.', sai: [['Đèn không sáng', 'Bấm **Kết quả** để đọc lý do. Bài 3 chỉ cách sửa.']] },
      { ten: 'Dừng mạch', doc: ['Muốn sửa mạch thì phải dừng trước, giống như rút điện trước khi sửa đồ thật.'], lam: ['Bấm **Dừng** màu đỏ.'], dung: 'nút đổi lại thành **Chạy** màu xanh.' },
    ],
  },
  {
    id: 'd-loi', ten: 'Mạch không chạy thì tìm lỗi thế nào?', moTa: 'Đọc bảng Kết quả, xem vì sao LED cháy.',
    buoc: [
      { ten: 'Mở một mạch cố ý làm sai', lam: ['Kéo bảng này xuống mục **Bài mẫu có sẵn**.', 'Ở dòng **Pin và LED, thiếu điện trở**, bấm **Mở**.'], hinh: 'mo-mau', ta: 'Bấm Mở ở bài mẫu thiếu điện trở', dung: 'trên bàn chỉ có pin và đèn, không có điện trở.' },
      { ten: 'Chạy để xem chuyện gì xảy ra', lam: ['Đóng bảng, bấm **Chạy**.'], hinh: 'led-chay', ta: 'Đèn và pin bị báo lỗi', dung: 'đèn có khung đỏ và dấu chấm than. Dòng điện là 1,07 A, tức 1070 mA, gấp hơn 50 lần mức đèn chịu được.' },
      { ten: 'Đọc lý do', lam: ['Bấm **Kết quả**.', 'Đọc ô màu đỏ trước, rồi tới ô màu vàng.'], hinh: 'led-loi', ta: 'Bảng Kết quả báo LED thiếu điện trở', dung: 'dòng chữ nói LED thiếu điện trở và nên thêm khoảng 470 Ω. Đèn thật mà nối thế này là cháy.' },
      { ten: 'Ba màu của bảng Kết quả', doc: ['**Ô đỏ là lỗi:** phải sửa, đồ thật có thể hỏng.', '**Ô vàng là cảnh báo:** nên sửa.', '**Ô xám là gợi ý:** mạch chưa làm gì, xem còn thiếu chỗ nào.'] },
      { ten: 'Ba lỗi hay gặp', sai: [['“Chưa có dòng điện chạy”', 'Vòng dây còn hở. Dò từ cực + của pin, đi theo dây xem đứt ở đâu. Có công tắc thì bật lên.'], ['“đang được đấu ngược cực”', 'LED bị quay ngược. Đổi lại: chân dài về phía +, chân ngắn về phía −.'], ['“có nguy cơ cháy”', 'Điện trở nhỏ quá. Tăng số ôm lên, ví dụ 470.']] },
    ],
  },
  {
    id: 'd-cong-tac', ten: 'Bật tắt đèn bằng công tắc', moTa: 'Hiểu mạch hở và mạch kín.',
    buoc: [
      { ten: 'Công tắc là cây cầu', doc: ['**Tắt:** cầu nhấc lên, điện không qua được. Gọi là mạch hở.', '**Bật:** cầu hạ xuống, điện đi qua. Gọi là mạch kín.', 'Công tắc đèn trong nhà bạn cũng làm đúng việc này.'] },
      { ten: 'Mở bài mẫu rồi chạy', lam: ['Kéo bảng này xuống mục **Bài mẫu có sẵn**.', 'Ở dòng **Công tắc bật tắt LED**, bấm **Mở**.', 'Bấm **Chạy**.'], dung: 'đèn chưa sáng, có chữ “Chưa có dòng điện chạy”. Đúng rồi, vì công tắc đang tắt.' },
      { ten: 'Bật công tắc', lam: ['Chạm vào công tắc **CT1**.'], hinh: 'cham-cong-tac', ta: 'Chạm vào công tắc CT1', dung: 'đèn sáng. Mọi món đều ghi 15 mA.' },
      { ten: 'Để ý con số', doc: ['Pin, công tắc, điện trở và đèn đều ghi cùng một số mA.', 'Vì chúng nằm chung một đường. Nước chảy trong một ống thì chỗ nào cũng chảy như nhau. Cách nối này gọi là **nối tiếp**.'], hinh: 'cong-tac-bat', ta: 'Công tắc bật, mọi món 15 mA' },
      { ten: 'Tắt công tắc', lam: ['Chạm vào công tắc lần nữa.', 'Bấm **Dừng** khi xem xong.'], dung: 'đèn tắt, số trở về 0.' },
    ],
  },
  {
    id: 'd-arduino', ten: 'Cho Arduino nháy đèn', moTa: 'Chạy chương trình đầu tiên, rồi tự đổi nhanh chậm.',
    buoc: [
      { ten: 'Arduino là gì?', doc: ['**Arduino** là một máy tính tí hon. Nó làm đúng theo **chương trình** bạn viết.', 'Mỗi chân của nó giống một công tắc mà chương trình bật tắt được.', 'Bài này Arduino bật tắt chân số 13 để đèn nháy.'] },
      { ten: 'Mở bài mẫu', lam: ['Kéo bảng này xuống mục **Bài mẫu có sẵn**.', 'Ở dòng **Arduino làm LED nhấp nháy**, bấm **Mở**.'], hinh: 'mo-arduino', ta: 'Bấm Mở ở bài mẫu Arduino', dung: 'trên bàn có bảng mạch màu xanh, điện trở và đèn.' },
      { ten: 'Chạy thử', lam: ['Bấm **Chạy**.'], hinh: 'arduino-chay', ta: 'Đèn đang sáng nhờ Arduino', dung: 'đèn sáng nửa giây, tắt nửa giây, lặp mãi.' },
      { ten: 'Mở chương trình ra xem', lam: ['Bấm **Dừng**.', 'Chạm vào bảng Arduino màu xanh.', 'Mở **Thông số**, bấm **Lập trình bằng khối lệnh**.'], hinh: 'lap-trinh', ta: 'Bấm Lập trình bằng khối lệnh', dung: 'một trang có các khối màu xếp chồng lên nhau.' },
      { ten: 'Đọc chương trình', doc: ['Đọc từ trên xuống, như đọc danh sách việc nhà:', '1. Bật chân D13: đèn sáng.', '2. Chờ 0,5 giây.', '3. Tắt chân D13: đèn tắt.', '4. Chờ 0,5 giây. Rồi quay lại việc 1.'], hinh: 'so-giay', ta: 'Các khối lệnh nháy đèn' },
      { ten: 'Đổi cho đèn sáng lâu hơn', lam: ['Chạm vào số **0.5** đầu tiên, trong khối “chờ”.', 'Xóa đi, gõ **2**.', 'Bấm **Xong** ở góc trên.'], hinh: 'khoi-xong', ta: 'Số đầu đã đổi thành 2, bấm Xong', dung: 'khối đầu ghi “chờ 2 giây”.' },
      { ten: 'Chạy lại', lam: ['Đóng bảng, bấm **Chạy**.'], dung: 'đèn sáng 2 giây rồi chỉ tắt nửa giây. Bạn vừa tự sửa chương trình.' },
    ],
  },
  {
    id: 'd-servo', ten: 'Cho servo quay', moTa: 'Động cơ giống loại nằm trong khớp robot.',
    buoc: [
      { ten: 'Servo có ba dây', doc: ['**Dây đỏ** đưa điện vào. **Dây đen** đưa điện về.', '**Dây còn lại** là dây lệnh. Arduino gửi lệnh “quay tới 90 độ” qua dây này.', 'Thiếu một dây là servo không quay.'] },
      { ten: 'Mở bài mẫu rồi chạy', lam: ['Kéo bảng này xuống mục **Bài mẫu có sẵn**.', 'Ở dòng **Servo quay qua lại**, bấm **Mở**.', 'Bấm **Chạy**.'], hinh: 'servo-quay', ta: 'Servo đang quay', dung: 'cánh servo quay tới 0, 90 rồi 180 độ, mỗi góc dừng một giây. Số độ ghi ngay dưới servo.' },
      { ten: 'Liên hệ với robot', doc: ['Cánh tay robot là nhiều servo như vậy ghép lại. Mỗi servo là một khớp.', 'Arduino chỉ cần gửi đúng góc cho từng servo là cả cánh tay cử động.'], lam: ['Bấm **Dừng**.', 'Bấm **Robot** ở trên cùng, rồi mở **Hướng dẫn** để học tiếp.'] },
    ],
  },
];
