import type { Chan, LinhKien, LoaiChan, Xoay } from '../kieu';

const c = (id: string, ten: string, x: number, y: number, loai: LoaiChan = 'thuong'): Chan => ({ id, ten, x, y, loai });

/* Tọa độ chân của các hình wokwi lấy từ thuộc tính pinInfo của chính thư viện. */
const phong = (tiLe: number, ds: Chan[]) => ds.map((p) => ({ ...p, x: p.x * tiLe, y: p.y * tiLe }));

const LO = 14;
export const SO_COT = 17;
const HANG = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
export const toaDoLo = (hang: number, cot: number) => ({ x: 26 + (cot - 1) * LO, y: 24 + hang * LO + (hang > 4 ? LO : 0) });
const loCam = HANG.flatMap((h, i) =>
  Array.from({ length: SO_COT }, (_, k) => {
    const { x, y } = toaDoLo(i, k + 1);
    return c(`${h}${k + 1}`, `Lỗ ${h}${k + 1}`, x, y);
  }),
);

const chanUno: Chan[] = [
  c('AREF', 'AREF (điện áp chuẩn)', 106, 9),
  c('GND1', 'GND (cực âm)', 115.5, 9, 'am'),
  ...[13, 12, 11, 10, 9, 8].map((n, i) => c(`D${n}`, `Chân số ${n}`, 125 + i * 9.6, 9, 'tin-hieu')),
  ...[7, 6, 5, 4, 3, 2, 1, 0].map((n, i) => c(`D${n}`, `Chân số ${n}`, 189 + i * 9.5, 9, 'tin-hieu')),
  c('RESET', 'RESET (khởi động lại)', 140.5, 191.5),
  c('3V3', '3.3V (nguồn ra)', 150, 191.5, 'duong'),
  c('5V', '5V (nguồn ra)', 160, 191.5, 'duong'),
  c('GND2', 'GND (cực âm)', 169.5, 191.5, 'am'),
  c('GND3', 'GND (cực âm)', 179, 191.5, 'am'),
  c('VIN', 'VIN (nguồn vào 7–12 V)', 188.5, 191.5, 'duong'),
  ...[0, 1, 2, 3, 4, 5].map((n, i) => c(`A${n}`, `Chân đo A${n}`, 208 + i * 9.5, 191.5, 'tin-hieu')),
];

const esp = (id: string, x: number, y: number) =>
  id === '3V3' ? c(id, '3V3 (nguồn ra 3,3 V)', x, y, 'duong')
  : id === 'VIN' ? c(id, 'VIN (nguồn vào 5 V)', x, y, 'duong')
  : id.startsWith('GND') ? c(id, 'GND (cực âm)', x, y, 'am')
  : id === 'EN' ? c(id, 'EN (bật/tắt mạch)', x, y)
  : c(id, `Chân ${id}`, x, y, 'tin-hieu');
const yEsp = [24, 34, 44, 53.1, 62.9, 72.2, 81.7, 91.3, 101, 110.8, 120, 130.4, 139.5, 149, 158.5];
const chanEsp = [
  ...['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND2', 'VIN'].map((n, i) => esp(n, 5, yEsp[i])),
  ...['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND1', '3V3'].map((n, i) => esp(n, 101.3, yEsp[i])),
];

export const NHOM = ['Nguồn điện', 'Linh kiện cơ bản', 'Bảng mạch', 'Cảm biến', 'Động cơ', 'Màn hình', 'Đồng hồ đo'];

export const DANH_MUC: LinhKien[] = [
  {
    loai: 'pin-1v5', ten: 'Pin 1,5 V (AA)', kyHieu: 'PIN', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 44, cao: 120,
    moTa: 'Pin tiểu thông dụng. Một viên không đủ điện áp để LED sáng, nối tiếp 2 đến 4 viên thì được 3 đến 6 V.',
    luuY: 'Nối tiếp nghĩa là cực dương viên này nối cực âm viên kia.',
    chan: [c('duong', 'Cực dương (+)', 22, 4, 'duong'), c('am', 'Cực âm (−)', 22, 116, 'am')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp', kieu: 'so', macDinh: 1.5, donVi: 'V', min: 0.1, max: 1.7 }],
  },
  {
    loai: 'pin-3v7', ten: 'Pin sạc 3,7 V (lithium)', kyHieu: 'PIN', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 50, cao: 126,
    moTa: 'Pin sạc thường gặp trong robot và đèn pin, ví dụ loại 18650. Khi đầy khoảng 4,2 V, khi cạn khoảng 3 V.',
    luuY: 'Pin lithium bị ngắn mạch có thể bốc cháy. Ngoài đời nên dùng loại có mạch bảo vệ và gắn thêm cầu chì.',
    chan: [c('duong', 'Cực dương (+)', 25, 4, 'duong'), c('am', 'Cực âm (−)', 25, 122, 'am')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp', kieu: 'so', macDinh: 3.7, donVi: 'V', min: 2.5, max: 4.2 },
      { id: 'dongMax', ten: 'Dòng tối đa', kieu: 'so', macDinh: 3, donVi: 'A', min: 0.1, max: 30, giaiThich: 'Xem trên nhãn. Đây là mức dòng điện lớn nhất nguồn này nên cấp.' }],
  },
  {
    loai: 'nguon-5v', ten: 'Nguồn 5 V USB', kyHieu: 'NG', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 130, cao: 84,
    moTa: 'Sạc dự phòng hoặc cục sạc điện thoại, cho ra 5 V. Hợp với Arduino, ESP32 và các cảm biến.',
    luuY: 'Dùng dây USB có tách riêng hai đầu dương và âm.',
    chan: [c('duong', 'Cực dương (+)', 45, 80, 'duong'), c('am', 'Cực âm (−)', 85, 80, 'am')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp', kieu: 'so', macDinh: 5, donVi: 'V', min: 4.5, max: 5.25 },
      { id: 'dongMax', ten: 'Dòng tối đa', kieu: 'so', macDinh: 2, donVi: 'A', min: 0.1, max: 5, giaiThich: 'Xem trên nhãn. Đây là mức dòng điện lớn nhất nguồn này nên cấp.' }],
  },
  {
    loai: 'pin-9v', ten: 'Pin 9 V', kyHieu: 'PIN', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 90, cao: 110,
    moTa: 'Cấp điện cho mạch. Dòng điện đi ra từ cực dương (+), qua mạch rồi về cực âm (−).',
    luuY: 'Không nối thẳng cực dương với cực âm. Pin sẽ nóng và nhanh hỏng.',
    chan: [c('duong', 'Cực dương (+)', 28, 4, 'duong'), c('am', 'Cực âm (−)', 62, 4, 'am')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp', kieu: 'so', macDinh: 9, donVi: 'V', min: 0.1, max: 12, giaiThich: 'Điện áp giống như áp lực nước: càng cao thì đẩy dòng điện càng mạnh.' }],
  },
  {
    loai: 'nguon-12v', ten: 'Ắc quy 12 V', kyHieu: 'AQ', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 130, cao: 104,
    moTa: 'Nguồn mạnh cho động cơ và robot lớn. Ắc quy đầy có thể lên khoảng 12,7 V.',
    luuY: 'Ắc quy cấp dòng rất lớn. Luôn gắn cầu chì ngay sau cực dương.',
    chan: [c('duong', 'Cực dương (+)', 28, 4, 'duong'), c('am', 'Cực âm (−)', 102, 4, 'am')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp', kieu: 'so', macDinh: 12, donVi: 'V', min: 9, max: 14.4 },
      { id: 'dongMax', ten: 'Dòng tối đa', kieu: 'so', macDinh: 7, donVi: 'A', min: 0.1, max: 100, giaiThich: 'Xem trên nhãn. Đây là mức dòng điện lớn nhất nguồn này nên cấp.' }],
  },
  {
    loai: 'bo-doi-nguon', ten: 'Bộ đổi nguồn (adapter)', kyHieu: 'NG', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 120, cao: 96,
    moTa: 'Cục cắm tường đổi điện nhà thành điện một chiều điện áp thấp. Chọn đúng mức ghi trên nhãn.',
    luuY: 'Chỉ dùng loại có vỏ kín mua sẵn. Không tự mở ra hoặc tự đấu phần điện 220 V.',
    chan: [c('duong', 'Cực dương (+)', 40, 92, 'duong'), c('am', 'Cực âm (−)', 80, 92, 'am')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp ra', kieu: 'chon', macDinh: '12', luaChon: [['5', '5 V'], ['9', '9 V'], ['12', '12 V']] },
      { id: 'dongMax', ten: 'Dòng tối đa', kieu: 'so', macDinh: 1, donVi: 'A', min: 0.1, max: 10, giaiThich: 'Xem trên nhãn. Đây là mức dòng điện lớn nhất nguồn này nên cấp.' }],
  },
  {
    loai: 'nguon-dc', ten: 'Nguồn điện chỉnh được', kyHieu: 'NG', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 130, cao: 90,
    moTa: 'Bộ nguồn một chiều (DC), cho phép chọn điện áp từ 0 đến 30 V.',
    chan: [c('duong', 'Cực dương (+)', 40, 86, 'duong'), c('am', 'Cực âm (−)', 90, 86, 'am')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp', kieu: 'so', macDinh: 5, donVi: 'V', min: 0, max: 30 },
      { id: 'dongMax', ten: 'Dòng tối đa', kieu: 'so', macDinh: 2, donVi: 'A', min: 0.1, max: 30, giaiThich: 'Mức dòng điện lớn nhất bộ nguồn cấp được.' }],
  },
  {
    loai: 'on-ap', ten: 'Bộ ổn áp', kyHieu: 'OA', nhom: 'Nguồn điện', mucDo: 'tinh-toan', rong: 84, cao: 112,
    moTa: 'Hạ điện áp cao xuống mức cố định và giữ ổn định, ví dụ từ pin 9 V xuống 5 V. Phần điện áp thừa biến thành nhiệt.',
    luuY: 'Đầu vào phải cao hơn đầu ra: loại 5 V cần từ 7 V, loại 3,3 V cần từ 4,5 V. Thứ tự chân ở đây chỉ để dễ nối, hãy xem hình trên bao bì khi lắp thật.',
    chan: [c('vao', 'IN (điện vào)', 18, 108, 'duong'), c('gnd', 'GND (cực âm chung)', 42, 108, 'am'), c('ra', 'OUT (điện ra)', 66, 108, 'duong')],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp ra', kieu: 'chon', macDinh: '5', luaChon: [['5', '5 V (loại 7805)'], ['3.3', '3,3 V (loại AMS1117)']] }],
  },
  {
    loai: 'dien-tro', ten: 'Điện trở', kyHieu: 'R', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 88.2, cao: 17,
    moTa: 'Cản bớt dòng điện. Thường đặt nối tiếp với LED để LED không bị cháy. Hai chân như nhau, nối chiều nào cũng được.',
    chan: phong(1.5, [c('1', 'Chân 1', 0, 5.7), c('2', 'Chân 2', 58.8, 5.7)]),
    thongSo: [{ id: 'giaTri', ten: 'Giá trị', kieu: 'so', macDinh: 220, donVi: 'Ω', min: 0.1, max: 10_000_000, giaiThich: 'Ω đọc là ôm. Số càng lớn, dòng điện qua càng ít. 1000 Ω = 1 kΩ.' },
      { id: 'congSuat', ten: 'Chịu được công suất', kieu: 'chon', macDinh: '0.25', luaChon: [['0.25', '0,25 W (loại nhỏ thông dụng)'], ['0.5', '0,5 W'], ['1', '1 W'], ['5', '5 W']], giaiThich: 'Vượt mức này điện trở sẽ nóng và cháy.' }],
  },
  {
    loai: 'tu-dien', ten: 'Tụ điện', kyHieu: 'C', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 50, cao: 84,
    moTa: 'Tích điện rồi nhả ra, giúp điện áp ổn định hơn. Điện trở và điện dung càng lớn thì nạp, xả càng chậm. Đây là tụ hóa, có phân biệt cực.',
    luuY: 'Nối ngược cực tụ hóa có thể làm tụ phồng hoặc nổ.',
    chan: [c('duong', 'Chân dương (+), chân dài', 16, 80, 'duong'), c('am', 'Chân âm (−), có vạch', 34, 80, 'am')],
    thongSo: [{ id: 'giaTri', ten: 'Điện dung', kieu: 'so', macDinh: 100, donVi: 'µF', min: 0.000001, max: 100_000, giaiThich: 'Điện dung là sức chứa điện của tụ.' },
      { id: 'dienApMax', ten: 'Điện áp chịu được', kieu: 'so', macDinh: 25, donVi: 'V', min: 1, max: 1000 }],
  },
  {
    loai: 'diode', ten: 'Diode (đi-ốt)', kyHieu: 'D', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 90, cao: 24,
    moTa: 'Chỉ cho dòng điện đi một chiều, từ chân dương sang chân âm. Đầu có vạch trắng là chân âm.',
    chan: [c('duong', 'Chân dương (A)', 2, 12, 'duong'), c('am', 'Chân âm (K), có vạch', 88, 12, 'am')],
    thongSo: [{ id: 'ma', ten: 'Mã linh kiện', kieu: 'chon', macDinh: '1N4007', luaChon: [['1N4007', '1N4007 (thông dụng)'], ['1N4148', '1N4148 (tín hiệu nhỏ)'], ['1N5819', '1N5819 (sụt áp thấp)']] }],
  },
  {
    loai: 'led', ten: 'Đèn LED', kyHieu: 'LED', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 60, cao: 75,
    moTa: 'Đèn phát sáng khi dòng điện đi đúng chiều, từ chân dương (dài) sang chân âm (ngắn).',
    luuY: 'Luôn mắc thêm điện trở nối tiếp, ví dụ 220 Ω với nguồn 5 V.',
    chan: phong(1.5, [c('am', 'Chân âm (−), chân ngắn', 15, 42, 'am'), c('duong', 'Chân dương (+), chân dài', 25, 42, 'duong')]),
    thongSo: [{ id: 'mau', ten: 'Màu', kieu: 'chon', macDinh: 'red', luaChon: [['red', 'Đỏ'], ['green', 'Xanh lá'], ['blue', 'Xanh dương'], ['yellow', 'Vàng'], ['white', 'Trắng']] }],
  },
  {
    loai: 'cong-tac', ten: 'Công tắc gạt', kyHieu: 'CT', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 90, cao: 46,
    moTa: 'Đóng thì nối mạch, mở thì ngắt mạch.',
    chan: [c('1', 'Chân 1', 3, 30), c('2', 'Chân 2', 87, 30)],
    thongSo: [{ id: 'trangThai', ten: 'Trạng thái', kieu: 'chon', macDinh: 'mo', luaChon: [['mo', 'Mở (ngắt mạch)'], ['dong', 'Đóng (nối mạch)']] }],
  },
  {
    loai: 'nut-nhan', ten: 'Nút nhấn', kyHieu: 'NN', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 100.9, cao: 68,
    moTa: 'Nhấn giữ thì nối mạch, thả ra thì ngắt. Hai chân 1 luôn thông nhau, hai chân 2 luôn thông nhau.',
    chan: phong(1.5, [c('1t', 'Chân 1 bên trái', 0, 13), c('2t', 'Chân 2 bên trái', 0, 32), c('1p', 'Chân 1 bên phải', 67, 13), c('2p', 'Chân 2 bên phải', 67, 32)]),
    thongSo: [{ id: 'mau', ten: 'Màu nút', kieu: 'chon', macDinh: 'green', luaChon: [['green', 'Xanh lá'], ['red', 'Đỏ'], ['blue', 'Xanh dương'], ['yellow', 'Vàng']] }],
  },
  {
    loai: 'relay', ten: 'Relay 5 V (rơ-le)', kyHieu: 'RL', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 110, cao: 90,
    moTa: 'Công tắc điều khiển bằng điện. Khi cuộn dây có điện, chân COM chuyển từ NC sang NO.',
    luuY: 'M-Lab không hướng dẫn đấu điện 220 V ngoài đời. Việc đó cần người có chuyên môn.',
    chan: [c('cuon1', 'Cuộn dây 1', 3, 28), c('cuon2', 'Cuộn dây 2', 3, 62), c('no', 'NO (thường hở)', 107, 20), c('com', 'COM (chân chung)', 107, 45), c('nc', 'NC (thường đóng)', 107, 70)],
    thongSo: [],
  },
  {
    loai: 'cau-chi', ten: 'Cầu chì', kyHieu: 'CC', nhom: 'Linh kiện cơ bản', mucDo: 'tinh-toan', rong: 100, cao: 26,
    moTa: 'Dây mỏng tự đứt khi dòng điện quá lớn, để bảo vệ phần còn lại của mạch. Đặt nối tiếp ngay sau cực dương của nguồn.',
    luuY: 'Vượt mức ghi càng nhiều thì đứt càng nhanh: gấp 1,5 lần chịu được hơn một giờ, gấp 2 lần khoảng vài phút, gấp 4 lần thì đứt trong chớp mắt. M-Lab tính theo cầu chì ống 5×20 mm loại đứt nhanh, mỗi hãng có thể khác. Đứt rồi phải thay mới.',
    chan: [c('1', 'Chân 1', 3, 13), c('2', 'Chân 2', 97, 13)],
    thongSo: [{ id: 'dongMax', ten: 'Mức dòng ghi trên cầu chì', kieu: 'so', macDinh: 0.5, donVi: 'A', min: 0.01, max: 100 },
      { id: 'trangThai', ten: 'Tình trạng', kieu: 'chon', macDinh: 'tot', luaChon: [['tot', 'Còn tốt'], ['dut', 'Đã đứt']] }],
  },
  {
    loai: 'breadboard', ten: 'Breadboard mini (bảng cắm mạch)', kyHieu: 'BB', nhom: 'Bảng mạch', mucDo: 'tinh-toan', rong: 276, cao: 188,
    moTa: 'Bảng có 170 lỗ để nối linh kiện không cần hàn. Trong mỗi cột, 5 lỗ a–e thông nhau và 5 lỗ f–j thông nhau. Rãnh giữa ngăn hai nửa. Kéo linh kiện thả lên bảng là chân tự cắm vào lỗ gần nhất.',
    chan: loCam, thongSo: [],
  },
  {
    loai: 'dau-noi', ten: 'Đầu nối 2 cực', kyHieu: 'DN', nhom: 'Bảng mạch', mucDo: 'tinh-toan', rong: 74, cao: 64,
    moTa: 'Cầu nối dây bằng vít. Dây vào và dây ra cùng số thì thông nhau.',
    chan: [c('v1', 'Dây vào 1', 22, 3), c('v2', 'Dây vào 2', 52, 3), c('r1', 'Dây ra 1', 22, 61), c('r2', 'Dây ra 2', 52, 61)],
    thongSo: [],
  },
  {
    loai: 'arduino-uno', ten: 'Arduino Uno', kyHieu: 'UNO', nhom: 'Bảng mạch', mucDo: 'dieu-khien', rong: 274.3, cao: 201.6,
    moTa: 'Mạch có vi điều khiển (máy tính tí hon) để đọc cảm biến và điều khiển đèn, động cơ. Chân tín hiệu dùng mức 5 V.',
    luuY: 'Không nối động cơ trực tiếp vào chân số. Hãy dùng mạch điều khiển động cơ.',
    chan: chanUno, thongSo: [{ id: 'cap', ten: 'Cấp điện bằng', kieu: 'chon', macDinh: 'usb', luaChon: [['usb', 'Dây USB'], ['vin', 'Chân VIN']] }],
  },
  {
    loai: 'esp32', ten: 'ESP32 DevKit V1', kyHieu: 'ESP', nhom: 'Bảng mạch', mucDo: 'dieu-khien', rong: 106.6, cao: 204.3,
    moTa: 'Mạch vi điều khiển có sẵn WiFi và Bluetooth. Chân tín hiệu dùng mức 3,3 V. Các chân D34, D35, VP, VN chỉ đọc vào.',
    luuY: 'Không đưa 5 V vào chân tín hiệu, có thể làm hỏng mạch.',
    chan: chanEsp, thongSo: [{ id: 'cap', ten: 'Cấp điện bằng', kieu: 'chon', macDinh: 'usb', luaChon: [['usb', 'Dây USB'], ['vin', 'Chân VIN']] }],
  },
  {
    loai: 'cam-bien-nhiet', ten: 'Cảm biến nhiệt độ DHT22', kyHieu: 'NH', nhom: 'Cảm biến', mucDo: 'dieu-khien', rong: 74.2, cao: 151.7,
    moTa: 'Đo nhiệt độ và độ ẩm không khí, gửi kết quả qua một dây tín hiệu.',
    chan: phong(1.3, [c('vcc', 'VCC (nguồn 3,3–5 V)', 15, 114.9, 'duong'), c('sda', 'Tín hiệu', 24.5, 114.9, 'tin-hieu'), c('nc', 'Không dùng', 34.1, 114.9), c('gnd', 'GND (cực âm)', 43.8, 114.9, 'am')]),
    thongSo: [{ id: 'nhietDo', ten: 'Nhiệt độ giả định', kieu: 'so', macDinh: 28, donVi: '°C', min: -40, max: 80 }, { id: 'doAm', ten: 'Độ ẩm giả định', kieu: 'so', macDinh: 65, donVi: '%', min: 0, max: 100 }],
  },
  {
    loai: 'cam-bien-sang', ten: 'Cảm biến ánh sáng', kyHieu: 'AS', nhom: 'Cảm biến', mucDo: 'tinh-toan', rong: 173.7, cao: 61.5,
    moTa: 'Dùng quang trở, tức điện trở thay đổi theo ánh sáng, để biết trời sáng hay tối.',
    chan: [c('vcc', 'VCC (nguồn)', 172, 16, 'duong'), c('gnd', 'GND (cực âm)', 172, 26, 'am'), c('do', 'DO (báo sáng/tối)', 172, 35.8, 'tin-hieu'), c('ao', 'AO (mức sáng)', 172, 45.5, 'tin-hieu')],
    thongSo: [{ id: 'anhSang', ten: 'Độ sáng giả định', kieu: 'so', macDinh: 500, donVi: 'lux', min: 0.1, max: 100_000, giaiThich: 'Đêm có trăng khoảng 0,1 lux, trong phòng 100–500 lux, ngoài nắng trên 10 000 lux. Càng sáng thì điện áp chân AO càng thấp.' }],
  },
  {
    loai: 'cam-bien-khoang-cach', ten: 'Cảm biến khoảng cách HC-SR04', kyHieu: 'KC', nhom: 'Cảm biến', mucDo: 'dieu-khien', rong: 170.1, cao: 94.5,
    moTa: 'Phát sóng siêu âm và nghe tiếng dội lại để đo khoảng cách, khoảng 2 đến 400 cm.',
    luuY: 'Chân ECHO trả về 5 V. Khi dùng với ESP32 cần mạch giảm xuống 3,3 V.',
    chan: [c('vcc', 'VCC (nguồn 5 V)', 71.3, 92, 'duong'), c('trig', 'TRIG (ra lệnh đo)', 81.3, 92, 'tin-hieu'), c('echo', 'ECHO (trả kết quả)', 91.3, 92, 'tin-hieu'), c('gnd', 'GND (cực âm)', 101.3, 92, 'am')],
    thongSo: [{ id: 'khoangCach', ten: 'Vật cản cách', kieu: 'so', macDinh: 50, donVi: 'cm', min: 2, max: 400 }],
  },
  {
    loai: 'cam-bien-chuyen-dong', ten: 'Cảm biến chuyển động PIR', kyHieu: 'CD', nhom: 'Cảm biến', mucDo: 'dieu-khien', rong: 127, cao: 131,
    moTa: 'Nhận ra người hoặc con vật đang di chuyển nhờ nhiệt cơ thể. Khi thấy chuyển động, chân OUT có điện 3,3 V. Đây là loại HC-SR501.',
    luuY: 'Cảm biến thật cần khoảng 1 phút để ổn định sau khi có điện, trong lúc đó có thể báo nhầm vài lần. M-Lab rút ngắn còn 5 giây cho đỡ phải chờ, bạn đổi lại như thật được ở bên dưới.',
    chan: phong(1.4, [c('vcc', 'VCC (nguồn 5–20 V)', 36.2, 92, 'duong'), c('out', 'OUT (báo chuyển động)', 45.9, 92, 'tin-hieu'), c('gnd', 'GND (cực âm)', 55.6, 92, 'am')]),
    thongSo: [{ id: 'chuyenDong', ten: 'Chuyển động giả định', kieu: 'chon', macDinh: 'khong', luaChon: [['khong', 'Không có ai'], ['co', 'Có người đi qua']] },
      { id: 'onDinh', ten: 'Thời gian ổn định khi vừa có điện', kieu: 'chon', macDinh: 'ngan', luaChon: [['ngan', 'Rút ngắn: 5 giây'], ['that', 'Như thật: 60 giây']] },
      { id: 'giuTin', ten: 'Giữ tín hiệu', kieu: 'so', macDinh: 5, donVi: 'giây', min: 0.5, max: 300, giaiThich: 'Trên cảm biến thật, chỉnh bằng núm xoay ghi TIME.' },
      { id: 'cheDo', ten: 'Chế độ báo', kieu: 'chon', macDinh: 'lap', luaChon: [['lap', 'H: còn người thì báo tiếp'], ['mot', 'L: báo một lượt rồi nghỉ']] }],
  },
  {
    loai: 'l298n', ten: 'Mạch điều khiển động cơ L298N', kyHieu: 'DK', nhom: 'Bảng mạch', mucDo: 'tinh-toan', rong: 190, cao: 170,
    moTa: 'Nhận lệnh từ Arduino hoặc ESP32 rồi cấp dòng điện lớn cho 2 động cơ, đổi được chiều quay.',
    chan: [
      c('out1', 'OUT1 (động cơ A)', 4, 50), c('out2', 'OUT2 (động cơ A)', 4, 74),
      c('out3', 'OUT3 (động cơ B)', 186, 50), c('out4', 'OUT4 (động cơ B)', 186, 74),
      c('12v', '12V (nguồn động cơ)', 26, 166, 'duong'), c('gnd', 'GND (cực âm)', 44, 166, 'am'), c('5v', '5V', 62, 166, 'duong'),
      c('ena', 'ENA (tốc độ A)', 88, 166, 'tin-hieu'),
      ...[1, 2, 3, 4].map((n) => c(`in${n}`, `IN${n} (lệnh ${n})`, 88 + n * 15, 166, 'tin-hieu')),
      c('enb', 'ENB (tốc độ B)', 163, 166, 'tin-hieu'),
    ],
    thongSo: [],
  },
  {
    loai: 'dong-co-dc', ten: 'Động cơ DC', kyHieu: 'DC', nhom: 'Động cơ', mucDo: 'tinh-toan', rong: 130, cao: 70,
    moTa: 'Quay khi có điện. Đổi hai dây cho nhau thì động cơ quay ngược lại.',
    chan: [c('1', 'Dây 1', 3, 22), c('2', 'Dây 2', 3, 48)],
    thongSo: [{ id: 'dienAp', ten: 'Điện áp định mức', kieu: 'so', macDinh: 6, donVi: 'V', min: 1, max: 48, giaiThich: 'Mức điện áp nhà sản xuất khuyên dùng.' },
      { id: 'dong', ten: 'Dòng khi đang quay', kieu: 'so', macDinh: 200, donVi: 'mA', min: 1, max: 20_000, giaiThich: 'Xem trên trang bán hàng. Lúc vừa khởi động, dòng thật có thể lớn gấp nhiều lần.' },
      { id: 'rpm', ten: 'Tốc độ khi không tải', kieu: 'so', macDinh: 290, donVi: 'vòng/phút', min: 1, max: 30_000, giaiThich: 'Số vòng mỗi phút ở điện áp định mức. 290 là của động cơ N20 6 V, hộp số 75,81:1. Khi kéo nặng động cơ quay chậm hơn số này.' }],
  },
  {
    loai: 'coi', ten: 'Còi (buzzer)', kyHieu: 'BZ', nhom: 'Linh kiện cơ bản', mucDo: 'dieu-khien', rong: 105, cao: 118,
    moTa: 'Phát ra tiếng. Loại thụ động phát được nhiều nốt nhạc theo chương trình. Loại chủ động cứ có điện là kêu một tiếng.',
    luuY: 'Khi đang chạy, tiếng phát ra loa của máy. Bấm vào còi để tắt hoặc bật tiếng. Hai loại còi nhìn rất giống nhau, khi mua hãy hỏi rõ.',
    chan: phong(1.4, [c('am', 'Chân âm (−)', 27, 84, 'am'), c('duong', 'Chân dương (+)', 37, 84, 'duong')]),
    thongSo: [{ id: 'kieu', ten: 'Loại', kieu: 'chon', macDinh: 'thu-dong', luaChon: [['thu-dong', 'Thụ động: phát nốt nhạc'], ['chu-dong', 'Chủ động: có điện là kêu']] }],
  },
  {
    loai: 'servo', ten: 'Động cơ servo', kyHieu: 'SV', nhom: 'Động cơ', mucDo: 'dieu-khien', rong: 204, cao: 143.4,
    moTa: 'Động cơ quay tới đúng góc được yêu cầu rồi giữ yên ở đó, từ 0 đến 180 độ. Hay dùng làm tay robot, cửa tự động, thanh chắn.',
    luuY: 'Dây nâu là GND, dây đỏ là nguồn 5 V, dây cam nhận lệnh. Một servo nhỏ lấy điện từ chân 5V của Arduino để thử thì được; MG996R, nhiều servo hoặc kéo nặng thì cần nguồn 5 V riêng, và nối chung GND với bo mạch. Servo thật có thể lệch vài độ. M-Lab không có cảm biến đo dòng thật, nên số dòng của servo chỉ là số tham khảo.',
    chan: phong(1.2, [c('gnd', 'GND (dây nâu)', 0, 50, 'am'), c('vcc', 'Nguồn 5 V (dây đỏ)', 0, 59.5, 'duong'), c('lenh', 'Nhận lệnh (dây cam)', 0, 69, 'tin-hieu')]),
    thongSo: [
      { id: 'loaiServo', ten: 'Loại servo', kieu: 'chon', macDinh: 'sg90', luaChon: [['sg90', 'SG90 (nhỏ, bánh răng nhựa)'], ['mg90s', 'MG90S (nhỏ, bánh răng kim loại)'], ['mg996r', 'MG996R (to, khỏe)']] },
      { id: 'tocDo', ten: 'Thời gian quay 60 độ', kieu: 'so', macDinh: 0.1, donVi: 'giây', min: 0.03, max: 2, giaiThich: 'Tính ở 4,8 V, khi không nâng gì. Đổi loại servo thì ô này về số tham khảo của loại đó. Bạn sửa được theo servo thật của mình.' }],
  },
  {
    loai: 'man-hinh-lcd', ten: 'Màn hình LCD 16×2 (I2C)', kyHieu: 'LCD', nhom: 'Màn hình', mucDo: 'dieu-khien', rong: 302.4, cao: 136,
    moTa: 'Hiện chữ và số, 2 dòng, mỗi dòng 16 ký tự. Loại I2C có mạch nhỏ gắn sau lưng nên chỉ cần 4 dây.',
    luuY: 'Arduino Uno: SDA vào A4, SCL vào A5. ESP32: SDA vào D21, SCL vào D22, VCC vào VIN (5 V). Màn hình không có chữ tiếng Việt có dấu. Màn hình thật nếu sáng đèn mà không thấy chữ thì vặn núm độ tương phản ở mặt sau.',
    chan: [c('gnd', 'GND (cực âm)', 4, 32, 'am'), c('vcc', 'VCC (nguồn 5 V)', 4, 41.5, 'duong'), c('sda', 'SDA (dữ liệu)', 4, 51, 'tin-hieu'), c('scl', 'SCL (nhịp)', 4, 60.5, 'tin-hieu')],
    thongSo: [{ id: 'nen', ten: 'Màu nền', kieu: 'chon', macDinh: 'blue', luaChon: [['blue', 'Xanh dương, chữ trắng'], ['green', 'Xanh lá, chữ đen']] },
      { id: 'diaChi', ten: 'Địa chỉ I2C', kieu: 'chon', macDinh: '0x27', luaChon: [['0x27', '0x27 (hay gặp nhất)'], ['0x3F', '0x3F']], giaiThich: 'Số nhà của màn hình trên hai dây I2C. Số trong chương trình phải giống số này.' }],
  },
  {
    loai: 'von-ke', ten: 'Đồng hồ đo điện áp (vôn kế)', kyHieu: 'V', nhom: 'Đồng hồ đo', mucDo: 'tinh-toan', rong: 110, cao: 96,
    moTa: 'Đo điện áp giữa hai điểm. Nối song song: đầu + và đầu − của đồng hồ vào hai chân của món cần đo. Số âm nghĩa là hai đầu đang ngược.',
    luuY: 'Không mắc nối tiếp vào mạch, vì vôn kế gần như không cho dòng đi qua.',
    chan: [c('duong', 'Đầu đo +', 30, 92, 'duong'), c('am', 'Đầu đo −', 80, 92, 'am')], thongSo: [],
  },
  {
    loai: 'ampe-ke', ten: 'Đồng hồ đo dòng điện (ampe kế)', kyHieu: 'A', nhom: 'Đồng hồ đo', mucDo: 'tinh-toan', rong: 110, cao: 96,
    moTa: 'Đo dòng điện chạy qua nó. Nối tiếp: tháo một dây trong mạch rồi cho dòng đi vào đầu +, ra đầu −. Số âm nghĩa là hai đầu đang ngược.',
    luuY: 'Không nối thẳng ampe kế vào hai cực của nguồn. Như vậy là ngắn mạch.',
    chan: [c('duong', 'Đầu đo +', 30, 92, 'duong'), c('am', 'Đầu đo −', 80, 92, 'am')], thongSo: [],
  },
];

const BANG = new Map(DANH_MUC.map((l) => [l.loai, l]));
export const timLinhKien = (loai: string) => BANG.get(loai);
export const thongSoMacDinh = (l: LinhKien) => Object.fromEntries(l.thongSo.map((t) => [t.id, t.macDinh]));

export const kichThuoc = (l: LinhKien, xoay: Xoay) => (xoay % 180 ? { rong: l.cao, cao: l.rong } : { rong: l.rong, cao: l.cao });
export function viTriChan(l: LinhKien, p: Chan, xoay: Xoay) {
  if (xoay === 90) return { x: l.cao - p.y, y: p.x };
  if (xoay === 180) return { x: l.rong - p.x, y: l.cao - p.y };
  if (xoay === 270) return { x: p.y, y: l.rong - p.x };
  return { x: p.x, y: p.y };
}

/** Các nhóm chân luôn thông nhau bên trong linh kiện. */
export function chanThongNhau(loai: string): string[][] {
  if (loai === 'breadboard')
    return Array.from({ length: SO_COT }, (_, i) => i + 1).flatMap((k) => [HANG.slice(0, 5).map((h) => h + k), HANG.slice(5).map((h) => h + k)]);
  if (loai === 'dau-noi') return [['v1', 'r1'], ['v2', 'r2']];
  if (loai === 'nut-nhan') return [['1t', '1p'], ['2t', '2p']];
  if (loai === 'arduino-uno') return [['GND1', 'GND2', 'GND3']];
  if (loai === 'esp32') return [['GND1', 'GND2']];
  return [];
}
