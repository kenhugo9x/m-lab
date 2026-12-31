import type { ChuongTrinh, Khoi } from '../kieu';
import { khongDau } from '../giao-dien/chu';
import { soChan } from './chan';
import { cheDoChan, chuoi, moiKhoi, oCon as con, thanChuongTrinh } from './thong-dich';

const CAM = new Set('int float if else for while do return void setup loop delay random pow max min dht cach true false new delete class this switch case break default char long short bool double const static map abs round sq sin cos tan log exp'.split(' '));

/** Chương trình khối có dùng WiFi, Bluetooth, servo, LCD, còi, ngắt thì được chạy qua mã C++ tạo ra từ nó, để giống hệt trên bo thật. */
export const canMa = (ct?: ChuongTrinh) => [...moiKhoi(thanChuongTrinh(ct))].some((k) => /^ml_(wifi|web|bt|servo|lcd|coi|ngat)/.test(k.type));
const html = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Đổi khối lệnh sang mã C++ cho Arduino IDE, cùng ý nghĩa với phần mô phỏng. */
export function maArduino(ct: ChuongTrinh | undefined, bo: string): string {
  const goc = thanChuongTrinh(ct), cd = cheDoChan(ct);
  const ten = new Map<string, string>();
  for (const v of ct?.variables ?? []) {
    let t = khongDau(v.name).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'bien';
    if (/^\d/.test(t) || CAM.has(t) || /^(i|dht|cach|servo|lcd|ngat)\d*$/.test(t)) t = `b_${t}`;
    const g = t; let i = 2; while ([...ten.values()].includes(t)) t = `${g}_${i++}`;
    ten.set(v.id, t);
  }
  const dung = new Set<string>(), tatCa = [...moiKhoi(goc)];
  const web = (loai: string) => [...new Set(tatCa.filter((k) => k.type === loai).map((k) => String(k.fields?.CHU)))];
  const nutWeb = web('ml_web_nut'), soWeb = web('ml_web_so'), coWeb = nutWeb.length + soWeb.length > 0, coWifi = tatCa.some((k) => /^ml_(wifi|web)/.test(k.type)), coBt = tatCa.some((k) => k.type.startsWith('ml_bt'));
  const servo = [...new Set(tatCa.filter((k) => k.type === 'ml_servo').map((k) => soChan(k.fields?.CHAN)))];
  /** LCD không có chữ có dấu; ký hiệu độ là ký tự số 223 */
  const chuLcd = (s: unknown) => JSON.stringify(String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\x20-\x7e°]/g, '?')).replace(/°/g, '\\xDF" "');
  const coLcd = tatCa.some((k) => k.type.startsWith('ml_lcd'));
  const phucVu = (l: string) => (coWeb ? `${l}mayChu.handleClient();\n` : '');
  const bien = (k: Khoi) => { const id = k.fields!.VAR.id; if (!ten.has(id)) ten.set(id, `bien_${ten.size + 1}`); dung.add(id); return ten.get(id)!; };
  const so = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
  const chu = (s: unknown) => JSON.stringify(String(s));
  const tri = (k?: Khoi): string => {
    if (!k) return '0.0';
    const f = k.fields ?? {}, a = (t: string) => tri(con(k, t));
    switch (k.type) {
      case 'math_number': return Number(f.NUM) < 0 ? `(${so(Number(f.NUM))})` : so(Number(f.NUM));
      case 'logic_boolean': return f.BOOL === 'TRUE' ? 'true' : 'false';
      case 'math_arithmetic': return f.OP === 'POWER' ? `pow(${a('A')}, ${a('B')})` : `(${a('A')} ${{ ADD: '+', MINUS: '-', MULTIPLY: '*', DIVIDE: '/' }[f.OP as string]} ${a('B')})`;
      case 'math_random_int': return `(float)random((long)${a('FROM')}, (long)${a('TO')} + 1)`;
      case 'logic_compare': return `(${a('A')} ${{ EQ: '==', NEQ: '!=', LT: '<', LTE: '<=', GT: '>', GTE: '>=' }[f.OP as string]} ${a('B')})`;
      case 'logic_operation': return `(${a('A')} ${f.OP === 'AND' ? '&&' : '||'} ${a('B')})`;
      case 'logic_negate': return `!(${a('BOOL')})`;
      case 'variables_get': return bien(k);
      case 'ml_doc': return `(digitalRead(${soChan(f.CHAN)}) == HIGH)`;
      case 'ml_nut': return `(digitalRead(${soChan(f.CHAN)}) == LOW)`;
      case 'ml_analog': return `(float)analogRead(${soChan(f.CHAN)})`;
      case 'ml_nhiet': return `dht${soChan(f.CHAN)}.${f.LOAI === 'AM' ? 'readHumidity' : 'readTemperature'}()`;
      case 'ml_web_nut': return `vuaBam(${nutWeb.indexOf(String(f.CHU))})`;
      case 'ml_bt_nhan': return `nhanChu(${chu(f.CHU)})`;
      case 'ml_wifi_xong': return '(WiFi.status() == WL_CONNECTED)';
      case 'ml_cach': return `doKhoangCach(${soChan(f.TRIG)}, ${soChan(f.ECHO)})`;
      default: return `0.0 /* khối ${k.type} chưa hỗ trợ */`;
    }
  };
  let vong = 0;
  const hamNgat: string[] = [];
  const lam = (dau: Khoi | undefined, l: string): string => [...chuoi(dau)].map((k) => {
    const f = k.fields ?? {}, a = (t: string) => tri(con(k, t)), than = (t: string) => lam(con(k, t), `${l}  `);
    const hang = (t: string) => { const c = con(k, t); return !c ? 0 : c.type === 'math_number' ? Number(c.fields!.NUM) : null; };
    switch (k.type) {
      case 'ml_ghi': return `${l}digitalWrite(${soChan(f.CHAN)}, ${f.MUC === 'BAT' ? 'HIGH' : 'LOW'});\n`;
      case 'ml_manh': { const h = hang('V'); return `${l}analogWrite(${soChan(f.CHAN)}, ${h !== null ? Math.round(Math.min(100, Math.max(0, h)) * 2.55) : `(int)round(constrain(${a('V')}, 0.0, 100.0) * 2.55)`});\n`; }
      case 'ml_cho': { const h = hang('S'); return `${l}${coWeb ? 'choWeb' : 'delay'}(${h !== null ? Math.round(Math.max(0, h) * 1000) : `(unsigned long)fmax(0.0, ${a('S')} * 1000.0)`});\n`; }
      case 'ml_servo': { const h = hang('V'); return `${l}servo${soChan(f.CHAN)}.write(${h !== null ? Math.round(Math.min(180, Math.max(0, h))) : `(int)constrain(${a('V')}, 0.0, 180.0)`});\n`; }
      case 'ml_lcd_chu': return `${l}ghiLcd(${f.DONG}, ${chuLcd(f.CHU)});\n`;
      case 'ml_lcd_so': return `${l}ghiLcd(${f.DONG}, String(${chuLcd(`${f.CHU} `)}) + soGon(${a('V')}));\n`;
      case 'ml_lcd_xoa': return `${l}lcd.clear();\n`;
      case 'ml_coi_not': case 'ml_coi_hz': { const h = hang('S'); return `${l}phatTieng(${soChan(f.CHAN)}, ${k.type === 'ml_coi_not' ? f.NOT : `(int)${a('HZ')}`}, ${h !== null ? Math.round(Math.max(0, h) * 1000) : `(unsigned long)fmax(0.0, ${a('S')} * 1000.0)`});\n`; }
      case 'ml_ngat': {
        const nhan = f.KIEU === 'NHAN', ten = `ngat${hamNgat.push('')}`, i = hamNgat.length - 1, c = soChan(f.CHAN);
        hamNgat[i] = `void ${bo === 'esp32' ? 'IRAM_ATTR ' : ''}${ten}() {\n${nhan ? '  // Bỏ qua các lần nảy của nút trong 0,2 giây\n  static unsigned long truoc = 0;\n  if (millis() - truoc < 200) return;\n  truoc = millis();\n' : ''}${lam(con(k, 'DO'), '  ')}}\n`;
        return `${l}attachInterrupt(digitalPinToInterrupt(${c}), ${ten}, ${f.KIEU === 'LEN' ? 'RISING' : 'FALLING'});\n`;
      }
      case 'ml_in': return `${l}Serial.println(${chu(f.CHU)});\n`;
      case 'ml_in_so': return `${l}Serial.print(${chu(`${f.CHU} `)});\n${l}Serial.println(${a('V')});\n`;
      case 'ml_wifi_noi': return `${l}noiWiFi(${chu(f.TEN)}, ${chu(f.MK)});\n`;
      case 'ml_wifi_phat': return `${l}phatWiFi(${chu(f.TEN)}, ${chu(f.MK)});\n`;
      case 'ml_bt_mo': return `${l}if (!SerialBT.hasClient()) SerialBT.begin(${chu(f.TEN)});\n`;
      case 'ml_bt_gui': return `${l}SerialBT.println(${chu(f.CHU)});\n`;
      case 'ml_bt_gui_so': return `${l}SerialBT.print(${chu(`${f.CHU} `)});\n${l}SerialBT.println(${a('V')});\n`;
      case 'ml_web_so': return `${l}soWeb[${soWeb.indexOf(String(f.CHU))}] = ${a('V')};\n`;
      case 'variables_set': return `${l}${bien(k)} = ${a('VALUE')};\n`;
      case 'math_change': return `${l}${bien(k)} += ${a('DELTA')};\n`;
      case 'controls_repeat_ext': { const i = `i${++vong}`; return `${l}for (long ${i} = 0; ${i} < (long)${a('TIMES')}; ${i}++) {\n${phucVu(`${l}  `)}${than('DO')}${l}}\n`; }
      case 'controls_whileUntil': return `${l}while (${f.MODE === 'WHILE' ? '' : '!'}(${a('BOOL')})) {\n${phucVu(`${l}  `)}${than('DO')}${l}}\n`;
      case 'controls_if': case 'controls_ifelse': {
        let s = '';
        for (let i = 0; k.inputs && (`IF${i}` in k.inputs || `DO${i}` in k.inputs); i++) s += `${i ? ' else ' : l}if (${a(`IF${i}`)}) {\n${than(`DO${i}`)}${l}}`;
        if (con(k, 'ELSE')) s += `${s ? ' else ' : l}{\n${than('ELSE')}${l}}`;
        return s && `${s}\n`;
      }
      default: return `${l}// Khối ${k.type} chưa hỗ trợ\n`;
    }
  }).join('');
  const dau = lam(con(goc, 'DAU'), '  '), lap = lam(con(goc, 'LAP'), '  ');
  const coIn = tatCa.some((k) => k.type.startsWith('ml_in')) || coWifi;
  const phan = [`// Tạo bởi M-Lab, dùng cho ${bo === 'esp32' ? 'ESP32 DevKit V1' : 'Arduino Uno'}\n`];
  if (cd.nhiet.length) phan.push(`// Cần cài thư viện "DHT sensor library" của Adafruit\n#include <DHT.h>\n${cd.nhiet.map((c) => `DHT dht${soChan(c)}(${soChan(c)}, DHT22);\n`).join('')}`);
  if (servo.length) phan.push(`${bo === 'esp32' ? '// Cần cài thư viện "ESP32Servo"\n#include <ESP32Servo.h>' : '#include <Servo.h>'}\n${servo.map((c) => `Servo servo${c};\n`).join('')}`);
  if (coLcd) phan.push(`// Cần cài thư viện "LiquidCrystal I2C". Nếu không thấy chữ, thử đổi 0x27 thành 0x3F
#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);

// Ghi một dòng, thêm dấu cách để xóa chữ cũ
void ghiLcd(int dong, String chu) {
  while (chu.length() < 16) chu += " ";
  lcd.setCursor(0, dong);
  lcd.print(chu.substring(0, 16));
}
${tatCa.some((k) => k.type === 'ml_lcd_so') ? '\n// Số tròn thì không ghi phần lẻ\nString soGon(float so) {\n  return String(so, so == (long)so ? 0 : 1);\n}\n' : ''}`);
  if (coWifi) phan.push(`#include <WiFi.h>\n${coWeb ? '#include <WebServer.h>\nWebServer mayChu(80);\n' : ''}`);
  if (coBt) phan.push(`#include <BluetoothSerial.h>\nBluetoothSerial SerialBT;\nString chuNhan = "";\n${tatCa.some((k) => k.type === 'ml_bt_nhan') ? '\n// Đúng một lần khi điện thoại vừa gửi đúng chữ này\nbool nhanChu(const char* chu) {\n  if (SerialBT.available()) {\n    chuNhan = SerialBT.readStringUntil(\'\\n\');\n    chuNhan.trim();\n  }\n  if (!chuNhan.equalsIgnoreCase(chu)) return false;\n  chuNhan = "";\n  return true;\n}\n' : ''}`);
  if (dung.size) phan.push([...dung].map((id) => `${hamNgat.length ? 'volatile ' : ''}float ${ten.get(id)} = 0;\n`).join(''));
  if (cd.cach.length) phan.push('// Trả về khoảng cách theo cm, hoặc nan nếu không đọc được\nfloat doKhoangCach(int trig, int echo) {\n  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n  unsigned long t = pulseIn(echo, HIGH, 30000);\n  return t == 0 ? NAN : t / 58.0;\n}\n');
  if (coWeb) {
    const trang = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>ESP32</title><style>body{font-family:sans-serif;margin:16px;text-align:center}button{display:block;width:100%;padding:16px;margin:10px 0;font-size:18px;border:0;border-radius:10px;background:#1f6f5c;color:#fff}p{font-size:18px}</style></head><body><h2>ESP32</h2>${soWeb.map((t, i) => `<p>${html(t)}: <b id="s${i}">...</b></p>`).join('')}${nutWeb.map((t, i) => `<button onclick="fetch('/bam?n=${i}')">${html(t)}</button>`).join('')}${soWeb.length ? `<script>function doc(){fetch('/so').then(r=>r.text()).then(t=>t.split('\\n').forEach((x,i)=>{var o=document.getElementById('s'+i);if(o)o.textContent=x}))}doc();setInterval(doc,1000)</script>` : ''}</body></html>`;
    phan.push(`// Trang web mà điện thoại sẽ thấy\nconst char TRANG[] = R"trang(${trang})trang";\n${nutWeb.length ? `bool nutWeb[${nutWeb.length}];\n` : ''}${soWeb.length ? `float soWeb[${soWeb.length}];\n` : ''}
void guiTrang() {\n  mayChu.send(200, "text/html; charset=utf-8", TRANG);\n}\n${nutWeb.length ? `\nvoid nhanBam() {\n  int n = mayChu.arg("n").toInt();\n  if (n >= 0 && n < ${nutWeb.length}) nutWeb[n] = true;\n  mayChu.send(200, "text/plain", "ok");\n}\n\n// Đúng một lần cho mỗi lần bấm\nbool vuaBam(int n) {\n  bool b = nutWeb[n];\n  nutWeb[n] = false;\n  return b;\n}\n` : ''}${soWeb.length ? `\nvoid guiSo() {\n  String s = "";\n  for (int n = 0; n < ${soWeb.length}; n++) s += String(soWeb[n]) + "\\n";\n  mayChu.send(200, "text/plain", s);\n}\n` : ''}
// Chờ mà vẫn trả lời điện thoại\nvoid choWeb(unsigned long ms) {\n  unsigned long t = millis();\n  do {\n    mayChu.handleClient();\n    delay(2);\n  } while (millis() - t < ms);\n}\n`);
  }
  if (tatCa.some((k) => k.type.startsWith('ml_coi'))) { const nghi = coWeb ? 'choWeb' : 'delay'; phan.push(`// Phát tiếng rồi nghỉ một chút để hai nốt giống nhau không dính liền\nvoid phatTieng(int chan, int hz, unsigned long ms) {\n  if (hz > 0) tone(chan, hz);\n  ${nghi}(ms * 9 / 10);\n  noTone(chan);\n  ${nghi}(ms / 10);\n}\n`); }
  const co = (t: string) => tatCa.some((k) => k.type === t), moMay = coWeb ? '  mayChu.begin();\n' : '';
  if (co('ml_wifi_noi')) phan.push(`void noiWiFi(const char* ten, const char* matKhau) {\n  if (WiFi.status() == WL_CONNECTED) return;\n  WiFi.begin(ten, matKhau);\n  unsigned long t = millis();\n  while (WiFi.status() != WL_CONNECTED && millis() - t < 15000) delay(200);\n  if (WiFi.status() == WL_CONNECTED) {\n    Serial.print("Đã nối WiFi, địa chỉ http://");\n    Serial.println(WiFi.localIP());\n  } else {\n    Serial.println("Không nối được WiFi, hãy xem lại tên và mật khẩu");\n  }\n${moMay}}\n`);
  if (co('ml_wifi_phat')) phan.push(`void phatWiFi(const char* ten, const char* matKhau) {\n  static bool daPhat = false;\n  if (daPhat) return;\n  daPhat = true;\n  WiFi.softAP(ten, matKhau);\n  Serial.print("Đang phát WiFi, địa chỉ http://");\n  Serial.println(WiFi.softAPIP());\n${moMay}}\n`);
  const datChan = [
    ...cd.ra.map((c) => `  pinMode(${soChan(c)}, OUTPUT);\n`), ...cd.vao.map((c) => `  pinMode(${soChan(c)}, INPUT);\n`),
    ...cd.keoLen.filter((c) => !cd.nhiet.includes(c)).map((c) => `  pinMode(${soChan(c)}, INPUT_PULLUP);\n`), ...cd.nhiet.map((c) => `  dht${soChan(c)}.begin();\n`), ...servo.map((c) => `  servo${c}.attach(${c});\n`), ...(coLcd ? ['  lcd.init();\n  lcd.backlight();\n'] : []),
  ].join('');
  if (hamNgat.length) phan.push(`// Chạy ngay khi chân đổi mức, chen ngang chương trình chính\n${hamNgat.join('\n')}`);
  phan.push(`void setup() {\n${coIn ? `  Serial.begin(${bo === 'esp32' ? 115200 : 9600});\n` : ''}${datChan}${coWeb ? `  mayChu.on("/", guiTrang);\n${nutWeb.length ? '  mayChu.on("/bam", nhanBam);\n' : ''}${soWeb.length ? '  mayChu.on("/so", guiSo);\n' : ''}` : ''}${dau}}\n`, `void loop() {\n${phucVu('  ')}${lap}}\n`);
  return phan.join('\n');
}
