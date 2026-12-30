import type { ChuongTrinh, Khoi } from '../kieu';
import { khongDau } from '../giao-dien/chu';
import { soChan } from './chan';
import { cheDoChan, chuoi, moiKhoi, oCon as con, thanChuongTrinh } from './thong-dich';

const CAM = new Set('int float if else for while do return void setup loop delay random pow max min dht cach true false new delete class this switch case break default char long short bool double const static map abs round sq sin cos tan log exp'.split(' '));

/** Đổi khối lệnh sang mã C++ cho Arduino IDE, cùng ý nghĩa với phần mô phỏng. */
export function maArduino(ct: ChuongTrinh | undefined, bo: string): string {
  const goc = thanChuongTrinh(ct), cd = cheDoChan(ct);
  const ten = new Map<string, string>();
  for (const v of ct?.variables ?? []) {
    let t = khongDau(v.name).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'bien';
    if (/^\d/.test(t) || CAM.has(t) || /^(i|dht|cach)\d*$/.test(t)) t = `b_${t}`;
    const g = t; let i = 2; while ([...ten.values()].includes(t)) t = `${g}_${i++}`;
    ten.set(v.id, t);
  }
  const dung = new Set<string>();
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
      case 'ml_cach': return `doKhoangCach(${soChan(f.TRIG)}, ${soChan(f.ECHO)})`;
      default: return `0.0 /* khối ${k.type} chưa hỗ trợ */`;
    }
  };
  let vong = 0;
  const lam = (dau: Khoi | undefined, l: string): string => [...chuoi(dau)].map((k) => {
    const f = k.fields ?? {}, a = (t: string) => tri(con(k, t)), than = (t: string) => lam(con(k, t), `${l}  `);
    const hang = (t: string) => { const c = con(k, t); return !c ? 0 : c.type === 'math_number' ? Number(c.fields!.NUM) : null; };
    switch (k.type) {
      case 'ml_ghi': return `${l}digitalWrite(${soChan(f.CHAN)}, ${f.MUC === 'BAT' ? 'HIGH' : 'LOW'});\n`;
      case 'ml_manh': { const h = hang('V'); return `${l}analogWrite(${soChan(f.CHAN)}, ${h !== null ? Math.round(Math.min(100, Math.max(0, h)) * 2.55) : `(int)round(constrain(${a('V')}, 0.0, 100.0) * 2.55)`});\n`; }
      case 'ml_cho': { const h = hang('S'); return `${l}delay(${h !== null ? Math.round(Math.max(0, h) * 1000) : `(unsigned long)fmax(0.0, ${a('S')} * 1000.0)`});\n`; }
      case 'ml_in': return `${l}Serial.println(${chu(f.CHU)});\n`;
      case 'ml_in_so': return `${l}Serial.print(${chu(`${f.CHU} `)});\n${l}Serial.println(${a('V')});\n`;
      case 'variables_set': return `${l}${bien(k)} = ${a('VALUE')};\n`;
      case 'math_change': return `${l}${bien(k)} += ${a('DELTA')};\n`;
      case 'controls_repeat_ext': { const i = `i${++vong}`; return `${l}for (long ${i} = 0; ${i} < (long)${a('TIMES')}; ${i}++) {\n${than('DO')}${l}}\n`; }
      case 'controls_whileUntil': return `${l}while (${f.MODE === 'WHILE' ? '' : '!'}(${a('BOOL')})) {\n${than('DO')}${l}}\n`;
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
  const coIn = [...moiKhoi(goc)].some((k) => k.type.startsWith('ml_in'));
  const phan = [`// Tạo bởi M-Lab, dùng cho ${bo === 'esp32' ? 'ESP32 DevKit V1' : 'Arduino Uno'}\n`];
  if (cd.nhiet.length) phan.push(`// Cần cài thư viện "DHT sensor library" của Adafruit\n#include <DHT.h>\n${cd.nhiet.map((c) => `DHT dht${soChan(c)}(${soChan(c)}, DHT22);\n`).join('')}`);
  if (dung.size) phan.push([...dung].map((id) => `float ${ten.get(id)} = 0;\n`).join(''));
  if (cd.cach.length) phan.push('// Trả về khoảng cách theo cm, hoặc nan nếu không đọc được\nfloat doKhoangCach(int trig, int echo) {\n  digitalWrite(trig, LOW);\n  delayMicroseconds(2);\n  digitalWrite(trig, HIGH);\n  delayMicroseconds(10);\n  digitalWrite(trig, LOW);\n  unsigned long t = pulseIn(echo, HIGH, 30000);\n  return t == 0 ? NAN : t / 58.0;\n}\n');
  const datChan = [
    ...cd.ra.map((c) => `  pinMode(${soChan(c)}, OUTPUT);\n`), ...cd.vao.map((c) => `  pinMode(${soChan(c)}, INPUT);\n`),
    ...cd.keoLen.filter((c) => !cd.nhiet.includes(c)).map((c) => `  pinMode(${soChan(c)}, INPUT_PULLUP);\n`), ...cd.nhiet.map((c) => `  dht${soChan(c)}.begin();\n`),
  ].join('');
  phan.push(`void setup() {\n${coIn ? `  Serial.begin(${bo === 'esp32' ? 115200 : 9600});\n` : ''}${datChan}${dau}}\n`, `void loop() {\n${lap}}\n`);
  return phan.join('\n');
}
