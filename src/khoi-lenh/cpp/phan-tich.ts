import { LoiMa, type Tu } from './tach-tu';

export type LoaiSo = 'bool' | 'char' | 'i8' | 'u8' | 'i16' | 'u16' | 'i32' | 'u32' | 'i64' | 'f32' | 'f64';
export type Kieu = { k: LoaiSo | 'void' | 'String' | 'cstr' | 'auto' } | { k: 'mang'; con: Kieu; n: number | null } | { k: 'cau-truc' | 'lop'; ten: string } | { k: 'ham' };
export interface BienKhai { ten: string; kieu: Kieu; mang: (Bieu | null)[]; dau?: Bieu; dungTao?: Bieu[]; thamChieu?: boolean; dong: number }
export type Bieu = { dong: number } & (
  | { t: 'so'; so: number; kieu: Kieu } | { t: 'chu'; chu: string } | { t: 'ten'; ten: string } | { t: 'hai'; p: string; a: Bieu; b: Bieu } | { t: 'gan'; p: string; a: Bieu; b: Bieu }
  | { t: 'mot'; p: string; a: Bieu } | { t: 'tang'; p: '++' | '--'; truoc: boolean; a: Bieu } | { t: 'ba'; a: Bieu; b: Bieu; c: Bieu } | { t: 'goi'; ham: Bieu; ts: Bieu[] } | { t: 'chi-so'; a: Bieu; i: Bieu }
  | { t: 'thuoc'; a: Bieu; ten: string } | { t: 'ep'; kieu: Kieu; a: Bieu[] } | { t: 'co'; kieu?: Kieu; a?: Bieu } | { t: 'ds'; ds: Bieu[] } | { t: 'ham-tai-cho'; than: Lenh[]; ts: BienKhai[] });
export type Lenh = { dong: number } & (
  | { t: 'khai'; ds: BienKhai[]; tinh?: boolean; hang?: boolean } | { t: 'bieu'; a: Bieu } | { t: 'neu'; a: Bieu; b: Lenh; c?: Lenh } | { t: 'khi'; a: Bieu; b: Lenh } | { t: 'lam-khi'; a: Bieu; b: Lenh }
  | { t: 'for'; dau?: Lenh; a?: Bieu; sau?: Bieu; b: Lenh } | { t: 'for-trong'; bien: BienKhai; a: Bieu; b: Lenh } | { t: 'khoi'; ds: Lenh[] } | { t: 'tra'; a?: Bieu } | { t: 'thoat' } | { t: 'tiep' }
  | { t: 'chon'; a: Bieu; ds: ({ a?: Bieu; dong: number } | Lenh)[] } | { t: 'rong' });
export interface Ham { ten: string; tra: Kieu; ts: BienKhai[]; than: Lenh[] | null; dong: number }
export interface CauTruc { ten: string; o: BienKhai[] }
export interface ChuongTrinhCpp { thuVien: Set<string>; ham: Ham[]; toanCuc: Extract<Lenh, { t: 'khai' }>[]; cauTruc: Map<string, CauTruc>; hang: Map<string, Bieu | number> }

const LOP: Record<string, string> = { DHT: 'DHT.h', WebServer: 'WebServer.h', BluetoothSerial: 'BluetoothSerial.h', IPAddress: 'WiFi.h', Servo: 'Servo.h', LiquidCrystal_I2C: 'LiquidCrystal_I2C.h' };
/** Thư viện khác cũng có lớp này */
const CUNG_LOP: Record<string, string> = { Servo: 'ESP32Servo.h' };
const KHONG_CO: Record<string, string> = { LiquidCrystal: 'màn hình LCD loại 16 chân. Hãy dùng LiquidCrystal_I2C', Adafruit_SSD1306: 'màn hình OLED', WiFiClient: 'WiFiClient', HTTPClient: 'HTTPClient', WiFiServer: 'WiFiServer (hãy dùng WebServer)', SoftwareSerial: 'SoftwareSerial', std: 'thư viện std của C++', vector: 'vector' };
const BO_QUA = new Set(['const', 'static', 'volatile', 'constexpr', 'inline', 'extern', 'PROGMEM', 'IRAM_ATTR', 'register']);
const KHOA = new Set('if else for while do return break continue switch case default void setup_ struct enum typedef sizeof true false'.split(' '));
const UU_TIEN: string[][] = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
export const so = (k: LoaiSo): Kieu => ({ k });

export function phanTich(tu: Tu[], bo: string, thuVien: Set<string>): ChuongTrinhCpp {
  const esp = bo === 'esp32', INT = so(esp ? 'i32' : 'i16'), UINT = so(esp ? 'u32' : 'u16'), DOUBLE = so(esp ? 'f64' : 'f32');
  const TEN_KIEU: Record<string, Kieu> = {
    bool: so('bool'), boolean: so('bool'), byte: so('u8'), word: UINT, float: so('f32'), double: DOUBLE, String: { k: 'String' }, void: { k: 'void' }, auto: { k: 'auto' }, size_t: UINT,
    int8_t: so('i8'), uint8_t: so('u8'), int16_t: so('i16'), uint16_t: so('u16'), int32_t: so('i32'), uint32_t: so('u32'), int64_t: so('i64'), uint64_t: so('i64'),
  };
  const ct: ChuongTrinhCpp = { thuVien, ham: [], toanCuc: [], cauTruc: new Map(), hang: new Map() };
  let i = 0;
  const xem = (n = 0) => tu[Math.min(i + n, tu.length - 1)];
  const la = (c: string, n = 0) => { const t = xem(n); return (t.loai === 'dau' || t.loai === 'ten') && t.chu === c; };
  const loi = (chu: string, d = xem().dong): never => { throw new LoiMa(d, chu); };
  const an = (c: string) => (la(c) ? (i++, true) : false);
  const ten = (t: Tu) => (t.loai === 'chu' ? `"${t.chu.slice(0, 20)}"` : t.loai === 'het' ? 'cuối chương trình' : `“${t.chu}”`);
  const can = (c: string, vi = '') => {
    if (an(c)) return;
    const truoc = tu[i - 1] ?? xem();
    if (c === ';') loi(`Thiếu dấu ; ở cuối câu lệnh${xem().dong !== truoc.dong ? '' : `, trước ${ten(xem())}`}.`, truoc.dong);
    if (c === '}') loi('Thiếu dấu } để đóng khối lệnh. Hãy đếm lại số dấu { và }.', truoc.dong);
    loi(`Cần dấu ${c}${vi && ` ${vi}`}, nhưng gặp ${ten(xem())}.`, truoc.dong);
  };
  const tenMoi = (viec: string) => { const t = xem(); if (t.loai !== 'ten' || KHOA.has(t.chu)) loi(`Cần ${viec}, nhưng gặp ${ten(t)}.`); i++; return t.chu; };

  /** Có phải đang đứng ở đầu một kiểu dữ liệu không */
  const laKieu = (n = 0): boolean => {
    const t = xem(n); if (t.loai !== 'ten') return false;
    if (BO_QUA.has(t.chu)) return true;
    if (['unsigned', 'signed', 'int', 'long', 'short', 'char', 'struct'].includes(t.chu) || Object.hasOwn(TEN_KIEU, t.chu) || ct.cauTruc.has(t.chu)) return true;
    return (Object.hasOwn(LOP, t.chu) || Object.hasOwn(KHONG_CO, t.chu)) && (xem(n + 1).loai === 'ten' || la('::', n + 1) || la('*', n + 1));
  };
  function docKieu(): { kieu: Kieu; tinh: boolean; hang: boolean } {
    let tinh = false, hang = false; const boQua = () => { while (BO_QUA.has(xem().chu) && xem().loai === 'ten') { if (la('static')) tinh = true; if (la('const') || la('constexpr')) hang = true; i++; } };
    boQua();
    const t = xem(); let kieu: Kieu | null = null;
    an('struct');
    if (['unsigned', 'signed', 'int', 'long', 'short', 'char'].includes(xem().chu)) {
      const co: string[] = []; while (['unsigned', 'signed', 'int', 'long', 'short', 'char', 'const'].includes(xem().chu)) co.push(tu[i++].chu);
      if (la('double')) { i++; kieu = DOUBLE; }
      else {
        const u = co.includes('unsigned'), dai = co.filter((x) => x === 'long').length;
        kieu = co.includes('char') ? so(u ? 'u8' : co.includes('signed') ? 'i8' : 'char') : dai > 1 ? so('i64') : dai ? so(u ? 'u32' : 'i32') : co.includes('short') ? so(u ? 'u16' : 'i16') : u ? UINT : INT;
      }
    } else if (Object.hasOwn(TEN_KIEU, xem().chu)) kieu = TEN_KIEU[tu[i++].chu];
    else if (ct.cauTruc.has(xem().chu)) kieu = { k: 'cau-truc', ten: tu[i++].chu };
    else if (Object.hasOwn(LOP, xem().chu)) { const c = tu[i++].chu; if (!thuVien.has(LOP[c]) && !thuVien.has(CUNG_LOP[c])) loi(`Muốn dùng ${c} thì phải có dòng #include <${(esp && CUNG_LOP[c]) || LOP[c]}> ở đầu chương trình.`, t.dong); kieu = { k: 'lop', ten: c }; }
    else if (Object.hasOwn(KHONG_CO, xem().chu)) loi(`M-Lab chưa mô phỏng được ${KHONG_CO[xem().chu]}.`);
    else loi(`Không hiểu kiểu dữ liệu ${ten(xem())}.`);
    boQua();
    return { kieu: kieu!, tinh, hang };
  }
  function sauKieu(kieu: Kieu): { kieu: Kieu; thamChieu: boolean } {
    let thamChieu = false;
    if (la('*')) { i++; if (kieu.k !== 'char') loi('M-Lab chưa hỗ trợ con trỏ (dấu * sau kiểu dữ liệu), trừ const char*. Hãy dùng biến thường, mảng hoặc tham số có dấu &.'); kieu = { k: 'cstr' }; while (BO_QUA.has(xem().chu)) i++; if (la('*')) loi('M-Lab chưa hỗ trợ con trỏ của con trỏ.'); }
    if (an('&')) thamChieu = true;
    return { kieu, thamChieu };
  }
  function docBien(goc: Kieu, thamSo = false): BienKhai {
    const { kieu, thamChieu } = sauKieu(goc), dong = xem().dong;
    if (thamSo && !(xem().loai === 'ten')) return { ten: '', kieu, mang: [], thamChieu, dong };
    const b: BienKhai = { ten: tenMoi('tên biến'), kieu, mang: [], thamChieu, dong };
    while (an('[')) { b.mang.push(la(']') ? null : bieu()); can(']', 'sau kích thước mảng'); }
    while (BO_QUA.has(xem().chu)) i++;
    if (an('=')) b.dau = la('{') ? danhSach() : gan();
    else if (!thamSo && la('{')) b.dau = danhSach();
    else if (!thamSo && an('(')) b.dungTao = thamSoGoi();
    return b;
  }
  const danhSach = (): Bieu => { const dong = xem().dong; can('{'); const ds: Bieu[] = []; while (!la('}')) { ds.push(la('{') ? danhSach() : gan()); if (!an(',')) break; } can('}'); return { t: 'ds', ds, dong }; };
  const thamSoGoi = () => { const ts: Bieu[] = []; if (!la(')')) do ts.push(gan()); while (an(',')); can(')', 'để đóng ngoặc'); return ts; };

  // ---- Biểu thức ----
  const bieu = (): Bieu => gan();
  function gan(): Bieu {
    const a = ba(), t = xem();
    if (t.loai === 'dau' && /^(=|[-+*/%&|^]=|<<=|>>=)$/.test(t.chu)) { i++; return { t: 'gan', p: t.chu.slice(0, -1), a, b: gan(), dong: t.dong }; }
    return a;
  }
  function ba(): Bieu { const a = hai(0), d = xem().dong; if (!an('?')) return a; const b = gan(); can(':', 'trong biểu thức ? :'); return { t: 'ba', a, b, c: gan(), dong: d }; }
  function hai(m: number): Bieu {
    if (m >= UU_TIEN.length) return mot();
    let a = hai(m + 1);
    while (xem().loai === 'dau' && UU_TIEN[m].includes(xem().chu)) { const t = tu[i++]; a = { t: 'hai', p: t.chu, a, b: hai(m + 1), dong: t.dong }; }
    return a;
  }
  function mot(): Bieu {
    const t = xem();
    if (t.loai === 'dau') {
      if (t.chu === '++' || t.chu === '--') { i++; return { t: 'tang', p: t.chu, truoc: true, a: mot(), dong: t.dong }; }
      if ('-+!~'.includes(t.chu) && t.chu.length === 1) { i++; return { t: 'mot', p: t.chu, a: mot(), dong: t.dong }; }
      if (t.chu === '&' || t.chu === '*') loi(`M-Lab chưa hỗ trợ con trỏ (dấu ${t.chu} đứng trước tên biến).`);
      if (t.chu === '(' && laKieu(1)) { i++; const { kieu } = sauKieu(docKieu().kieu); can(')', 'sau kiểu dữ liệu'); return { t: 'ep', kieu, a: [mot()], dong: t.dong }; }
    }
    if (la('sizeof')) { i++; can('('); const r: Bieu = laKieu() ? { t: 'co', kieu: sauKieu(docKieu().kieu).kieu, dong: t.dong } : { t: 'co', a: bieu(), dong: t.dong }; can(')'); return r; }
    return sau();
  }
  function sau(): Bieu {
    let a = goc();
    for (;;) {
      const t = xem();
      if (an('(')) a = { t: 'goi', ham: a, ts: thamSoGoi(), dong: t.dong };
      else if (an('[')) { a = { t: 'chi-so', a, i: bieu(), dong: t.dong }; can(']', 'sau số thứ tự trong mảng'); }
      else if (an('.')) a = { t: 'thuoc', a, ten: tenMoi('tên sau dấu chấm'), dong: t.dong };
      else if (la('++') || la('--')) { i++; a = { t: 'tang', p: t.chu as '++', truoc: false, a, dong: t.dong }; }
      else if (la('->')) loi('M-Lab chưa hỗ trợ con trỏ (dấu ->).');
      else return a;
    }
  }
  function goc(): Bieu {
    const t = xem(), dong = t.dong;
    if (t.loai === 'so') {
      i++; if (t.thuc) return { t: 'so', so: t.so!, kieu: t.duoi === 'f' ? so('f32') : DOUBLE, dong };
      const u = t.duoi!.includes('u'), l = t.duoi!.includes('l'), v = t.so!;
      const kieu = !u && !l && v <= (esp ? 2147483647 : 32767) ? INT : u && !l && v <= 65535 ? UINT : u || v > 2147483647 ? (v > 4294967295 ? so('i64') : so('u32')) : so('i32');
      return { t: 'so', so: v, kieu, dong };
    }
    if (t.loai === 'chu') { i++; return { t: 'chu', chu: t.chu, dong }; }
    if (t.loai === 'ky-tu') { i++; return { t: 'so', so: t.chu.charCodeAt(0) & 255, kieu: so('char'), dong }; }
    if (an('(')) { const a = bieu(); can(')', 'để đóng ngoặc'); return a; }
    if (la('[')) { // hàm viết tại chỗ: [](){ ... }
      i++; an('&') || an('='); can(']'); const ts = an('(') ? docThamSo() : []; return { t: 'ham-tai-cho', ts, than: khoi(), dong };
    }
    if (t.loai === 'ten') {
      if (t.chu === 'true' || t.chu === 'false') { i++; return { t: 'so', so: Number(t.chu === 'true'), kieu: so('bool'), dong }; }
      if ((laKieu() || Object.hasOwn(LOP, t.chu)) && !BO_QUA.has(t.chu)) { const { kieu } = docKieu(); if (!an('(')) loi(`Kiểu dữ liệu “${t.chu}” đặt sai chỗ.`, dong); return { t: 'ep', kieu, a: thamSoGoi(), dong }; }
      if (KHOA.has(t.chu)) loi(`Từ “${t.chu}” đặt sai chỗ. Có thể câu lệnh phía trước bị thiếu dấu ; hoặc dấu ngoặc.`);
      i++; if (la('::')) loi('M-Lab chưa hiểu dấu ::.'); return { t: 'ten', ten: t.chu, dong };
    }
    return loi(t.loai === 'het' ? 'Chương trình kết thúc giữa chừng.' : `Gặp ${ten(t)} không đúng chỗ. Kiểm tra dấu ngoặc và dấu ; ở gần đó.`);
  }

  // ---- Câu lệnh ----
  function docThamSo(): BienKhai[] { const ts: BienKhai[] = []; if (an(')')) return ts; if (la('void') && la(')', 1)) { i += 2; return ts; } do { if (!laKieu()) loi(`Tham số của hàm phải có kiểu dữ liệu, ví dụ int ${xem().chu}.`); ts.push(docBien(docKieu().kieu, true)); } while (an(',')); can(')', 'sau danh sách tham số'); return ts; }
  function khoi(): Lenh[] { can('{'); const ds: Lenh[] = []; while (!la('}')) { if (xem().loai === 'het') can('}'); ds.push(lenh()); } i++; return ds; }
  function khai(): Lenh { const dong = xem().dong, { kieu, tinh, hang } = docKieu(), ds: BienKhai[] = []; do ds.push(docBien(kieu)); while (an(',')); return { t: 'khai', ds, tinh, hang, dong }; }
  function lenh(): Lenh {
    const t = xem(), dong = t.dong;
    if (la('{')) return { t: 'khoi', ds: khoi(), dong };
    if (an(';')) return { t: 'rong', dong };
    if (an('if')) { can('(', 'sau if'); const a = bieu(); can(')', 'sau điều kiện'); const b = lenh(); return { t: 'neu', a, b, c: an('else') ? lenh() : undefined, dong }; }
    if (la('else')) loi('else không có if đi trước. Kiểm tra dấu ; hoặc dấu } thừa phía trên.');
    if (an('while')) { can('(', 'sau while'); const a = bieu(); can(')', 'sau điều kiện'); return { t: 'khi', a, b: lenh(), dong }; }
    if (an('do')) { const b = lenh(); if (!an('while')) loi('Sau khối do { } phải có while.'); can('('); const a = bieu(); can(')'); can(';'); return { t: 'lam-khi', a, b, dong }; }
    if (an('for')) {
      can('(', 'sau for');
      if (laKieu()) { const luu = i, { kieu } = docKieu(), k = sauKieu(kieu); if (xem().loai === 'ten' && la(':', 1)) { const bien: BienKhai = { ten: tenMoi('tên biến'), kieu: k.kieu, mang: [], thamChieu: false, dong }; i++; const a = bieu(); can(')'); return { t: 'for-trong', bien, a, b: lenh(), dong }; } i = luu; }
      const phay = (): Bieu => { let a = bieu(); while (la(',')) { const d = tu[i++].dong; a = { t: 'hai', p: ',', a, b: bieu(), dong: d }; } return a; };
      const dau: Lenh | undefined = la(';') ? undefined : laKieu() ? khai() : { t: 'bieu', a: phay(), dong }; can(';'); const a = la(';') ? undefined : bieu(); can(';'); const s = la(')') ? undefined : phay(); can(')', 'sau for');
      return { t: 'for', dau, a, sau: s, b: lenh(), dong };
    }
    if (an('return')) { const a = la(';') ? undefined : bieu(); can(';'); return { t: 'tra', a, dong }; }
    if (an('break')) { can(';'); return { t: 'thoat', dong }; }
    if (an('continue')) { can(';'); return { t: 'tiep', dong }; }
    if (an('switch')) {
      can('('); const a = bieu(); can(')'); can('{'); const ds: ({ a?: Bieu; dong: number } | Lenh)[] = [];
      while (!la('}')) { const d = xem().dong; if (an('case')) { const x = ba(); can(':', 'sau case'); ds.push({ a: x, dong: d }); } else if (an('default')) { can(':', 'sau default'); ds.push({ dong: d }); } else { if (xem().loai === 'het') can('}'); if (!ds.length) loi('Trong switch, câu lệnh phải nằm sau case hoặc default.'); ds.push(lenh()); } }
      i++; return { t: 'chon', a, ds, dong };
    }
    if (la('goto')) loi('M-Lab chưa hỗ trợ goto.');
    if (la('case') || la('default')) loi(`${t.chu} chỉ dùng được trong switch.`);
    if (la('void') && xem(1).loai === 'ten' && la('(', 2)) loi(`Hàm ${xem(1).chu}() đang nằm bên trong một hàm khác. Hàm phía trên bị thiếu dấu } để đóng lại.`);
    if (laKieu() && !(la('(', 1) && xem().chu !== 'unsigned')) { const k = khai(); can(';'); return k; }
    if (t.loai === 'ten' && xem(1).loai === 'ten' && !KHOA.has(t.chu)) loi(`Không hiểu “${t.chu} ${xem(1).chu}”. “${t.chu}” không phải là kiểu dữ liệu, hoặc thiếu dấu ; hay dấu ngoặc.`);
    const a = bieu(); can(';'); return { t: 'bieu', a, dong };
  }

  while (xem().loai !== 'het') {
    const dong = xem().dong;
    if (an(';')) continue;
    if (la('struct') && la('{', 2)) {
      i++; const t = tenMoi('tên struct'), c: CauTruc = { ten: t, o: [] }; can('{'); ct.cauTruc.set(t, c);
      while (!la('}')) { if (xem().loai === 'het') can('}'); if (!laKieu()) loi('Trong struct chỉ được khai báo biến.'); const k = khai() as Extract<Lenh, { t: 'khai' }>; if (la('(') || la('{')) loi('M-Lab chưa hỗ trợ hàm nằm trong struct.'); can(';'); c.o.push(...k.ds); }
      i++; can(';'); continue;
    }
    if (an('enum')) {
      an('class') && loi('M-Lab chưa hỗ trợ enum class. Hãy dùng enum thường.'); const t = xem().loai === 'ten' ? tu[i++].chu : ''; can('{'); let truoc: Bieu | number = -1, cong = 0;
      while (!la('}')) { const n = tenMoi('tên trong enum'); if (an('=')) { truoc = ba(); cong = 0; } else if (typeof truoc === 'number') truoc++; else cong++; ct.hang.set(n, typeof truoc === 'number' ? truoc : cong ? { t: 'hai', p: '+', a: truoc, b: { t: 'so', so: cong, kieu: INT, dong }, dong } : truoc); if (!an(',')) break; }
      can('}'); can(';'); if (t) TEN_KIEU[t] = INT; continue;
    }
    if (an('typedef')) { const { kieu } = docKieu(); TEN_KIEU[tenMoi('tên kiểu mới')] = sauKieu(kieu).kieu; can(';'); continue; }
    if (la('class')) loi('M-Lab chưa hỗ trợ tự viết class.');
    if (la('template') || la('using') || la('namespace')) loi(`M-Lab chưa hỗ trợ ${xem().chu}.`);
    if (la('}')) loi('Thừa một dấu }.');
    if (!laKieu()) loi(xem().loai === 'ten' && (la('(', 1) || la('.', 1) || la('=', 1)) ? `Câu lệnh “${xem().chu}…” đang nằm ngoài mọi hàm. Hãy đặt nó vào trong setup() hoặc loop(), và kiểm tra có dấu } thừa phía trên không.` : `Không hiểu ${ten(xem())} ở đây.`);
    const { kieu, hang } = docKieu(), k = sauKieu(kieu);
    if (xem().loai === 'ten' && la('(', 1) && kieu.k !== 'lop' && (la(')', 2) || laKieu(2))) {
      const t = tenMoi('tên hàm'); i++; const ts = docThamSo();
      if (an(';')) { ct.ham.push({ ten: t, tra: k.kieu, ts, than: null, dong }); continue; }
      if (!la('{')) loi(`Sau ${t}(...) cần dấu { để bắt đầu nội dung hàm.`, dong);
      ct.ham.push({ ten: t, tra: k.kieu, ts, than: khoi(), dong }); continue;
    }
    if (k.kieu !== kieu || k.thamChieu) i -= 1;
    const ds: BienKhai[] = []; do ds.push(docBien(kieu)); while (an(',')); can(';'); ct.toanCuc.push({ t: 'khai', ds, hang, dong });
  }
  // Giá trị mặc định của tham số có thể nằm ở dòng khai báo trước
  for (const h of ct.ham) if (h.than) { const k = ct.ham.find((x) => !x.than && x.ten === h.ten && x.ts.length === h.ts.length); k?.ts.forEach((t, j) => { h.ts[j].dau ??= t.dau; }); }
  return ct;
}
