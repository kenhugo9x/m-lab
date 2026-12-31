import { CACH, CHUA_CO, HAM, TAO, hangSo } from './thu-vien';
import type { Bieu, BienKhai, ChuongTrinhCpp, Ham, Kieu, Lenh } from './phan-tich';
import { laChu, laSo, tenKieu } from './gia-tri';
import { LoiMa } from './tach-tu';

export interface Loi { dong: number; chu: string }
interface Ten { kieu: Kieu | null; hang: boolean; doi: boolean }

const cach = (a: string, b: string) => {
  let d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const m = [i]; for (let j = 1; j <= b.length; j++) m[j] = Math.min(d[j] + 1, m[j - 1] + 1, d[j - 1] + +(a[i - 1] !== b[j - 1])); d = m; }
  return d[b.length];
};
const ganGiong = (t: string, ds: Iterable<string>) => { let tot = '', it = Math.max(2, Math.ceil(t.length / 4)) + 1; for (const x of ds) { const c = x.toLowerCase() === t.toLowerCase() ? 0 : cach(t, x); if (c < it && c < t.length / 2) { it = c; tot = x; } } return tot && ` Có phải bạn muốn viết “${tot}”?`; };
export const kieuDu = (b: BienKhai): Kieu => b.mang.reduceRight<Kieu>((con, n) => ({ k: 'mang', con, n: n?.t === 'so' ? n.so : null }), b.kieu);

/** Soát chương trình trước khi chạy: tên chưa khai báo, gọi hàm sai, thiếu setup() hoặc loop()... */
export function kiem(ct: ChuongTrinhCpp, bo: string): { loi: Loi[]; nhac: Loi[] } {
  const loi: Loi[] = [], nhac: Loi[] = [], hang = hangSo(bo, ct.thuVien);
  const goc = new Map<string, Ten>();
  for (const [t, x] of Object.entries(hang)) goc.set(t, { kieu: x.k, hang: true, doi: false });
  for (const t of ct.hang.keys()) goc.set(t, { kieu: null, hang: true, doi: false });
  const nha = new Map<string, Ham[]>();
  let tam: Map<string, Ten>[] = [goc], vong = 0, chon = 0, tra: Kieu | null = null;
  const chanRa = new Set<string>(), chanGhi = new Map<string, number>(); let coBegin = false, dungSerial = 0, moLcd = false, coTone = false, pwm311 = 0, dungLcd = 0, chanLa = false;
  const bao = (dong: number, chu: string): never => { throw new LoiMa(dong, chu); };
  const thu = (f: () => void) => { try { f(); } catch (e) { if (!(e instanceof LoiMa)) throw e; if (loi.length < 10 && !loi.some((x) => x.dong === e.dong && x.chu === e.message)) loi.push({ dong: e.dong, chu: e.message }); } };
  const tim = (t: string) => { for (let i = tam.length - 1; i >= 0; i--) { const x = tam[i].get(t); if (x) return x; } };
  const tenChan = (b?: Bieu) => (b?.t === 'ten' && goc.has(b.ten) ? b.ten : b?.t === 'so' ? String(b.so) : '');
  const soTs = (ten: string, n: [number, number], co: number, mau: string, dong: number) => { if (co < n[0] || co > n[1]) bao(dong, `${ten} cần ${n[0] === n[1] ? n[0] : n[1] > 50 ? `ít nhất ${n[0]}` : `${n[0]} đến ${n[1]}`} giá trị trong ngoặc, bạn đang đưa ${co}. Cách viết: ${mau}`); };

  function khaiBao(b: BienKhai, dongHang: boolean, thamSo = false) {
    const day = tam[tam.length - 1];
    b.mang.forEach((n) => n && bieu(n));
    if (b.kieu.k === 'void') bao(b.dong, `Biến “${b.ten}” không thể có kiểu void.`);
    if (b.kieu.k === 'auto' && !b.dau) bao(b.dong, `Biến auto “${b.ten}” phải có giá trị ban đầu.`);
    let kieu: Kieu | null = kieuDu(b);
    if (b.kieu.k === 'lop' && !thamSo) { const t = TAO[b.kieu.ten]; if (t) soTs(b.kieu.ten, t.n, b.dungTao?.length ?? 0, t.mau, b.dong); }
    b.dungTao?.forEach(bieu);
    if (b.dau) { const k = b.dau.t === 'ds' ? null : bieu(b.dau); if (b.dau.t === 'ds') duyetDs(b.dau); if (b.kieu.k === 'auto') kieu = k; else if (k) hop(b.kieu, k, b.dong, b.mang.length > 0); }
    else if (dongHang && !thamSo && b.kieu.k !== 'lop' && !b.dungTao) bao(b.dong, `Hằng “${b.ten}” phải có giá trị ngay khi khai báo.`);
    if (!thamSo && !b.dau && b.mang.includes(null)) bao(b.dong, `Mảng “${b.ten}” phải có kích thước, ví dụ ${b.ten}[10].`);
    if (day.has(b.ten) && !(tam.length === 1 && Object.hasOwn(hang, b.ten))) bao(b.dong, `Tên “${b.ten}” đã được khai báo rồi. Mỗi tên chỉ khai báo một lần.`);
    if (tam.length === 1 && nha.has(b.ten)) bao(b.dong, `“${b.ten}” vừa là tên hàm vừa là tên biến. Hãy đổi một trong hai.`);
    if (b.ten) day.set(b.ten, { kieu, hang: dongHang, doi: false });
  }
  const duyetDs = (d: Bieu) => { if (d.t === 'ds') d.ds.forEach((x) => (x.t === 'ds' ? duyetDs(x) : bieu(x))); };
  function hop(k: Kieu, x: Kieu, dong: number, mang = false) {
    if (mang) return;
    if (k.k === 'String' && laSo(x)) bao(dong, 'Muốn đổi số thành String thì viết String(…) bao quanh số đó.');
    if (laSo(k) && laChu(x)) bao(dong, `Không gán được chuỗi chữ cho kiểu số ${tenKieu(k)}. ${x.k === 'String' ? 'Hãy thêm .toInt() hoặc .toFloat().' : 'Hãy dùng kiểu String hoặc const char*.'}`);
    if (k.k === 'cstr' && x.k === 'String') bao(dong, 'Ở đây cần const char*. Hãy thêm .c_str() vào sau chuỗi String.');
    if (x.k === 'void') bao(dong, 'Hàm này không trả về giá trị (void) nên không dùng được ở đây.');
  }
  const sua = (b: Bieu) => {
    if (b.t === 'ten') { const x = tim(b.ten); if (x?.hang) bao(b.dong, `“${b.ten}” là hằng số nên không đổi giá trị được.`); if (x) x.doi = true; }
    else if (b.t === 'chi-so' || b.t === 'thuoc') { let a: Bieu = b; while (a.t === 'chi-so' || a.t === 'thuoc') a = a.a; if (a.t === 'ten' && tim(a.ten)?.hang) bao(b.dong, `“${a.ten}” là hằng số nên không đổi giá trị được.`); }
    else if (!(b.t === 'tang' && b.truoc) && b.t !== 'gan') bao(b.dong, 'Vế trái dấu = phải là tên biến. Nếu muốn so sánh, hãy dùng hai dấu ==.');
  };

  function bieu(b: Bieu): Kieu | null {
    switch (b.t) {
      case 'so': return b.kieu; case 'chu': return { k: 'cstr' };
      case 'ten': {
        const x = tim(b.ten); if (x) return x.kieu;
        if (nha.has(b.ten)) return { k: 'ham' };
        if (HAM[b.ten]) bao(b.dong, `“${b.ten}” là một hàm, phải có dấu ngoặc: ${HAM[b.ten].mau}.`);
        if (b.ten === 'Wire') bao(b.dong, 'Muốn dùng Wire thì phải có dòng #include <Wire.h> ở đầu chương trình.');
        if (/^(WiFi|WL_|HTTP_|WIFI_)/.test(b.ten)) { const t = b.ten.startsWith('HTTP_') ? 'WebServer.h' : 'WiFi.h'; bao(b.dong, bo === 'esp32' ? `Muốn dùng ${b.ten} thì phải có dòng #include <${t}> ở đầu chương trình.` : 'Arduino Uno không có WiFi. Hãy dùng ESP32.'); }
        if (CHUA_CO[b.ten]) bao(b.dong, `M-Lab chưa mô phỏng ${CHUA_CO[b.ten]}.`);
        if (/^NOTE_/.test(b.ten)) bao(b.dong, `Muốn dùng tên nốt ${b.ten} thì phải có dòng #include "pitches.h" ở đầu chương trình.`);
        const d = /^D(\d+)$/.exec(b.ten); if (d) bao(b.dong, `Mã C++ gọi chân bằng số. Hãy viết ${d[1]} thay cho ${b.ten}.`);
        bao(b.dong, `Chưa khai báo “${b.ten}”.${ganGiong(b.ten, [...tam.flatMap((m) => [...m.keys()]), ...nha.keys()])}`); return null;
      }
      case 'hai': {
        const x = bieu(b.a), y = bieu(b.b); if (b.p === ',') return y;
        if (x?.k === 'void' || y?.k === 'void') bao(b.dong, 'Hàm void không trả về giá trị nên không dùng trong phép tính được.');
        if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(b.p)) return { k: 'bool' };
        if (x?.k === 'String' || y?.k === 'String') return { k: 'String' };
        if (b.p === '+' && x && y && laChu(x) && !laSo(y)) bao(b.dong, 'Không cộng thẳng hai chuỗi chữ được. Hãy viết String("…") + … cho phần đầu tiên.');
        if (b.p === '+' && x && y && (laChu(x) || laChu(y))) bao(b.dong, 'Không cộng chuỗi chữ với số được. Hãy viết String("…") + … cho phần đầu tiên.');
        return x && y && laSo(x) && laSo(y) ? (x.k === 'f64' || y.k === 'f64' ? { k: 'f64' } : x.k === 'f32' || y.k === 'f32' ? { k: 'f32' } : { k: 'i32' }) : null;
      }
      case 'gan': { const x = bieu(b.a), y = b.b.t === 'ds' ? null : bieu(b.b); sua(b.a); if (x?.k === 'mang') bao(b.dong, x.con.k === 'char' ? 'Không gán chuỗi cho mảng char bằng dấu = được. Hãy dùng strcpy(…).' : 'Không gán cả mảng bằng dấu = được. Hãy gán từng phần tử.'); if (x && y && (!b.p || y.k === 'void')) hop(x, y, b.dong); return x; }
      case 'mot': { const x = bieu(b.a); return b.p === '!' ? { k: 'bool' } : x; }
      case 'tang': { const x = bieu(b.a); sua(b.a); return x; }
      case 'ba': { bieu(b.a); const x = bieu(b.b), y = bieu(b.c); return x?.k === 'String' ? x : y ?? x; }
      case 'chi-so': { const x = bieu(b.a); bieu(b.i); if (x && !laChu(x) && x.k !== 'mang') bao(b.dong, `Không dùng [ ] với ${tenKieu(x)} được, vì đây không phải mảng.`); return x?.k === 'mang' ? x.con : x && laChu(x) ? { k: 'char' } : null; }
      case 'thuoc': {
        const x = bieu(b.a); if (!x) return null;
        if (x.k === 'cau-truc') { const f = ct.cauTruc.get(x.ten)!.o.find((v) => v.ten === b.ten); return f ? kieuDu(f) : bao(b.dong, `struct ${x.ten} không có phần tử “${b.ten}”.`); }
        return bao(b.dong, `Sau dấu chấm phải là lệnh có dấu ngoặc, ví dụ .${b.ten}(…).`);
      }
      case 'ep': { b.a.forEach(bieu); return b.kieu; }
      case 'co': if (b.a) bieu(b.a); return { k: 'i32' };
      case 'ds': return bao(b.dong, 'Danh sách { } chỉ dùng được khi khai báo mảng hoặc struct.');
      case 'ham-tai-cho': { than(b.ts, b.than, { k: 'void' }, true); return { k: 'ham' }; }
      case 'goi': {
        const ks = b.ts.map((x) => bieu(x)), h = b.ham;
        if (h.t === 'thuoc') {
          const x = bieu(h.a); if (!x) return null;
          if (x.k === 'cau-truc') return bao(b.dong, `struct ${x.ten} không có lệnh “${h.ten}”.`);
          const lop = x.k === 'lop' ? x.ten : x.k === 'String' ? 'String' : ''; const bang = CACH[lop];
          if (!bang) return bao(b.dong, `${tenKieu(x)} không có lệnh .${h.ten}().`);
          const m = Object.hasOwn(bang, h.ten) ? bang[h.ten] : null;
          if (!m || (m.bo && m.bo !== bo)) return bao(b.dong, m ? `${lop}.${h.ten}() chỉ có trên ESP32, không có trên Arduino Uno.` : `M-Lab chưa có lệnh ${lop === 'String' ? 'String' : lop}.${h.ten}().${ganGiong(h.ten, Object.keys(bang))}`);
          soTs(`.${h.ten}()`, m.n, b.ts.length, `${h.a.t === 'ten' ? h.a.ten : lop}.${m.mau}`, b.dong);
          if (m.sua) sua(h.a);
          if (lop === 'Serial') { if (h.ten === 'begin') coBegin = true; else dungSerial ||= b.dong; }
          if (lop === 'LiquidCrystal_I2C') { if (/^(init|begin)$/.test(h.ten)) moLcd = true; else dungLcd ||= b.dong; if (h.ten === 'println') nhac.push({ dong: b.dong, chu: 'LCD không hiểu lệnh xuống dòng của println, nên sẽ hiện thêm ký tự lạ. Hãy dùng setCursor(0, 1) để sang dòng dưới, rồi print.' }); }
          return lop === 'String' && ['substring'].includes(h.ten) || h.ten.startsWith('readString') ? { k: 'String' } : h.ten === 'c_str' ? { k: 'cstr' } : null;
        }
        if (h.t !== 'ten') { bieu(h); return null; }
        const ds = nha.get(h.ten);
        if (ds) {
          const f = ds.find((x) => b.ts.length <= x.ts.length && b.ts.length >= x.ts.filter((t) => !t.dau).length);
          if (!f) return bao(b.dong, `Hàm ${h.ten}() cần ${ds[0].ts.length} giá trị trong ngoặc, bạn đang đưa ${b.ts.length}.`);
          if (!ds.some((x) => x.than)) bao(b.dong, `Hàm ${h.ten}() mới chỉ khai báo, chưa viết nội dung.`);
          f.ts.forEach((t, i) => { if (ks[i]) hop(t.kieu, ks[i]!, b.dong, t.mang.length > 0); if (t.thamChieu && b.ts[i] && !t.kieu.k.startsWith('cau') && b.ts[i].t === 'ten') { /* biến được sửa bên trong hàm */ const x = tim((b.ts[i] as { ten: string }).ten); if (x) x.doi = true; } });
          return f.tra;
        }
        const cu = tim(h.ten); if (cu?.kieu?.k === 'ham' || (cu && !cu.kieu)) return null;
        if (cu) return bao(b.dong, `“${h.ten}” là biến, không phải hàm, nên không có dấu ngoặc ( ) phía sau.`);
        const f = Object.hasOwn(HAM, h.ten) ? HAM[h.ten] : null;
        if (f && (!f.bo || f.bo === bo)) {
          soTs(`${h.ten}()`, f.n, b.ts.length, f.mau, b.dong);
          const c = tenChan(b.ts[0]);
          if (h.ten === 'pinMode' || h.ten === 'ledcAttach') { if (c) chanRa.add(c); else chanLa = true; } else if (h.ten === 'digitalWrite') { if (c && !chanGhi.has(c)) chanGhi.set(c, b.dong); }
          const ng = h.ten === 'attachInterrupt' && b.ts[1].t === 'ten' ? nha.get(b.ts[1].ten)?.find((x) => x.than) : null;
          if (h.ten === 'attachInterrupt' && !ng) return bao(b.dong, 'Giá trị thứ hai của attachInterrupt phải là tên một hàm bạn đã viết, không có dấu ngoặc ( ).');
          if (ng && (ng.ts.length || ng.tra.k !== 'void')) return bao(b.dong, `Hàm ngắt phải viết là void ${ng.ten}(), không nhận giá trị trong ngoặc.`);
          if (ng && JSON.stringify(ng.than).includes('"ten":"Serial"')) nhac.push({ dong: ng.dong, chu: `Hàm ngắt ${ng.ten}() đang dùng Serial. Trên bo thật dễ bị treo. Nên chỉ đổi một biến ở đây, rồi in ra trong loop().` });
          if (h.ten === 'tone') coTone = true; else if (h.ten === 'analogWrite' && (c === '3' || c === '11')) pwm311 ||= b.dong;
          if (h.ten.startsWith('bit') && h.ten.length > 3 && h.ten !== 'bitRead') sua(b.ts[0]);
          return ['F'].includes(h.ten) ? { k: 'cstr' } : ['pinMode', 'digitalWrite', 'analogWrite', 'tone', 'noTone', 'attachInterrupt', 'detachInterrupt', 'noInterrupts', 'interrupts', 'delay', 'delayMicroseconds', 'randomSeed', 'yield'].includes(h.ten) ? { k: 'void' } : ['sqrt', 'pow', 'sin', 'cos'].includes(h.ten) ? { k: bo === 'esp32' ? 'f64' : 'f32' } : null;
        }
        if (Object.hasOwn(CHUA_CO, h.ten)) return bao(b.dong, `M-Lab chưa mô phỏng ${CHUA_CO[h.ten]}.`);
        return bao(b.dong, f ? `Hàm ${h.ten}() chỉ có trên ESP32, không có trên Arduino Uno.` : `Không có hàm nào tên “${h.ten}”.${ganGiong(h.ten, [...nha.keys(), ...Object.keys(HAM)])}`);
      }
    }
  }
  const dieuKien = (b: Bieu) => { bieu(b); if (b.t === 'gan' && !b.p) nhac.push({ dong: b.dong, chu: 'Trong điều kiện đang dùng một dấu = (gán giá trị). Muốn so sánh thì dùng hai dấu ==.' }); };
  const trongPham = (f: () => void) => { tam.push(new Map()); f(); tam.pop(); };
  const lap = (b: Lenh) => { vong++; lenh(b); vong--; };
  function lenh(l: Lenh) {
    switch (l.t) {
      case 'khai': l.ds.forEach((b) => thu(() => khaiBao(b, !!l.hang && b.kieu.k !== 'cstr'))); break;
      case 'bieu': thu(() => { bieu(l.a); if (l.a.t === 'hai' && l.a.p === '==') nhac.push({ dong: l.dong, chu: 'Dòng này chỉ so sánh (==) rồi bỏ kết quả. Muốn gán giá trị thì dùng một dấu =.' }); if (l.a.t === 'ten') nhac.push({ dong: l.dong, chu: `Dòng này chỉ ghi tên “${l.a.ten}” nên không làm gì cả.` }); }); break;
      case 'neu': thu(() => dieuKien(l.a)); if (l.b.t === 'rong') nhac.push({ dong: l.dong, chu: 'Có dấu ; ngay sau if (…) nên phần bên dưới luôn chạy. Hãy bỏ dấu ; đó.' }); lenh(l.b); if (l.c) lenh(l.c); break;
      case 'khi': thu(() => dieuKien(l.a)); lap(l.b); break;
      case 'lam-khi': lap(l.b); thu(() => dieuKien(l.a)); break;
      case 'for': trongPham(() => { if (l.dau) lenh(l.dau); thu(() => { if (l.a) dieuKien(l.a); if (l.sau) bieu(l.sau); }); if (l.b.t === 'rong') nhac.push({ dong: l.dong, chu: 'Có dấu ; ngay sau for (…) nên vòng lặp không làm gì. Hãy bỏ dấu ; đó.' }); lap(l.b); }); break;
      case 'for-trong': trongPham(() => { thu(() => { const k = bieu(l.a); if (k && k.k !== 'mang') bao(l.dong, 'for (… : …) chỉ dùng được với mảng.'); tam[tam.length - 1].set(l.bien.ten, { kieu: l.bien.kieu.k === 'auto' && k?.k === 'mang' ? k.con : l.bien.kieu, hang: false, doi: false }); }); lap(l.b); }); break;
      case 'khoi': trongPham(() => l.ds.forEach(lenh)); break;
      case 'tra': thu(() => { const k = l.a ? bieu(l.a) : null; if (l.a && tra?.k === 'void') bao(l.dong, 'Hàm void không trả về giá trị. Chỉ viết return;'); if (!l.a && tra && tra.k !== 'void') bao(l.dong, `Hàm này phải trả về một giá trị kiểu ${tenKieu(tra)}.`); if (k && tra) hop(tra, k, l.dong); }); break;
      case 'thoat': if (!vong && !chon) thu(() => bao(l.dong, 'break chỉ dùng được trong vòng lặp hoặc switch.')); break;
      case 'tiep': if (!vong) thu(() => bao(l.dong, 'continue chỉ dùng được trong vòng lặp.')); break;
      case 'chon': thu(() => { bieu(l.a); }); chon++; trongPham(() => l.ds.forEach((x) => { if ('t' in x) lenh(x); else if (x.a) thu(() => { bieu(x.a!); }); })); chon--; break;
    }
  }
  function than(ts: BienKhai[], ds: Lenh[], kieu: Kieu, trong = false) {
    const cu = { tam, vong, chon, tra };
    tam = [...(trong ? tam : [goc]), new Map()]; vong = 0; chon = 0; tra = kieu;
    ts.forEach((t) => thu(() => khaiBao(t, false, true))); ds.forEach(lenh);
    ({ tam, vong, chon, tra } = cu);
  }

  for (const h of ct.ham) { const ds = nha.get(h.ten) ?? []; if (h.than && ds.some((x) => x.than && x.ts.length === h.ts.length && x.ts.every((t, i) => t.kieu.k === h.ts[i].kieu.k))) loi.push({ dong: h.dong, chu: `Hàm ${h.ten}() được viết hai lần. Hãy xóa hoặc gộp lại.` }); nha.set(h.ten, h.than ? [h, ...ds.filter((x) => x.than)] : ds.length ? ds : [h]); }
  for (const c of ct.cauTruc.values()) for (const f of c.o) thu(() => { if (f.dau && f.dau.t !== 'ds') bieu(f.dau); });
  // Đi theo thứ tự dòng: hàm chỉ thấy các biến khai báo phía trên nó, giống C++
  const viec = [...ct.toanCuc, ...ct.ham.filter((h) => h.than)].sort((a, b) => a.dong - b.dong);
  for (const x of viec) if ('t' in x) lenh(x); else than(x.ts, x.than!, x.tra);
  for (const [t, chu] of [['setup', 'chạy một lần lúc bật máy'], ['loop', 'lặp lại mãi']]) if (!nha.has(t)) loi.push({ dong: 1, chu: `Thiếu hàm void ${t}() { }, tức phần ${chu}.` });
  if (dungSerial && !coBegin) nhac.push({ dong: dungSerial, chu: `Chưa có Serial.begin(${bo === 'esp32' ? 115200 : 9600}); trong setup() nên màn hình sẽ không hiện gì.` });
  if (coTone && pwm311 && bo !== 'esp32') nhac.push({ dong: pwm311, chu: 'Trên Arduino Uno, trong lúc tone() đang kêu thì analogWrite ở chân 3 và 11 không chạy đúng. Hãy đổi sang chân 5, 6, 9 hoặc 10.' });
  if (dungLcd && !moLcd) nhac.push({ dong: dungLcd, chu: 'Chưa có lcd.init(); trong setup() nên màn hình LCD sẽ không hiện chữ.' });
  if (!chanLa) for (const [c, d] of chanGhi) if (!chanRa.has(c)) nhac.push({ dong: d, chu: `Chân ${c} chưa có pinMode(${c}, OUTPUT); trong setup() nên không xuất đủ điện ra.` });
  loi.sort((a, b) => a.dong - b.dong); nhac.sort((a, b) => a.dong - b.dong);
  return { loi, nhac };
}
