/** Lỗi trong mã C++, kèm số dòng để chỉ cho người dùng. */
export class LoiMa extends Error { constructor(public dong: number, chu: string) { super(chu); } }

export interface Tu { loai: 'ten' | 'so' | 'chu' | 'ky-tu' | 'dau' | 'het'; chu: string; dong: number; so?: number; thuc?: boolean; duoi?: string }

export const THU_VIEN: Record<string, string[]> = {
  chung: ['Arduino.h', 'DHT.h', 'math.h', 'string.h', 'stdio.h', 'stdlib.h', 'stdint.h', 'Adafruit_Sensor.h', 'Servo.h', 'pitches.h', 'Wire.h', 'LiquidCrystal_I2C.h'],
  esp32: ['WiFi.h', 'WebServer.h', 'BluetoothSerial.h', 'ESP32Servo.h'],
};
const DAU = ['<<=', '>>=', '...', '::', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', ...'+-*/%=<>!&|^~?:;,.(){}[]'];
const THOAT: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', '\\': '\\', '"': '"', "'": "'" };

function tachDong(ma: string, dong: number, ra: Tu[]) {
  let i = 0;
  const loi = (c: string) => { throw new LoiMa(dong, c); };
  const byte = (n: number) => String.fromCharCode(n > 127 ? 0xf700 + n : n);
  const thoat = () => { const bat = /^[0-7]{1,3}/.exec(ma.slice(i + 1, i + 4)); if (bat) { i += 1 + bat[0].length; return byte(parseInt(bat[0], 8) & 255); } const c = ma[++i]; i++; if (c === 'x') { const m = /^[0-9a-f]{1,2}/i.exec(ma.slice(i)); if (!m) loi('Sau \\x phải là số hệ 16.'); i += m![0].length; return byte(parseInt(m![0], 16)); } return THOAT[c] ?? c; };
  while (i < ma.length) {
    const c = ma[i];
    if (c === '\n') { dong++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (ma.startsWith('//', i)) { while (i < ma.length && ma[i] !== '\n') i++; continue; }
    if (ma.startsWith('/*', i)) { const k = ma.indexOf('*/', i + 2); if (k < 0) loi('Ghi chú mở bằng /* nhưng chưa đóng bằng */.'); dong += ma.slice(i, k).split('\n').length - 1; i = k + 2; continue; }
    const tho = /^R"([^()\\\s]{0,16})\(/.exec(ma.slice(i, i + 24));
    if (tho) {
      const dau = i + tho[0].length, k = ma.indexOf(`)${tho[1]}"`, dau);
      if (k < 0) loi('Chuỗi R"( chưa được đóng.');
      ra.push({ loai: 'chu', chu: ma.slice(dau, k), dong }); dong += ma.slice(i, k).split('\n').length - 1; i = k + tho[1].length + 2; continue;
    }
    if (c === '"' || c === "'") {
      let s = ''; i++;
      while (ma[i] !== c) { if (i >= ma.length || ma[i] === '\n') loi(c === '"' ? 'Chuỗi chữ thiếu dấu " ở cuối.' : "Ký tự thiếu dấu ' ở cuối."); if (ma[i] === '\\') s += thoat(); else s += ma[i++]; }
      i++;
      if (c === "'" && (s.length !== 1 || (s > '\x7f' && !/[\uf780-\uf7ff]/.test(s)))) loi("Trong dấu ' ' chỉ được có một ký tự không dấu. Chuỗi chữ thì dùng dấu \" \".");
      const cu = ra[ra.length - 1];
      if (c === '"' && cu?.loai === 'chu') cu.chu += s; else ra.push({ loai: c === '"' ? 'chu' : 'ky-tu', chu: s, dong });
      continue;
    }
    const so = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)([uUlLfF]*)/.exec(ma.slice(i, i + 40));
    if (so) {
      const t = so[1], thuc = !/^0[xXbB]/.test(t) && /[.eE]/.test(t);
      if (/[A-Za-z_]/.test(ma[i + so[0].length] ?? '')) loi(`“${/^\w+/.exec(ma.slice(i))![0]}” không phải là số, cũng không phải tên hợp lệ. Tên không được bắt đầu bằng chữ số.`);
      ra.push({ loai: 'so', chu: so[0], dong, so: !thuc && /^0\d+$/.test(t) ? parseInt(t, 8) : Number(t), thuc: thuc || /[fF]/.test(so[4]) && !/^0[xX]/.test(t), duoi: so[4].toLowerCase() });
      i += so[0].length; continue;
    }
    const ten = /^[A-Za-z_]\w*/.exec(ma.slice(i, i + 80));
    if (ten) { ra.push({ loai: 'ten', chu: ten[0], dong }); i += ten[0].length; continue; }
    const d = DAU.find((x) => ma.startsWith(x, i));
    if (!d) loi(/[“”‘’]/.test(c) ? `Dấu ngoặc kép ${c} sai kiểu. Hãy gõ lại bằng dấu " thẳng.` : `Ký tự “${c}” không dùng được trong mã C++. Tên biến chỉ gồm chữ không dấu, số và dấu gạch dưới.`);
    ra.push({ loai: 'dau', chu: d!, dong }); i += d!.length;
  }
}

/** Tách mã thành từng từ, xử lý luôn các dòng bắt đầu bằng #. */
export function tachTu(ma: string, bo: string): { tu: Tu[]; thuVien: Set<string> } {
  const ra: Tu[] = [], thuVien = new Set<string>(), esp = bo === 'esp32';
  const dn = new Map<string, Tu[]>(Object.keys(esp ? { ESP32: 1, ARDUINO_ARCH_ESP32: 1, CONFIG_BT_ENABLED: 1, CONFIG_BLUEDROID_ENABLED: 1, CONFIG_BT_SPP_ENABLED: 1, ARDUINO: 1 } : { ARDUINO_AVR_UNO: 1, ARDUINO_ARCH_AVR: 1, __AVR__: 1, ARDUINO: 1 }).map((k) => [k, [{ loai: 'so', chu: '1', dong: 0, so: 1 }]]));
  // Bỏ ghi chú trong dòng # rồi xử lý từng dòng
  const dong = ma.replace(/\r\n?/g, '\n').split('\n'), dieuKien: { dung: boolean; da: boolean; dong: number }[] = [];
  let doan = '', doanDong = 1, trongGhiChu = false, trongTho = '';
  const xa = () => { tachDong(doan, doanDong, giuTu); doan = ''; };
  let giuTu: Tu[] = [];
  const thay = (ds: Tu[], tranh: string[] = []): Tu[] => ds.flatMap((t) => (t.loai === 'ten' && dn.has(t.chu) && !tranh.includes(t.chu) ? thay(dn.get(t.chu)!, [...tranh, t.chu]).map((x) => ({ ...x, dong: t.dong })) : [t]));
  const dayTu = () => { xa(); ra.push(...thay(giuTu)); giuTu = []; };
  dong.forEach((d, k) => {
    const so = k + 1, m = !trongGhiChu && !trongTho && /^\s*#\s*(\w*)\s*(.*)$/.exec(d), loi = (c: string) => { throw new LoiMa(so, c); };
    const bo = dieuKien.some((x) => !x.dung);
    if (!m) {
      if (!bo) doan += d; doan += '\n';
      if (trongTho) { if (d.includes(trongTho)) trongTho = ''; }
      else { const r = /R"([^()\\\s]{0,16})\(/.exec(d); if (r && !d.slice(r.index).includes(`)${r[1]}"`)) trongTho = `)${r[1]}"`; const a = d.lastIndexOf('/*'), b = d.lastIndexOf('*/'); if (a > b && !/\/\/.*\/\*/.test(d)) trongGhiChu = true; else if (b >= 0) trongGhiChu = false; }
      return;
    }
    const [, lenh, tho] = m, phan = tho.replace(/\/\/.*$|\/\*.*?\*\//g, '').trim();
    dayTu(); doanDong = so + 1;
    if (['if', 'ifdef', 'ifndef'].includes(lenh)) {
      let dung = true;
      if (lenh === 'if') {
        const b = phan.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, t) => (dn.has(t) ? '1' : '0')).replace(/[A-Za-z_]\w*/g, (t) => String(dn.get(t)?.[0]?.so ?? 0));
        if (!/^[\d\s!&|()<>=+-]+$/.test(b)) loi('Dòng #if này phức tạp quá, M-Lab chưa hiểu.');
        try { dung = !!new Function(`return (${b})`)(); } catch { loi('Dòng #if này viết chưa đúng.'); }
      } else dung = dn.has(phan) === (lenh === 'ifdef');
      dieuKien.push({ dung, da: dung, dong: so });
    } else if (lenh === 'else' || lenh === 'elif') { const x = dieuKien[dieuKien.length - 1] ?? loi(`#${lenh} không có #if ở trên.`); x.dung = !x.da && lenh === 'else'; x.da ||= x.dung; }
    else if (lenh === 'endif') { if (!dieuKien.pop()) loi('#endif không có #if ở trên.'); }
    else if (bo) { /* phần bị bỏ qua */ }
    else if (lenh === 'include') {
      const t = /^[<"]([^>"]+)[>"]$/.exec(phan)?.[1];
      if (!t) loi('Dòng #include phải có dạng #include <TenThuVien.h>.');
      const co = [...THU_VIEN.chung, ...(esp ? THU_VIEN.esp32 : [])];
      if (t === 'LiquidCrystal.h') loi('M-Lab có màn hình LCD loại I2C 4 chân. Hãy dùng #include <LiquidCrystal_I2C.h>. Loại 16 chân (LiquidCrystal.h) chưa có.');
      if (!co.includes(t!)) loi(THU_VIEN.esp32.includes(t!) ? `Thư viện ${t} chỉ dùng được với ESP32, không có trên Arduino Uno.` : `M-Lab chưa mô phỏng thư viện ${t}. Hiện hỗ trợ: ${co.filter((x) => !/^(math|string|std)/.test(x)).join(', ')}.`);
      thuVien.add(t!);
    } else if (lenh === 'define') {
      const x = /^(\w+)(\()?\s*(.*)$/.exec(phan);
      if (!x) loi('Dòng #define phải có dạng #define TEN giá_trị.');
      if (x![2] && phan[x![1].length] === '(') loi('M-Lab chưa hiểu #define có tham số. Hãy viết thành một hàm.');
      const t: Tu[] = []; tachDong(x![2] ? x![2] + x![3] : x![3], so, t);
      if (t[t.length - 1]?.chu === ';') loi('Dòng #define không có dấu ; ở cuối.');
      dn.set(x![1], t);
    } else if (lenh === 'undef') dn.delete(phan);
    else if (lenh === 'error') loi(`Chương trình tự báo lỗi: ${phan}`);
    else if (lenh !== 'pragma' && lenh !== '') loi(`Lệnh #${lenh} không đúng.`);
  });
  if (dieuKien.length) throw new LoiMa(dieuKien[0].dong, '#if chưa có #endif.');
  dayTu();
  ra.push({ loai: 'het', chu: 'cuối chương trình', dong: ra[ra.length - 1]?.dong ?? 1 });
  return { tu: ra, thuVien };
}
