import type { BaiHoc } from './kieu';

const LUU = (ten: string) => [`Bấm **Chi tiết** trong khung nhỏ.`, `Kéo bảng xuống tới ô có chữ mờ “Ví dụ: Trên hộp”. Gõ **${ten}**.`, 'Bấm **Thêm vào chuỗi** đúng một lần.', 'Bấm dấu **✕** ở góc bảng để đóng.'];
const MAY_LUU = 'không có nút Chi tiết. Bạn bấm thẻ **Khớp** ở đầu cột bên phải, rồi gõ tên và bấm **Thêm vào chuỗi**.';
const CHU_DO: [string, string] = ['Khung nhỏ có chữ đỏ', 'Đọc dòng chữ đỏ, rồi bấm nút sửa ngay dưới dòng đó. Bài 6 có giải thích từng dòng.'];

export const BAI_ROBOT: BaiHoc[] = [
  {
    id: 'r-khop', ten: 'Khớp, góc và servo là gì?', moTa: 'Hiểu cánh tay robot có gì, rồi tự kéo thử một khớp.',
    buoc: [
      { ten: 'Robot giống cánh tay của bạn', doc: ['Bạn thử co tay lại. Tay gập được ở khuỷu, xoay được ở vai và cổ tay.', 'Cánh tay robot cũng vậy. Mỗi chỗ gập hoặc xoay được gọi là một **khớp**.', 'Cánh tay trong hình có 6 khớp: eo, vai, khuỷu, cổ tay, xoay cổ tay, gập cổ tay. Trên cùng là **tay gắp** có hai ngón để cầm đồ.'], hinh: 'cac-khop', ta: 'Tên các khớp trên cánh tay robot' },
      { ten: 'Góc là gì?', doc: ['**Góc** cho biết khớp đã quay tới đâu. Góc đo bằng **độ**, viết tắt là °.', 'Hãy nghĩ tới cái thước đo góc hình nửa vòng tròn. Một đầu là 0 độ, chính giữa là 90 độ, đầu kia là 180 độ.', 'Cánh tay mới tạo có mọi khớp ở 90 độ, nên tay đứng thẳng.'], hinh: 'thuoc-goc', ta: 'Thước đo góc từ 0 tới 180 độ' },
      { ten: 'Servo làm gì?', doc: ['**Servo** là động cơ nhỏ nằm ở mỗi khớp. Nó là “bắp thịt” của robot.', 'Quạt điện thì quay mãi. Servo thì khác: bạn bảo 130 độ, nó quay tới đúng 130 độ rồi đứng giữ ở đó.', 'Hình dưới: chỉ đổi góc khớp Vai từ 90 thành 130 độ, cả phần tay phía trên nghiêng theo.'], hinh: 'goc-vai', ta: 'Vai ở 90 độ và vai ở 130 độ' },
      { ten: 'Mỗi khớp làm một việc', doc: ['**Eo** xoay cả cánh tay sang trái, sang phải.', '**Vai** đưa cả cánh tay ngả ra, ngả vào.', '**Khuỷu** gập nửa tay phía trên.', 'Các khớp cổ tay chỉnh hướng của tay gắp. Muốn tay tới được hộp thì nhiều khớp phải quay cùng lúc.'], hinh: 'goc-eo', ta: 'Eo ở 90 độ và eo ở 150 độ' },
      { ten: 'Tạo một cánh tay để tập', lam: ['Kéo bảng này xuống tới mục **Tạo cánh tay robot**.', 'Bấm số **6**.', 'Bấm **Tạo cánh tay 6 khớp**.'], hinh: 'tao-tay', ta: 'Bấm số 6 rồi bấm Tạo cánh tay 6 khớp', dung: 'bảng tự đóng, cánh tay đứng thẳng trên bàn. Bài cũ vẫn còn trong mục **Bài làm**.' },
      { ten: 'Tự tay quay khớp Vai', lam: ['Bấm **Khớp** ở hàng nút dưới cùng.', 'Kéo bảng xuống tới thanh có chữ **Vai**.', 'Đặt ngón tay lên chấm tròn, kéo từ từ sang phải tới khoảng 120 độ.'], hinh: 'keo-vai', ta: 'Kéo thanh của khớp Vai', dung: 'số độ bên phải thay đổi, tay trên bàn nghiêng theo ngón tay bạn.', sai: [['Hiện chữ “Dễ đổ về phía phải”', 'Không sao. Tay đang vươn ra ngoài chân đế. Bài 3 sẽ bắt chặt đế vào bàn.']], may: 'bấm thẻ **Khớp** ở đầu cột bên phải.' },
      { ten: 'Đưa tay về như cũ', lam: ['Đóng bảng bằng dấu **✕**.', 'Bấm **Trả về góc đã lưu** ở khung nhỏ phía dưới.'], hinh: 'tra-ve', ta: 'Bấm Trả về góc đã lưu', dung: 'tay đứng thẳng lại. Kéo thanh chỉ là thử, nên bài của bạn không hỏng.' },
    ],
  },
  {
    id: 'r-diem', ten: 'Điểm, kẹp, thả và chuỗi là gì?', moTa: 'Vì sao robot phải được dạy, và một chuyến gắp gồm những gì.',
    buoc: [
      { ten: 'Vì sao phải dạy robot?', doc: ['Robot không tự biết hộp nằm ở đâu, cũng không biết phải kẹp lúc nào.', 'Giống như cầm tay một em bé tập viết: đưa tay tới đây, dừng, đưa sang kia, dừng. Sau đó em tự làm lại theo đúng thứ tự.', 'Ở nhà máy cũng thế. Người thợ đưa tay robot tới từng chỗ rồi bấm lưu. Sau đó robot mới tự lặp lại.'] },
      { ten: 'Điểm gắp là gì?', doc: ['**Điểm** là một chỗ bạn muốn tay gắp đi tới. Trên bàn nó là **chấm cam**.', 'Mỗi điểm có ba con số. **X** và **Y** cho biết điểm nằm ở đâu trên mặt bàn. **Cao** cho biết điểm cách mặt bàn bao nhiêu.', 'Các số này đo bằng mi-li-mét (mm). 10 mm bằng 1 cm.'], hinh: 'diem', ta: 'Chấm cam là điểm, robot mờ là dáng tay sẽ đứng' },
      { ten: 'Ai tính góc cho từng khớp?', doc: ['Bạn chỉ cần chỉ điểm. M-Lab tự tính xem eo, vai, khuỷu, cổ tay phải quay bao nhiêu độ để tới đó.', '**Robot mờ** cho bạn xem trước dáng tay. Đường chấm xanh là đường tay sẽ đi.', 'Bạn vẫn là người quyết định: gắp ở đâu, đặt ở đâu, lúc nào kẹp, lúc nào thả.'] },
      { ten: 'Kẹp và thả', doc: ['**Kẹp** là hai ngón khép lại để giữ hộp.', '**Thả** là hai ngón mở ra để hộp nằm lại trên bàn.', 'Phải đưa tay tới đúng hai bên hộp trước, rồi mới kẹp. Kẹp khi tay còn ở xa thì chỉ kẹp không khí.'], hinh: 'kep-tha', ta: 'Ngón mở ra và ngón khép lại' },
      { ten: 'Tư thế là gì?', doc: ['**Tư thế** là dáng đứng của cả cánh tay ở một lúc, giống một tấm ảnh chụp.', 'Khi bạn lưu một điểm, M-Lab cất lại góc của mọi khớp và độ mở của hai ngón.', 'Vì vậy Tới hộp và Kẹp hộp là hai tư thế khác nhau. Tay đứng cùng chỗ, nhưng ngón mở khác nhau.'] },
      { ten: 'Chuỗi là gì?', doc: ['**Chuỗi** là nhiều tư thế xếp theo thứ tự. Robot làm từ trên xuống dưới.', 'Giống như công thức nấu ăn: vo gạo, đổ nước, bấm nút. Đảo thứ tự là hỏng.', 'Cánh tay mới tạo có sẵn chuỗi 3 tư thế mẫu: Với tới, Thu tay, Nghỉ. Không có bước kẹp nào, nên khi chạy tay chỉ múa rồi về chỗ cũ.'] },
      { ten: 'Một chuyến gắp có 6 điểm', doc: ['**1. Tới hộp:** tay đứng ở hai bên hộp, ngón mở.', '**2. Kẹp hộp:** ngón khép lại.', '**3. Nhấc lên:** đưa hộp lên cao, để không quẹt vào bàn.', '**4. Đặt hộp:** mang hộp sang chỗ mới và hạ xuống.', '**5. Thả hộp:** ngón mở ra.', '**6. Rút tay lên:** tay rời đi, hộp nằm yên.', 'Hai bài sau, bạn sẽ tự dạy robot đủ 6 điểm này.'] },
    ],
  },
  {
    id: 'r-chuan-bi', ten: 'Chuẩn bị bàn để gắp hộp', moTa: 'Tạo tay, xóa chuỗi mẫu, đặt hộp, bắt chặt đế. Chỉ làm một lần.',
    buoc: [
      { ten: 'Tạo cánh tay 6 khớp', lam: ['Kéo bảng này xuống tới mục **Tạo cánh tay robot**.', 'Bấm số **6**.', 'Bấm **Tạo cánh tay 6 khớp**.'], hinh: 'tao-tay', ta: 'Bấm số 6 rồi bấm Tạo cánh tay 6 khớp', dung: 'một cánh tay mới đứng thẳng trên bàn.', sai: [['Bạn đã tạo cánh tay ở bài 1', 'Dùng luôn cánh tay đó, bấm Bước sau.']] },
      { ten: 'Xóa 3 bước mẫu', doc: ['Chuỗi đang có 3 bước mẫu. Mình xóa đi để dạy bài của mình.'], lam: ['Bấm **Chạy** ở hàng nút dưới cùng.', 'Ở bước số 1, bấm hình **thùng rác**.', 'Bấm thêm 2 lần nữa cho hết 3 bước.'], hinh: 'xoa-buoc', ta: 'Bấm hình thùng rác ở bước 1', dung: 'không còn bước nào, nút **Chạy thử chuỗi** mờ đi. Như vậy là đúng, vì chuỗi đang trống.', sai: [['Lỡ xóa nhầm', 'Đóng bảng, bấm mũi tên cong **Hoàn tác** ở góc trên bên trái.']], may: 'bấm thẻ **Chạy** ở đầu cột bên phải.' },
      { ten: 'Đặt hộp lên bàn', lam: ['Vẫn trong bảng Chạy, kéo xuống mục **Hộp để gắp**.', 'Bấm **Hộp 20 g** đúng một lần.'], hinh: 'hop-20', ta: 'Bấm Hộp 20 g', dung: 'dòng chữ báo đã đặt hộp 20 g lên bàn.' },
      { ten: 'Đợi hộp vào chỗ gắp được', lam: ['Đóng bảng bằng dấu **✕**.', 'Đợi một hai giây.'], hinh: 'hop-tren-ban', ta: 'Hộp HG1 nằm gần chân robot', dung: 'một hộp nhỏ tên **HG1** nằm gần robot. M-Lab tự chọn chỗ tay với tới được.', sai: [['Có hai hộp HG1 và HG2', 'Bạn đã bấm hai lần. Chạm vào HG2, rồi bấm hình thùng rác ở trên.'], ['Không thấy hộp', 'Bấm hình ngôi nhà ở góc phải để đưa góc nhìn về như đầu.']] },
      { ten: 'Bắt chặt đế vào bàn', doc: ['Khi vươn tay, robot dễ ngã về phía trước. Robot ngoài đời cũng được bắt ốc xuống bàn.'], lam: ['Bấm **Khớp**.', 'Kéo xuống mục **Thử sức trước khi mua**.', 'Đánh dấu ô **Đế bắt chặt vào bàn**.'], hinh: 'bat-de', ta: 'Đánh dấu ô Đế bắt chặt vào bàn', dung: 'ô có dấu ✓. Bàn đã sẵn sàng để dạy robot.' },
    ],
  },
  {
    id: 'r-day', ten: 'Dạy robot gắp hộp qua 6 điểm', moTa: 'Bài chính. Chỉ điểm, lưu lại, cho tay đi tới.',
    buoc: [
      { ten: 'Nhớ ba nhịp này', doc: ['Với mỗi chỗ mới, bạn làm ba nhịp:', '**Nhịp 1. Chỉ chỗ:** chạm vào hộp hoặc mặt bàn.', '**Nhịp 2. Lưu lại:** đặt tên rồi bấm Thêm vào chuỗi.', '**Nhịp 3. Cho tay đi tới:** bấm Đi tới.', 'Riêng Kẹp và Thả thì làm ngược lại: bấm nút trước, rồi mới lưu.', 'Bạn cần làm xong bài 3 trước khi bắt đầu bài này.'] },
      { ten: 'Bật chế độ chỉ điểm', lam: ['Bấm **Khớp**.', 'Ở gần đầu bảng, bấm **Chỉ điểm trên bàn**.'], hinh: 'chi-diem', ta: 'Bấm Chỉ điểm trên bàn', dung: 'bảng đóng lại, một khung nhỏ có nút **Đi tới** hiện ở phía dưới bàn.', sai: [['Không thấy nút này', 'Kéo bảng Khớp lên trên cùng. Nếu vẫn không có thì bài đang mở không có cánh tay, hãy làm lại bài 3.']] },
      { ten: 'Điểm 1, Tới hộp: chạm vào hộp', lam: ['Chạm đúng vào **hộp** trên bàn.'], hinh: 'cham-hop', ta: 'Chạm vào hộp', dung: 'khung nhỏ ghi “Gắp được HG1”. Robot mờ hiện ra hai bên hộp.', sai: [['Khung ghi “Tới được” mà không có chữ HG1', 'Bạn chạm trúng mặt bàn. Chụm hai ngón tay để phóng to rồi chạm lại vào hộp.'], CHU_DO] },
      { ten: 'Điểm 1, Tới hộp: mở chỗ lưu', doc: ['Lưu là bảo robot: “nhớ chỗ này nhé”.'], lam: ['Bấm **Chi tiết** trong khung nhỏ.'], hinh: 'luu-toi-hop', ta: 'Bấm Chi tiết', dung: 'bảng Khớp mở ra, có mục **Đi tới điểm**.', may: 'không có nút Chi tiết. Bạn bấm thẻ **Khớp** ở đầu cột bên phải.' },
      { ten: 'Điểm 1, Tới hộp: đặt tên và lưu', lam: LUU('Tới hộp').slice(1), hinh: 'go-ten', ta: 'Gõ tên rồi bấm Thêm vào chuỗi', dung: 'dòng chữ: Đã lưu “Tới hộp” và thêm vào cuối chuỗi.', sai: [['Lỡ bấm hai lần', 'Dạy xong, mở bảng Chạy và bấm thùng rác ở bước bị thừa.']], may: 'không cần đóng bảng.' },
      { ten: 'Điểm 1, Tới hộp: cho tay đi tới', lam: ['Bấm **Đi tới**.'], hinh: 'di-toi-hop', ta: 'Bấm Đi tới', dung: 'tay cúi xuống, hai ngón đứng ở hai bên hộp. Khung nhỏ có thêm nút **Kẹp HG1**.', sai: [['Bấm Đi tới trước khi lưu', 'Không sao. Bấm Chi tiết để lưu sau cũng được.']] },
      { ten: 'Điểm 2, Kẹp hộp: bấm kẹp', lam: ['Bấm **Kẹp HG1**.'], hinh: 'bam-kep', ta: 'Bấm Kẹp HG1', dung: 'hai ngón khép lại, khung nhỏ ghi “Đang cầm HG1”.', sai: [['Không thấy nút Kẹp', 'Tay chưa ở hai bên hộp. Chạm lại vào hộp rồi bấm Đi tới.']] },
      { ten: 'Điểm 2, Kẹp hộp: lưu lại', doc: ['Bước này rất quan trọng. Quên lưu thì khi chạy lại, tay tới hộp nhưng không kẹp.'], lam: LUU('Kẹp hộp'), dung: 'dòng chữ: Đã lưu “Kẹp hộp” và thêm vào cuối chuỗi.', may: MAY_LUU },
      { ten: 'Điểm 3, Nhấc lên: kéo độ cao', doc: ['Phải nhấc hộp lên trước khi mang đi, giống bạn nhấc ly nước lên rồi mới đưa sang chỗ khác.'], lam: ['Kéo thanh **Độ cao** sang phải, tới khoảng **80 mm**. Số độ cao nằm ở dòng đầu của khung nhỏ.', 'Đợi khung ghi “Tới được”.'], hinh: 'nhac-len', ta: 'Kéo Độ cao rồi bấm Chi tiết', dung: 'chấm cam bay lên phía trên hộp. Lệch vài mm cũng được.', sai: [CHU_DO] },
      { ten: 'Điểm 3, Nhấc lên: lưu rồi đi tới', lam: [...LUU('Nhấc lên'), 'Bấm **Đi tới**.'], dung: 'tay nhấc hộp lên khỏi mặt bàn.', may: MAY_LUU },
      { ten: 'Điểm 4, Đặt hộp: chạm chỗ muốn đặt', lam: ['Chạm vào mặt bàn, gần số **150** bên phía chữ **Y** màu xanh lá.'], hinh: 'cham-dat', ta: 'Chạm vào chỗ muốn đặt', dung: 'chấm cam nhảy sang chỗ mới, khung nhỏ ghi “Tới được”.', sai: [['Chữ đỏ nói tay phải nghiêng hộp', 'Chỗ đó tay không đặt phẳng được. Chạm vào chỗ khác gần đó.'], ['Chữ đỏ nói xa hơn tầm với', 'Bấm **Dời về chỗ gần nhất**, hoặc chạm gần robot hơn.']] },
      { ten: 'Điểm 4, Đặt hộp: lưu rồi đi tới', lam: [...LUU('Đặt hộp'), 'Bấm **Đi tới**.'], hinh: 'luu-dat', ta: 'Bấm Chi tiết để lưu chỗ đặt', dung: 'tay mang hộp sang chỗ mới và hạ xuống mặt bàn. Hộp vẫn còn trong tay.', may: MAY_LUU },
      { ten: 'Điểm 5, Thả hộp: bấm thả', lam: ['Bấm **Thả HG1**.'], hinh: 'bam-tha', ta: 'Bấm Thả HG1', dung: 'hai ngón mở ra, hộp nằm lại trên bàn.' },
      { ten: 'Điểm 5, Thả hộp: lưu lại', lam: LUU('Thả hộp'), dung: 'dòng chữ: Đã lưu “Thả hộp” và thêm vào cuối chuỗi.', may: MAY_LUU },
      { ten: 'Điểm 6, Rút tay lên', doc: ['Rút tay lên để lần sau tay không quẹt vào hộp.'], lam: ['Kéo thanh **Độ cao** tới khoảng **90 mm**, đợi khung ghi “Tới được”.', ...LUU('Rút tay lên'), 'Bấm **Đi tới**.'], dung: 'tay rút lên cao, hộp nằm yên.', may: MAY_LUU },
      { ten: 'Kết thúc dạy', lam: ['Bấm **Xong** trong khung nhỏ.'], dung: 'khung nhỏ đóng lại. Bạn vừa dạy robot đủ 6 điểm. Bài sau cho robot tự làm lại.' },
    ],
  },
  {
    id: 'r-chay', ten: 'Cho robot tự gắp theo bài đã dạy', moTa: 'Đọc chuỗi, chạy thử, chỉnh nhanh chậm.',
    buoc: [
      { ten: 'Đọc lại chuỗi', lam: ['Bấm **Chạy** ở hàng nút dưới cùng.', 'Đọc danh sách từ trên xuống.'], hinh: 'chuoi-8-buoc', ta: 'Danh sách các bước trong chuỗi', dung: 'khoảng **8 bước**, dù bạn chỉ dạy 6 điểm. Hai bước đầu tên là “Tới hộp (chặng 1)” và “Tới hộp (chặng 2)”. Đó là đường vòng an toàn M-Lab lưu giúp, đừng xóa.', sai: [['Thiếu bước Kẹp hộp hoặc Thả hộp', 'Bạn quên lưu sau khi bấm Kẹp hoặc Thả. Xóa hết các bước, rồi dạy lại từ bài 4.'], ['Có bước bị trùng', 'Bấm thùng rác ở bước thừa.'], ['Sai thứ tự', 'Bấm mũi tên lên hoặc xuống ở bước đó.']] },
      { ten: 'Chạy thử', lam: ['Kéo xuống, bấm **Chạy thử chuỗi**.'], hinh: 'chay-chuoi', ta: 'Bấm Chạy thử chuỗi', dung: 'hộp trở về chỗ cũ, rồi robot tự làm từng bước. Khung nhỏ ghi robot đang ở bước mấy.', sai: [['Khung ghi “Về góc ban đầu trước”', 'Không phải lỗi. Tay về góc ban đầu cho khỏi vướng, rồi mới làm.'], ['Muốn dừng ngay', 'Bấm **Dừng khẩn cấp**.']] },
      { ten: 'Xem robot làm', doc: ['Nhìn kỹ bốn chỗ:', '1. Tay có tới đúng hai bên hộp không?', '2. Hộp có được nhấc khỏi bàn rồi mới mang đi không?', '3. Hộp có nằm ở chỗ mới không?', '4. Tay có rút lên sau khi thả không?'], hinh: 'dang-chay', ta: 'Robot đang tự mang hộp đi', dung: 'khung ghi “Đã chạy hết chuỗi động tác”.' },
      { ten: 'Cho chạy lại lần nữa', lam: ['Bấm **Trả về góc đã lưu** để tay đứng thẳng lại.', 'Mở **Chạy**, bấm **Chạy thử chuỗi** lần nữa.'], dung: 'robot làm y như lần trước. Các điểm bạn dạy vẫn còn trong chuỗi, không phải dạy lại.' },
      { ten: 'Chỉnh nhanh chậm', doc: ['Số **giây** ở mỗi bước là thời gian tay đi tới bước đó. Số lớn thì tay đi chậm.'], lam: ['Trong bảng Chạy, chạm vào ô giây của bước **Nhấc lên**.', 'Đổi 1 thành **2**.', 'Chạy thử lại.'], dung: 'tay nhấc hộp lên chậm hơn.', sai: [['Hiện chữ đỏ và nút “Đặt … giây”', 'Bạn đặt nhanh quá, servo quay không kịp. Bấm nút đó để M-Lab đặt số vừa đủ.']] },
      { ten: 'Cho robot làm mãi', lam: ['Đánh dấu ô **Lặp lại từ đầu khi chạy hết**.', 'Bấm **Chạy thử chuỗi**. Xem đủ rồi thì bấm **Dừng khẩn cấp**.'], dung: 'làm hết bước cuối, robot quay lại làm từ bước 1.' },
    ],
  },
  {
    id: 'r-loi', ten: 'Robot không chịu làm thì sửa thế nào?', moTa: 'Từng dòng chữ đỏ có nghĩa gì, bấm gì để sửa.',
    buoc: [
      { ten: 'Đọc chữ đỏ trước', doc: ['Khi không làm được, M-Lab ghi lý do bằng chữ đỏ trong khung nhỏ. Đừng bấm lại nhiều lần, hãy đọc dòng đó.', 'Nhiều dòng đỏ có sẵn nút sửa ở ngay bên dưới. Các bước sau giải thích từng trường hợp.'] },
      { ten: 'Chữ đỏ: “TG1 chạm HG1”', doc: ['TG1 là tay gắp, HG1 là hộp. Dòng này nghĩa là tay sẽ đụng vào hộp.', 'Lý do hay gặp: hộp nằm quá sát chân robot, hoặc sát hộp khác.'], lam: ['Bấm **Dời HG1 tới chỗ gắp được**.'], hinh: 'doi-hop', ta: 'Bấm Dời HG1 tới chỗ gắp được', dung: 'hộp tự dời đi, khung đổi thành “Gắp được HG1”.' },
      { ten: 'Chữ đỏ: hộp “đang nằm xéo”', doc: ['Hai ngón song song với nhau. Hộp nằm xéo thì ngón không ôm khít được.'], lam: ['Bấm **Xoay hộp cho vừa tay**.'], dung: 'hộp tự xoay, khung ghi “Gắp được”.' },
      { ten: 'Chữ đỏ: “xa hơn tầm với”', doc: ['Tay duỗi hết cỡ vẫn không tới. Giống bạn với món đồ trên kệ quá cao.'], lam: ['Chạm mặt bàn: bấm **Dời về chỗ gần nhất**.', 'Chạm hộp: bấm nút **Dời** hộp tới chỗ gắp được.'] },
      { ten: 'Chữ đỏ: “Robot có nguy cơ đổ”', doc: ['Tay vươn xa quá, cả robot có thể ngã.'], lam: ['Bấm **Khớp**, kéo xuống mục **Thử sức trước khi mua**.', 'Đánh dấu ô **Đế bắt chặt vào bàn**.'], hinh: 'bat-de', ta: 'Đánh dấu ô Đế bắt chặt vào bàn' },
      { ten: 'Nút “Đi tới” bị mờ', doc: ['Có hai lý do.', '**Có chữ đỏ:** điểm đó chưa tới được. Sửa theo chữ đỏ.', '**Khung ghi tay đang ở đúng điểm này:** tay đã tới rồi. Chạm chỗ khác hoặc làm bước tiếp theo.'] },
      { ten: 'Chạy chuỗi mà tay không kẹp', doc: ['Trong chuỗi thiếu tư thế có ngón khép.'], lam: ['Mở **Chạy**, tìm bước **Kẹp hộp**.', 'Không có thì xóa hết các bước và dạy lại theo bài 4. Nhớ lưu ngay sau khi bấm Kẹp.'] },
      { ten: 'Chạy chuỗi mà tay kẹp trượt', doc: ['Bạn đã kéo hộp đi chỗ khác sau khi dạy. Robot vẫn tới điểm cũ vì nó không nhìn thấy hộp.'], lam: ['Đóng bảng, bấm **Hoàn tác** để hộp về chỗ cũ. Hoặc dạy lại điểm Tới hộp ở chỗ mới.'] },
    ],
  },
  {
    id: 'r-keo', ten: 'Dạy bằng cách kéo từng khớp', moTa: 'Tự tạo dáng cho tay, như vẫy tay hoặc cúi chào.',
    buoc: [
      { ten: 'Khi nào dùng cách này?', doc: ['**Chỉ điểm** hợp với việc gắp đồ, vì cần tới đúng chỗ.', '**Kéo từng khớp** hợp khi bạn muốn tay làm một dáng, ví dụ vẫy tay.', 'Bài này dùng một cánh tay bất kỳ. Chưa có thì tạo ở mục **Tạo cánh tay robot** bên dưới.'] },
      { ten: 'Kéo khớp tới dáng bạn thích', lam: ['Bấm **Khớp**.', 'Kéo thanh **Vai**, rồi thanh **Khuỷu**. Kéo từ từ và nhìn tay trên bàn.'], hinh: 'keo-vai', ta: 'Kéo thanh của khớp Vai', dung: 'tay đổi dáng theo ngón tay bạn.' },
      { ten: 'Lưu dáng đó lại', lam: ['Kéo bảng xuống mục **Tư thế đã lưu**.', 'Gõ tên, ví dụ **Cúi xuống**.', 'Bấm **Lưu tư thế**.'], hinh: 'luu-tu-the', ta: 'Gõ tên rồi bấm Lưu tư thế', dung: 'tên bạn vừa gõ nằm trong danh sách. Bấm **Tới** cạnh tên nào thì tay đứng đúng dáng đó.' },
      { ten: 'Làm thêm một dáng nữa', lam: ['Kéo khớp sang dáng khác.', 'Gõ tên khác, bấm **Lưu tư thế**.'], dung: 'danh sách có thêm một tên.' },
      { ten: 'Xếp các dáng vào chuỗi', doc: ['Lưu tư thế mới chỉ là cất dáng đó lại. Phải thêm vào chuỗi thì robot mới làm theo.'], lam: ['Bấm **Chạy**.', 'Ở ô chọn dưới danh sách bước, chọn tư thế của bạn.', 'Bấm **Thêm bước**. Làm lại cho tư thế thứ hai.'], dung: 'các tư thế của bạn nằm ở cuối danh sách.' },
      { ten: 'Chạy thử', lam: ['Bấm **Chạy thử chuỗi**.'], hinh: 'chay-chuoi', ta: 'Bấm Chạy thử chuỗi', dung: 'tay đi lần lượt qua từng dáng.', sai: [['Tay dừng giữa chừng, có chữ đỏ', 'Hai phần của robot sắp đụng nhau. Đổi một trong hai dáng, hoặc thêm một dáng ở giữa để tay đi vòng.']] },
    ],
  },
  {
    id: 'r-xe', ten: 'Cho xe hai bánh chạy', moTa: 'Tiến, rẽ, dừng, và vì sao xe rẽ được.',
    buoc: [
      { ten: 'Xe rẽ bằng cách nào?', doc: ['Xe này không có vô lăng. Mỗi bánh có một động cơ riêng.', 'Hai bánh quay nhanh như nhau thì xe đi thẳng.', 'Một bánh quay chậm hơn thì xe rẽ về phía bánh chậm. Giống hai người khiêng bàn, một người đi chậm thì bàn quay về phía người đó.'] },
      { ten: 'Mở bài xe', lam: ['Kéo bảng này xuống mục **Bài mẫu hoàn chỉnh**.', 'Ở dòng **Xe hai bánh**, bấm **Mở**.'], dung: 'một chiếc xe nhỏ nằm trên bàn. Bài cũ vẫn còn trong **Bài làm**.' },
      { ten: 'Cho xe tiến', lam: ['Bấm **Chạy** ở hàng nút dưới cùng.', 'Bấm **Tiến**.'], hinh: 'xe-tien', ta: 'Bấm Tiến', dung: 'hai bánh quay, xe chạy trên bàn.', sai: [['Xe tự dừng', 'Xe đã gặp hộp hoặc tới mép bàn. Bấm **Lùi** để xe lui lại.']] },
      { ten: 'Cho xe dừng', lam: ['Bấm **Dừng xe**.'], dung: 'xe đứng yên. Dòng bên dưới ghi xe đã đi bao nhiêu cm.' },
      { ten: 'Cho xe rẽ', lam: ['Bấm **Rẽ trái** và nhìn hai bánh.', 'Bấm **Quay tại chỗ** để so sánh.'], dung: 'khi rẽ, một bánh quay chậm hơn. Khi quay tại chỗ, hai bánh quay ngược nhau.' },
      { ten: 'Chạy chậm lại', lam: ['Kéo thanh **Mức điện** sang trái, tới khoảng 40%.', 'Bấm **Tiến**.'], dung: 'xe đi chậm hơn. Ít điện hơn thì động cơ quay chậm hơn.' },
      { ten: 'Đưa xe về chỗ cũ', lam: ['Bấm **Dừng xe**.', 'Kéo bảng xuống, bấm **Đặt xe về chỗ cũ**.'], dung: 'xe trở lại chỗ lúc đầu.', sai: [['Nút Đặt xe về chỗ cũ bị mờ', 'Xe còn đang chạy, hoặc chưa rời chỗ cũ. Bấm Dừng xe rồi thử lại.']] },
    ],
  },
  {
    id: 'r-chuong-trinh', ten: 'Cho chương trình điều khiển robot', moTa: 'Nối robot với mạch Arduino ảo rồi chạy.',
    buoc: [
      { ten: 'Hai cách cho robot cử động', doc: ['Trong bảng Chạy có hai phần.', '**A. Chạy thử động tác:** robot làm theo các tư thế bạn dạy. Không cần mạch điện.', '**B. Chạy chương trình:** một máy tính tí hon tên là Arduino ra lệnh cho servo. Cách này giống robot thật hơn.'] },
      { ten: 'Ai nói chuyện với ai?', doc: ['**Chương trình** là tờ giấy ghi sẵn việc phải làm.', '**Arduino** đọc tờ giấy đó, rồi gửi lệnh qua dây.', '**Servo** nhận lệnh, quay tới góc được bảo.', '**Nguồn điện** cho servo sức để quay. Thiếu một trong bốn thứ là robot đứng yên.'] },
      { ten: 'Mở bài có sẵn đủ mọi thứ', lam: ['Kéo bảng này xuống mục **Bài mẫu hoàn chỉnh**.', 'Ở dòng **Cánh tay gắp đồ**, bấm **Mở**.'], dung: 'có một cánh tay và ba hộp trên bàn. M-Lab cũng tạo sẵn một bài mạch ở phòng Điện tử.' },
      { ten: 'Xem bảng ghép', doc: ['Robot có 5 servo, mạch cũng có 5 servo. **Bảng ghép** cho biết servo nào trên robot đi với servo nào trong mạch.'], lam: ['Bấm **Chạy**, kéo xuống phần **B. Chạy chương trình**.', 'Đọc bảng hai cột: Trên robot, Trong mạch.'], dung: 'mỗi servo bên trái có một servo bên phải. Dòng xanh ghi “Bảng ghép dùng được”.' },
      { ten: 'Chạy chương trình', lam: ['Bấm **Chạy chương trình**.'], hinh: 'chay-chuong-trinh', ta: 'Bấm Chạy chương trình', dung: 'tay gắp hộp, xoay sang bên, đặt xuống, rồi làm ngược lại. Nó lặp mãi.', sai: [['Muốn dừng', 'Bấm **Dừng khẩn cấp**.'], ['Robot đứng yên và có chữ đỏ', 'Bấm **Xem lỗi** để biết thiếu điện, thiếu dây hay chưa ghép.']] },
      { ten: 'Xem chương trình viết gì', lam: ['Bấm **Dừng khẩn cấp**.', 'Bấm **Điện tử** ở trên cùng.', 'Mở **Bài làm**, chọn **Mạch: Cánh tay gắp đồ**.', 'Chạm vào bảng Arduino, mở **Thông số**, bấm **Viết mã C++**.'], dung: 'chương trình có ghi chú tiếng Việt ở từng dòng, như “hạ xuống”, “kẹp hộp”, “nhấc lên”. Đó cũng là 6 điểm bạn đã học.' },
    ],
  },
  {
    id: 'r-suc', ten: 'Thử sức servo trước khi mua', moTa: 'Xem servo nào yếu, robot có đổ không.',
    buoc: [
      { ten: 'Vì sao servo bị mệt?', doc: ['Bạn cầm chai nước sát người thì nhẹ. Duỗi thẳng tay ra mà cầm thì mỏi ngay, dù chai vẫn vậy.', 'Servo cũng thế. Tay càng duỗi xa, hộp càng nặng thì servo càng phải gắng sức.', 'Servo quá sức thì tay rơi xuống hoặc servo nóng lên và hỏng. Thử trước trong M-Lab thì đỡ tốn tiền mua nhầm.'] },
      { ten: 'Đọc chấm màu trên tay', doc: ['Mỗi servo có một chấm tròn màu.', '**Xanh:** nhẹ, giữ lâu được.', '**Vàng:** bắt đầu nặng, chỉ nên giữ chốc lát.', '**Cam:** rất nặng, gần hết sức.', '**Đỏ:** quá sức, robot sẽ dừng.', 'Hình dưới: gập khuỷu xuống thì chấm đổi từ xanh sang vàng, sang cam.'], hinh: 'goc-khuyu', ta: 'Chấm màu đổi khi gập khuỷu' },
      { ten: 'Tìm dáng nặng nhất', lam: ['Mở một bài có cánh tay, bấm **Khớp**.', 'Kéo xuống mục **Thử sức trước khi mua**.', 'Bấm **Tìm tư thế nặng nhất**, đợi vài giây.'], hinh: 'tu-the-nang', ta: 'Bấm Tìm tư thế nặng nhất', dung: 'tay tự đứng ở dáng làm servo mệt nhất.' },
      { ten: 'Đọc kết luận', lam: ['Mở lại **Khớp**, bấm **Kết luận trước khi mua**.', 'Đọc từng ô: **Đạt** là đủ sức, **Chú ý** là nên xem lại.', 'Bấm **Quay lại robot** để trở về.'], hinh: 'ket-luan', ta: 'Trang Kết luận trước khi mua' },
      { ten: 'Servo yếu thì làm gì?', doc: ['**Cách 1:** làm tay ngắn lại.', '**Cách 2:** dùng thanh nhẹ hơn, ví dụ nhựa thay cho nhôm.', '**Cách 3:** đổi sang servo khỏe hơn.', 'Muốn tập sửa, mở bài mẫu **Cánh tay quá dài** ở mục Bài mẫu hoàn chỉnh. Bài đó cố ý làm sai để bạn sửa.', 'Đây là số tính bằng công thức. Trước khi mua nhiều, hãy cân món thật.'] },
    ],
  },
  {
    id: 'r-lap', ten: 'Tự lắp một khớp servo', moTa: 'Ghép giá, servo và cánh servo thành một khớp quay được.',
    buoc: [
      { ten: 'Một khớp gồm ba món', doc: ['**Giá đứng** giữ servo cho chắc, giống cái ghế.', '**Servo** ngồi trên giá. Đầu tròn nhô lên của nó gọi là **trục**, là phần quay được.', '**Cánh servo** là thanh nhỏ gắn vào trục. Trục quay thì cánh quay theo.', 'Các khớp của cánh tay lớn cũng làm như vậy, chỉ thêm thanh nối vào cánh.'], hinh: 'lap-xong', ta: 'Giá, servo và cánh đã ghép xong' },
      { ten: 'Mở bàn trống', doc: ['Bàn đang trống thì bỏ qua bước này.'], lam: ['Bấm **Bài làm**.', 'Bấm **Tạo robot mới**.'], dung: 'bàn trống. Bài cũ vẫn còn trong danh sách.', may: 'bấm tên bài ở góc trên bên phải để mở Bài làm.' },
      { ten: 'Đặt giá đứng', lam: ['Bấm **Linh kiện**.', 'Kéo xuống mục Giá đỡ, bấm **Giá đứng cho servo nhỏ**.'], hinh: 'lap-gia', ta: 'Bấm Giá đứng cho servo nhỏ', dung: 'một cái giá màu xanh tên GD1 nằm trên bàn.', sai: [['Lấy nhầm giá cho servo to', 'Chạm vào nó, bấm hình thùng rác ở trên, rồi lấy lại.']] },
      { ten: 'Đặt servo', lam: ['Trong bảng Linh kiện, kéo lên mục Servo.', 'Bấm **Servo SG90**, rồi đóng bảng.'], hinh: 'lap-servo', ta: 'Bấm Servo SG90', dung: 'servo tên SV1 nằm cạnh giá và có viền cam. Viền cam nghĩa là nó đang được chọn.' },
      { ten: 'Bắt đầu lắp servo', lam: ['Bấm **Lắp** ở thanh phía dưới bàn.'], hinh: 'lap-bam-lap', ta: 'Bấm Lắp', dung: 'nhiều chấm xanh dương hiện trên servo. Mỗi chấm là một chỗ nối được.', sai: [['Không thấy nút Lắp', 'Servo chưa được chọn. Chạm vào servo trước.']] },
      { ten: 'Chọn chỗ nối trên servo', doc: ['Servo có hai cái tai ở hai bên. Tai đặt lên mặt giá, nên mình chọn mặt dưới của tai.'], lam: ['Bấm ô **Hoặc chọn trong danh sách**.', 'Chọn **Hai tai bắt vít, mặt dưới**.'], hinh: 'lap-chon-1', ta: 'Bấm ô Hoặc chọn trong danh sách', dung: 'khung nhỏ đổi sang “Bước 2”.', sai: [['Chọn nhầm dòng', 'Bấm **Chọn lại bước 1**.']] },
      { ten: 'Chọn chỗ nối trên giá', lam: ['Bấm ô danh sách lần nữa.', 'Chọn **GD1: Chỗ lắp servo, mặt trên**.'], hinh: 'lap-chon-2', ta: 'Bấm ô danh sách ở bước 2', dung: 'servo nhảy vào giá, có dòng “Đã gắn SV1 vào GD1”.' },
      { ten: 'Đặt cánh servo', lam: ['Mở **Linh kiện**, bấm **Cánh servo nhỏ**.', 'Đóng bảng.'], hinh: 'lap-canh', ta: 'Bấm Cánh servo nhỏ', dung: 'một thanh nhỏ tên CS1 nằm trên bàn, có viền cam.' },
      { ten: 'Gắn cánh vào trục', lam: ['Đặt ngón tay lên **cánh** (số 1 trong hình), giữ yên trên màn hình.', 'Kéo tới **đầu trục servo** (số 2).', 'Thấy dòng “Thả tay để gắn” thì nhấc ngón tay lên.'], hinh: 'lap-keo-canh', ta: 'Kéo cánh từ số 1 tới số 2', dung: 'có dòng “Đã gắn CS1 vào SV1”. Kéo lệch một chút, cánh vẫn vào đúng trục.', sai: [['Cánh chưa vào trục', 'Bấm **Khớp**, rồi bấm nút **Gắn CS1 vào trục SV1**.'], ['Cả bàn xoay, cánh đứng yên', 'Bạn chạm trúng chỗ trống. Chạm vào cánh cho hiện viền cam rồi kéo lại.']] },
      { ten: 'Quay thử khớp', lam: ['Bấm **Khớp**.', 'Kéo thanh **CS1 quay trên SV1** từ 90 tới 150 độ.'], hinh: 'lap-quay', ta: 'Kéo thanh CS1 quay trên SV1', dung: 'cánh quay theo ngón tay bạn. Bạn vừa tự lắp xong một khớp robot.', sai: [['Hiện chữ “Sát mép phía trước”', 'Không sao, M-Lab nhắc là giá nhỏ nên dễ nghiêng. Khớp vẫn quay được.']] },
    ],
  },
];
