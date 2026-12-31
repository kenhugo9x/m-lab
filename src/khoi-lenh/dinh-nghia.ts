import * as Blockly from 'blockly/core';
import * as vi from 'blockly/msg/vi';
import 'blockly/blocks';
import { ROUTER } from '../tinh-toan/song';
import { dsChan, type ViecChan } from './chan';

Blockly.setLocale(Object.fromEntries(Object.entries(vi as unknown as Record<string, unknown>).filter((e): e is [string, string] => typeof e[1] === 'string').map(([k, v]) => [k, v.replace(/mảnh/g, 'khối').replace(/Mảnh/g, 'Khối')])));
Blockly.Msg.VARIABLES_DEFAULT_NAME = 'x';

let boHienTai = 'arduino-uno';
export const datBo = (bo: string) => { boHienTai = bo; };
const chan = (viec: ViecChan) => () => dsChan(boHienTai, viec).map((c) => [c, c] as [string, string]);
const oChan = (viec: ViecChan) => new Blockly.FieldDropdown(chan(viec));
/** Nốt nhạc từ Đô giữa đàn, tần số theo Hz */
const NOT: [string, string][] = [['Đô', '262'], ['Rê', '294'], ['Mi', '330'], ['Fa', '349'], ['Son', '392'], ['La', '440'], ['Si', '494'], ['Đô cao', '523'], ['Rê cao', '587'], ['Mi cao', '659'], ['Fa cao', '698'], ['Son cao', '784'], ['nghỉ', '0']];
const oDong = () => new Blockly.FieldDropdown([['dòng 1', '0'], ['dòng 2', '1']]);
const MAU = { chinh: 160, ra: 20, vao: 210, cam: 280, cho: 45, song: 190, bt: 250, dongCo: 0, manHinh: 65, coi: 310 };

type K = Blockly.Block;
const lenh = (k: K, mau: number, goi: string) => { k.setPreviousStatement(true); k.setNextStatement(true); k.setColour(mau); k.setTooltip(goi); k.setInputsInline(true); };
const tri = (k: K, kieu: string, mau: number, goi: string) => { k.setOutput(true, kieu); k.setColour(mau); k.setTooltip(goi); k.setInputsInline(true); };

Object.assign(Blockly.Blocks, {
  ml_chinh: { init(this: K) {
    this.appendDummyInput().appendField('khi có điện, làm một lần');
    this.appendStatementInput('DAU');
    this.appendDummyInput().appendField('sau đó lặp lại mãi');
    this.appendStatementInput('LAP');
    this.setColour(MAU.chinh); this.setDeletable(false); this.setTooltip('Đặt các khối khác vào hai chỗ trống này. Khối nằm ngoài sẽ không chạy.');
  } },
  ml_ghi: { init(this: K) { this.appendDummyInput().appendField('đặt chân').appendField(oChan('ra'), 'CHAN').appendField(new Blockly.FieldDropdown([['BẬT', 'BAT'], ['TẮT', 'TAT']]), 'MUC'); lenh(this, MAU.ra, 'BẬT: chân có điện. TẮT: chân về 0 V.'); } },
  ml_manh: { init(this: K) { this.appendValueInput('V').setCheck('Number').appendField('đặt chân').appendField(oChan('manh'), 'CHAN').appendField('mạnh'); this.appendDummyInput().appendField('%'); lenh(this, MAU.ra, 'Bật tắt rất nhanh để LED sáng mờ hoặc động cơ quay chậm. 0 là tắt, 100 là mạnh nhất.'); } },
  ml_cho: { init(this: K) { this.appendValueInput('S').setCheck('Number').appendField('chờ'); this.appendDummyInput().appendField('giây'); lenh(this, MAU.cho, 'Tạm dừng chương trình.'); } },
  ml_in: { init(this: K) { this.appendDummyInput().appendField('ghi ra màn hình').appendField(new Blockly.FieldTextInput('Xin chào'), 'CHU'); lenh(this, MAU.cho, 'Chữ hiện trong bảng Kết quả. Trên bo thật, chữ hiện ở Serial Monitor.'); } },
  ml_in_so: { init(this: K) { this.appendValueInput('V').setCheck(['Number', 'Boolean']).appendField('ghi ra màn hình').appendField(new Blockly.FieldTextInput('Số đo:'), 'CHU').appendField('kèm số'); lenh(this, MAU.cho, 'Ghi chữ kèm theo một con số.'); } },
  ml_nut: { init(this: K) { this.appendDummyInput().appendField('nút ở chân').appendField(oChan('nut'), 'CHAN').appendField('đang nhấn'); tri(this, 'Boolean', MAU.vao, 'Nối nút nhấn giữa chân này và GND. Không cần thêm điện trở.'); } },
  ml_doc: { init(this: K) { this.appendDummyInput().appendField('chân').appendField(oChan('vao'), 'CHAN').appendField('đang có điện'); tri(this, 'Boolean', MAU.vao, 'Đúng khi chân có điện áp cao hơn một nửa mức của bo mạch.'); } },
  ml_analog: { init(this: K) { this.appendDummyInput().appendField('số đo ở chân').appendField(oChan('analog'), 'CHAN'); tri(this, 'Number', MAU.vao, 'Đo điện áp thành con số. Arduino Uno: 0 đến 1023. ESP32: 0 đến 4095.'); } },
  ml_nhiet: { init(this: K) { this.appendDummyInput().appendField(new Blockly.FieldDropdown([['nhiệt độ °C', 'NHIET'], ['độ ẩm %', 'AM']]), 'LOAI').appendField('từ DHT22 ở chân').appendField(oChan('nut'), 'CHAN'); tri(this, 'Number', MAU.cam, 'Nối chân SDA của DHT22 vào chân này.'); } },
  ml_cach: { init(this: K) { this.appendDummyInput().appendField('khoảng cách cm, TRIG').appendField(oChan('ra'), 'TRIG').appendField('ECHO').appendField(oChan('vao'), 'ECHO'); tri(this, 'Number', MAU.cam, 'Đọc cảm biến HC-SR04.'); } },
  ml_servo: { init(this: K) { this.appendValueInput('V').setCheck('Number').appendField('quay servo ở chân').appendField(oChan('ra'), 'CHAN').appendField('tới'); this.appendDummyInput().appendField('độ'); lenh(this, MAU.dongCo, 'Servo quay tới góc này rồi giữ yên, từ 0 đến 180 độ. Nối dây cam của servo vào chân này.'); } },
  ml_lcd_chu: { init(this: K) { this.appendDummyInput().appendField('LCD').appendField(oDong(), 'DONG').appendField('ghi').appendField(new Blockly.FieldTextInput('Xin chao'), 'CHU'); lenh(this, MAU.manHinh, 'Ghi chữ lên màn hình LCD, tối đa 16 ký tự mỗi dòng. LCD không có chữ có dấu nên M-Lab tự bỏ dấu.'); } },
  ml_lcd_so: { init(this: K) { this.appendValueInput('V').setCheck(['Number', 'Boolean']).appendField('LCD').appendField(oDong(), 'DONG').appendField('ghi').appendField(new Blockly.FieldTextInput('Nhiet do:'), 'CHU').appendField('kèm số'); lenh(this, MAU.manHinh, 'Ghi chữ kèm một con số lên màn hình LCD.'); } },
  ml_lcd_xoa: { init(this: K) { this.appendDummyInput().appendField('xóa màn hình LCD'); lenh(this, MAU.manHinh, 'Xóa hết chữ trên màn hình LCD.'); } },
  ml_coi_not: { init(this: K) { this.appendValueInput('S').setCheck('Number').appendField('còi ở chân').appendField(oChan('ra'), 'CHAN').appendField('phát nốt').appendField(new Blockly.FieldDropdown(NOT), 'NOT').appendField('trong'); this.appendDummyInput().appendField('giây'); lenh(this, MAU.coi, 'Phát một nốt rồi mới làm tiếp khối sau. Dùng với còi loại thụ động.'); } },
  ml_coi_hz: { init(this: K) { this.appendValueInput('HZ').setCheck('Number').appendField('còi ở chân').appendField(oChan('ra'), 'CHAN').appendField('phát'); this.appendValueInput('S').setCheck('Number').appendField('Hz trong'); this.appendDummyInput().appendField('giây'); lenh(this, MAU.coi, 'Số Hz càng lớn thì tiếng càng cao. Tai người nghe được từ 20 đến 20 000 Hz.'); } },
  ml_ngat: { init(this: K) {
    this.appendDummyInput().appendField('ngắt: khi chân').appendField(oChan('ngat'), 'CHAN').appendField(new Blockly.FieldDropdown([['vừa nhấn nút', 'NHAN'], ['vừa có điện', 'LEN'], ['vừa mất điện', 'XUONG']]), 'KIEU').appendField('làm ngay');
    this.appendStatementInput('DO');
    lenh(this, MAU.vao, 'Phần bên trong chạy ngay khi chân đổi mức, kể cả lúc chương trình đang chờ. Đặt khối này ở phần “làm một lần”. Bên trong không dùng khối chờ.');
  } },
  ml_bt_mo: { init(this: K) { this.appendDummyInput().appendField('bật Bluetooth tên').appendField(new Blockly.FieldTextInput('ESP32 cua toi'), 'TEN'); lenh(this, MAU.bt, 'Để điện thoại tìm thấy và kết nối. Đặt ở phần “làm một lần”.'); } },
  ml_bt_nhan: { init(this: K) { this.appendDummyInput().appendField('Bluetooth vừa nhận chữ').appendField(new Blockly.FieldTextInput('bat'), 'CHU'); tri(this, 'Boolean', MAU.bt, 'Đúng một lần khi điện thoại vừa gửi đúng chữ này. Không phân biệt chữ hoa, chữ thường.'); } },
  ml_bt_gui: { init(this: K) { this.appendDummyInput().appendField('gửi qua Bluetooth').appendField(new Blockly.FieldTextInput('Đã bật đèn'), 'CHU'); lenh(this, MAU.bt, 'Gửi chữ tới điện thoại đang kết nối.'); } },
  ml_bt_gui_so: { init(this: K) { this.appendValueInput('V').setCheck(['Number', 'Boolean']).appendField('gửi qua Bluetooth').appendField(new Blockly.FieldTextInput('Nhiệt độ:'), 'CHU').appendField('kèm số'); lenh(this, MAU.bt, 'Gửi chữ kèm một con số tới điện thoại.'); } },
  ml_wifi_noi: { init(this: K) { this.appendDummyInput().appendField('nối WiFi tên').appendField(new Blockly.FieldTextInput(ROUTER.ten), 'TEN'); this.appendDummyInput().appendField('mật khẩu').appendField(new Blockly.FieldTextInput(ROUTER.matKhau), 'MK'); lenh(this, MAU.song, `Nối vào mạng WiFi có sẵn. Trong M-Lab có mạng ảo tên ${ROUTER.ten}, mật khẩu ${ROUTER.matKhau}. Bo thật thì ghi tên WiFi nhà bạn.`); } },
  ml_wifi_phat: { init(this: K) { this.appendDummyInput().appendField('phát WiFi tên').appendField(new Blockly.FieldTextInput('ESP32 cua toi'), 'TEN'); this.appendDummyInput().appendField('mật khẩu').appendField(new Blockly.FieldTextInput('12345678'), 'MK'); lenh(this, MAU.song, 'ESP32 tự phát một mạng WiFi riêng để điện thoại nối vào. Mật khẩu ít nhất 8 ký tự.'); } },
  ml_wifi_xong: { init(this: K) { this.appendDummyInput().appendField('đã nối WiFi'); tri(this, 'Boolean', MAU.song, 'Đúng khi ESP32 đang nối vào một mạng WiFi.'); } },
  ml_web_nut: { init(this: K) { this.appendDummyInput().appendField('nút web').appendField(new Blockly.FieldTextInput('Bật đèn'), 'CHU').appendField('vừa bấm'); tri(this, 'Boolean', MAU.song, 'Tạo một nút trên trang web của ESP32. Đúng một lần sau mỗi lần bấm trên điện thoại.'); } },
  ml_web_so: { init(this: K) { this.appendValueInput('V').setCheck(['Number', 'Boolean']).appendField('hiện lên web').appendField(new Blockly.FieldTextInput('Nhiệt độ'), 'CHU').appendField('số'); lenh(this, MAU.song, 'Hiện một con số trên trang web của ESP32, tự cập nhật mỗi giây.'); } },
});

const so = (NUM: number) => ({ shadow: { type: 'math_number', fields: { NUM } } });
const k = (type: string, inputs?: object, fields?: object) => ({ kind: 'block', type, ...(inputs && { inputs }), ...(fields && { fields }) });
const nhom = (name: string, colour: number, ...contents: object[]) => ({ kind: 'category', name, colour: String(colour), contents });

export const hopKhoi = (bo: string) => ({
  kind: 'categoryToolbox',
  contents: [
    nhom('Chân ra', MAU.ra, k('ml_ghi', undefined, bo === 'esp32' ? { CHAN: 'D2' } : { CHAN: 'D13' }), k('ml_manh', { V: so(50) })),
    nhom('Chân vào', MAU.vao, k('ml_nut'), k('ml_doc'), k('ml_analog'), k('ml_ngat')),
    nhom('Cảm biến', MAU.cam, k('ml_nhiet', undefined, { CHAN: 'D4' }), k('ml_cach', undefined, bo === 'esp32' ? { TRIG: 'D5', ECHO: 'D18' } : { TRIG: 'D9', ECHO: 'D10' })),
    nhom('Động cơ', MAU.dongCo, k('ml_servo', { V: so(90) }, { CHAN: bo === 'esp32' ? 'D13' : 'D9' })),
    nhom('Còi', MAU.coi, k('ml_coi_not', { S: so(0.4) }, { CHAN: bo === 'esp32' ? 'D25' : 'D8' }), k('ml_coi_hz', { HZ: so(1000), S: so(0.2) }, { CHAN: bo === 'esp32' ? 'D25' : 'D8' })),
    nhom('Màn hình', MAU.manHinh, k('ml_lcd_chu'), k('ml_lcd_so', { V: so(0) }, { DONG: '1' }), k('ml_lcd_xoa')),
    ...(bo === 'esp32' ? [nhom('WiFi', MAU.song, k('ml_wifi_noi'), k('ml_wifi_phat'), k('ml_web_nut'), k('ml_web_so', { V: so(0) }), k('ml_wifi_xong')), nhom('Bluetooth', MAU.bt, k('ml_bt_mo'), k('ml_bt_nhan'), k('ml_bt_gui'), k('ml_bt_gui_so', { V: so(0) }))] : []),
    nhom('Chờ, ghi', MAU.cho, k('ml_cho', { S: so(0.5) }), k('ml_in'), k('ml_in_so', { V: so(0) })),
    nhom('Nếu, lặp', 120, k('controls_if'), k('controls_ifelse'), k('logic_compare'), k('logic_operation'), k('logic_negate'), k('logic_boolean'), k('controls_repeat_ext', { TIMES: so(5) }), k('controls_whileUntil')),
    nhom('Phép tính', 230, k('math_number', undefined, { NUM: 10 }), k('math_arithmetic', { A: so(1), B: so(1) }), k('math_random_int', { FROM: so(1), TO: so(6) })),
    { kind: 'category', name: 'Biến', colour: '330', custom: 'VARIABLE' },
  ],
});
