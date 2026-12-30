import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { BanThietKe, ChuongTrinh, Khoi } from '../src/kieu';
import { maArduino } from '../src/khoi-lenh/ma-arduino';
import { DANH_MUC, thongSoMacDinh } from '../src/linh-kien/danh-muc';
import { MayChay } from '../src/tinh-toan/chay';
import { moNgspice } from '../src/tinh-toan/dong-co-tinh';
import type { BoTinh } from '../src/tinh-toan/mach';

let tinh: BoTinh;
beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(await readFile('src/tinh-toan/ngspice/ngspice.wasm'), { headers: { 'content-type': 'application/wasm' } }));
  tinh = await moNgspice('http://m-lab/ngspice.wasm');
}, 30_000);

const k = (type: string, fields: object = {}, inputs: Record<string, Khoi> = {}): Khoi => ({ type, fields, inputs: Object.fromEntries(Object.entries(inputs).map(([a, block]) => [a, { block }])) });
const n = (NUM: number) => k('math_number', { NUM });
const noi = (...ds: Khoi[]): Khoi => ds.reduceRight((sau, b) => ({ ...b, ...(sau && { next: { block: sau } }) }), undefined as unknown as Khoi);
const x = { VAR: { id: 'x' } };
const ct = (dau: Khoi[], lap: Khoi[]): ChuongTrinh => ({ variables: [{ id: 'x', name: 'Số lần' }], blocks: { languageVersion: 0, blocks: [k('ml_chinh', {}, { ...(dau.length && { DAU: noi(...dau) }), ...(lap.length && { LAP: noi(...lap) }) })] } });
const bat = (c: string) => k('ml_ghi', { CHAN: c, MUC: 'BAT' }), tat = (c: string) => k('ml_ghi', { CHAN: c, MUC: 'TAT' }), cho = (s: number) => k('ml_cho', {}, { S: n(s) });
const in_ = (CHU: string, V: Khoi) => k('ml_in_so', { CHU }, { V });

type LK = [id: string, loai: string, thongSo?: object, ct?: ChuongTrinh];
const ban = (lk: LK[], ...day: string[]): BanThietKe => ({
  phienBan: 2, linhKien: lk.map(([id, loai, t, chuongTrinh]) => ({ id, loai, ten: id, x: 0, y: 0, xoay: 0, chuongTrinh, thongSo: { ...thongSoMacDinh(DANH_MUC.find((l) => l.loai === loai)!), ...t } })),
  day: day.map((d, i) => { const [a, b] = d.split(' '); return { id: `d${i}`, tu: a.split('.') as [string, string], den: b.split('.') as [string, string], mau: '#000000' }; }),
});
const troi = async (m: MayChay, ms: number) => { for (let t = 0; t < ms; t += 20) await m.buoc(20); };
const den = (c: ChuongTrinh, chan = 'D13') => ban([['U', 'arduino-uno', {}, c], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']], `U.${chan} R.1`, 'R.2 D.duong', 'D.am U.GND1');
const chu = (m: MayChay) => m.manHinh.map((d) => d.chu);

describe('Chạy chương trình', () => {
  it('LED nhấp nháy đúng nhịp 0,5 giây', async () => {
    const m = new MayChay(den(ct([], [bat('D13'), cho(0.5), tat('D13'), cho(0.5)])), tinh);
    const mau: boolean[] = [];
    for (let i = 0; i < 4; i++) { await troi(m, i ? 500 : 260); mau.push(m.kq.lk.D.i > 0.005); }
    expect(mau).toEqual([true, false, true, false]); expect(m.bao).toEqual([]);
  });
  it('nhấp nháy lâu không lệch nhịp', async () => {
    const m = new MayChay(den(ct([], [bat('D13'), cho(0.3), tat('D13'), cho(0.3), k('math_change', x, { DELTA: n(1) }), in_('', k('variables_get', x))])), tinh);
    await troi(m, 6100); expect(chu(m).at(-1)).toBe('10');
  });
  it('nút nhấn điều khiển LED', async () => {
    const b = den(ct([], [k('controls_ifelse', {}, { IF0: k('ml_nut', { CHAN: 'D2' }), DO0: bat('D13'), ELSE: tat('D13') })]));
    b.linhKien.push(...ban([['N', 'nut-nhan']]).linhKien); b.day.push(...ban([], 'U.D2 N.1t', 'N.2t U.GND2').day.map((d) => ({ ...d, id: `n${d.id}` })));
    const m = new MayChay(b, tinh);
    await troi(m, 200); expect(m.kq.lk.D.i).toBeLessThan(1e-4);
    m.giuNut('N', true); await troi(m, 200); expect(m.kq.lk.D.i).toBeGreaterThan(0.01);
    m.giuNut('N', false); await troi(m, 200); expect(m.kq.lk.D.i).toBeLessThan(1e-4);
  });
  it('phép tính, biến, lặp, so sánh', async () => {
    const v = k('variables_get', x);
    const m = new MayChay(ban([['U', 'arduino-uno', {}, ct([
      k('variables_set', x, { VALUE: n(2) }), k('controls_repeat_ext', {}, { TIMES: n(3), DO: k('variables_set', x, { VALUE: k('math_arithmetic', { OP: 'MULTIPLY' }, { A: v, B: n(2) }) }) }), in_('x =', v),
      k('controls_if', {}, { IF0: k('logic_compare', { OP: 'GT' }, { A: v, B: n(100) }), DO0: k('ml_in', { CHU: 'sai' }), IF1: k('logic_negate', {}, { BOOL: k('logic_boolean', { BOOL: 'FALSE' }) }), DO1: k('ml_in', { CHU: 'đúng' }) }),
      in_('', k('math_arithmetic', { OP: 'DIVIDE' }, { A: n(1), B: n(4) })),
    ], [])]]), tinh);
    await troi(m, 60); expect(chu(m)).toEqual(['x = 16', 'đúng', '0,25']);
  });
  it('lặp không nghỉ vẫn không treo; khối lạ thì dừng và báo', async () => {
    const m = new MayChay(den(ct([], [k('controls_whileUntil', { MODE: 'WHILE' }, { BOOL: k('logic_boolean', { BOOL: 'TRUE' }) })])), tinh);
    const t = performance.now(); await troi(m, 1000); expect(performance.now() - t).toBeLessThan(1000);
    const la = new MayChay(den(ct([], [k('la')])), tinh); await troi(la, 100); expect(la.bao[0].tieuDe).toBe('U: chương trình bị dừng');
  });
  it('chưa có chương trình thì gợi ý, mất điện VIN thì dừng', async () => {
    const m = new MayChay(ban([['U', 'arduino-uno']]), tinh); await troi(m, 60); expect(m.bao.map((b) => b.tieuDe)).toContain('U chưa có chương trình');
    const b = den(ct([], [bat('D13')])); b.linhKien[0].thongSo.cap = 'vin'; const v = new MayChay(b, tinh); await troi(v, 100); expect(v.kq.lk.D.i).toBeLessThan(1e-4);
  });
  it('đọc chân không có gì giữ mức: báo thả nổi', async () => {
    const m = new MayChay(ban([['U', 'arduino-uno', {}, ct([], [in_('', k('ml_doc', { CHAN: 'D2' })), cho(1)])], ['N', 'nut-nhan']], 'U.D2 N.1t', 'N.2t U.5V'), tinh);
    await troi(m, 60); expect(m.bao.map((b) => b.tieuDe)).toContain('U: chân D2 đang bị thả nổi');
    m.giuNut('N', true); await troi(m, 3000); expect(m.bao.map((b) => b.tieuDe)).not.toContain('U: chân D2 đang bị thả nổi');
  });
});

describe('Cảm biến', () => {
  const nhiet = ct([], [in_('Nhiệt độ', k('ml_nhiet', { CHAN: 'D4', LOAI: 'NHIET' })), in_('Độ ẩm', k('ml_nhiet', { CHAN: 'D4', LOAI: 'AM' })), cho(2)]);
  it('DHT22 trên ESP32: đọc đúng, sai chân hoặc thiếu điện thì không đọc được', async () => {
    const b = ban([['E', 'esp32', {}, nhiet], ['T', 'cam-bien-nhiet', { nhietDo: 31.5, doAm: 70 }]], 'E.3V3 T.vcc', 'E.GND1 T.gnd', 'E.D4 T.sda');
    const m = new MayChay(b, tinh); await troi(m, 100); expect(chu(m)).toEqual(['Nhiệt độ 31,5', 'Độ ẩm 70']); expect(m.bao).toEqual([]);
    const c = structuredClone(b); c.linhKien[1].thongSo.nhietDo = 20; m.doiBan(c); await troi(m, 2000); expect(chu(m)).toContain('Nhiệt độ 20');
    for (const i of [0, 2]) { const s = new MayChay({ ...b, day: b.day.filter((_, j) => j !== i) }, tinh); await troi(s, 100); expect(chu(s)[0]).toBe('Nhiệt độ không đọc được'); expect(s.bao.map((x) => x.tieuDe)).toContain('E không đọc được DHT22'); }
  });
  const cach = (t: string, e: string) => ct([], [in_('cm', k('ml_cach', { TRIG: t, ECHO: e })), cho(0.5)]);
  it('HC-SR04 với Arduino, và với ESP32 qua hai điện trở chia áp', async () => {
    const u = new MayChay(ban([['U', 'arduino-uno', {}, cach('D9', 'D10')], ['H', 'cam-bien-khoang-cach', { khoangCach: 37 }]], 'U.5V H.vcc', 'U.GND1 H.gnd', 'U.D9 H.trig', 'U.D10 H.echo'), tinh);
    await troi(u, 60); expect(chu(u)[0]).toBe('cm 37'); expect(u.bao).toEqual([]);
    const e = new MayChay(ban([['E', 'esp32', {}, cach('D5', 'D18')], ['H', 'cam-bien-khoang-cach'], ['A', 'dien-tro', { giaTri: 1000 }], ['B', 'dien-tro', { giaTri: 2000 }]], 'E.VIN H.vcc', 'E.GND1 H.gnd', 'E.D5 H.trig', 'H.echo A.1', 'A.2 E.D18', 'E.D18 B.1', 'B.2 E.GND2'), tinh);
    await troi(e, 60); expect(chu(e)[0]).toBe('cm 50'); expect(e.bao.filter((b) => b.muc === 'loi')).toEqual([]);
  });
  it('quang trở: số đo analog thay đổi theo ánh sáng', async () => {
    const b = (anhSang: number) => ban([['U', 'arduino-uno', {}, ct([], [in_('', k('ml_analog', { CHAN: 'A0' })), cho(0.1)])], ['S', 'cam-bien-sang', { anhSang }]], 'U.5V S.vcc', 'U.GND1 S.gnd', 'U.A0 S.ao');
    const m = new MayChay(b(1), tinh); await troi(m, 60); m.doiBan(b(5000)); await troi(m, 200);
    expect(Number(chu(m)[0])).toBeGreaterThan(900); expect(Number(chu(m).at(-1))).toBeLessThan(150);
  });
});

it('cầu chì đứt rồi thay mới khi đang chạy', async () => {
  const b = (r: number, trangThai: string) => ban([['P', 'nguon-12v'], ['F', 'cau-chi', { trangThai }], ['R', 'dien-tro', { giaTri: r, congSuat: '5' }]], 'P.duong F.1', 'F.2 R.1', 'R.2 P.am');
  const m = new MayChay(b(5, 'tot'), tinh); await troi(m, 60); expect(m.kq.bat.F).toBe(true);
  m.doiBan(b(5, 'dut')); await troi(m, 100); m.doiBan(b(100, 'dut')); await troi(m, 100); expect(m.kq.lk.R.i).toBeLessThan(1e-5);
  m.doiBan(b(100, 'tot')); await troi(m, 100); expect(m.kq.bat.F).toBe(false); expect(m.kq.lk.R.i).toBeGreaterThan(0.1);
  m.doiBan(b(5, 'tot')); await troi(m, 100); expect(m.kq.bat.F).toBe(true);
});

it('cầu chì: vượt ít đứt chậm, vượt nhiều đứt nhanh, nguội lại thì phục hồi', async () => {
  const b = (r: number) => ban([['P', 'nguon-dc', { dienAp: 12, dongMax: 30 }], ['F', 'cau-chi', { dongMax: 1 }], ['R', 'dien-tro', { giaTri: r, congSuat: '5' }]], 'P.duong F.1', 'F.2 R.1', 'R.2 P.am');
  const dut = async (r: number, max: number) => { const m = new MayChay(b(r), tinh); for (let t = 0; t <= max; t += 20) { await m.buoc(20); if (m.kq.bat.F) return t / 1000; } return Infinity; };
  expect(await dut(8.5, 120_000)).toBe(Infinity); // 1,4 lần
  const hai = await dut(5.9, 200_000), ba = await dut(3.9, 5000), nhieu = await dut(2.4, 1000);
  expect(hai).toBeGreaterThan(40); expect(hai).toBeLessThan(200);
  expect(ba).toBeGreaterThan(0.03); expect(ba).toBeLessThan(0.5); expect(nhieu).toBeLessThanOrEqual(0.06);
  const m = new MayChay(b(5.9), tinh); await troi(m, 40_000); expect(m.kq.bat.F).toBe(false); expect(m.bao.map((x) => x.chiTiet).join()).toMatch(/sẽ đứt sau khoảng [0-9]+ (giây|phút)/);
  m.doiBan(b(100)); await troi(m, 60_000); m.doiBan(b(5.9)); await troi(m, 40_000); expect(m.kq.bat.F).toBe(false);
});

describe('Cảm biến chuyển động theo thời gian', () => {
  const b = (t: object, nguon = 5) => ban([['P', 'nguon-dc', { dienAp: nguon }], ['S', 'cam-bien-chuyen-dong', t], ['R', 'dien-tro', { giaTri: 10_000 }]], 'P.duong S.vcc', 'P.am S.gnd', 'S.out R.1', 'R.2 P.am');
  const cao = (m: MayChay) => m.kq.lk.R.u > 2.5;
  it('chờ ổn định 5 giây (hoặc 60 giây như thật) rồi mới báo', async () => {
    for (const [onDinh, s] of [['ngan', 5], ['that', 60]] as const) {
      const m = new MayChay(b({ chuyenDong: 'co', onDinh }), tinh);
      await troi(m, s * 1000 - 200); expect(cao(m)).toBe(false); expect(m.pir.S).toEqual({ viec: 'on-dinh', con: 1 });
      await troi(m, 400); expect(cao(m)).toBe(true); expect(m.pir.S.viec).toBe('bao');
    }
  });
  it('hết người vẫn giữ thêm, rồi nghỉ 2,5 giây mới nhận lại', async () => {
    const m = new MayChay(b({}), tinh); await troi(m, 6000); expect(m.pir.S.viec).toBe('cho'); expect(cao(m)).toBe(false);
    m.doiBan(b({ chuyenDong: 'co' })); await troi(m, 12_000); expect(cao(m)).toBe(true);
    m.doiBan(b({})); await troi(m, 4800); expect(cao(m)).toBe(true); expect(m.pir.S).toEqual({ viec: 'giu', con: 1 });
    await troi(m, 400); expect(cao(m)).toBe(false); expect(m.pir.S.viec).toBe('nghi');
    m.doiBan(b({ chuyenDong: 'co' })); await troi(m, 1500); expect(cao(m)).toBe(false); await troi(m, 1200); expect(cao(m)).toBe(true);
  });
  it('chế độ L: báo đủ một lượt rồi nghỉ dù vẫn còn người; mất điện thì phải ổn định lại', async () => {
    const t = { chuyenDong: 'co', cheDo: 'mot', giuTin: 3 }, m = new MayChay(b(t), tinh);
    await troi(m, 5200); expect(cao(m)).toBe(true); await troi(m, 3000); expect(cao(m)).toBe(false); await troi(m, 2600); expect(cao(m)).toBe(true);
    m.doiBan(b(t, 1)); await troi(m, 200); expect(cao(m)).toBe(false); expect(m.pir.S.viec).toBe('khong-dien');
    m.doiBan(b(t)); await troi(m, 2000); expect(m.pir.S.viec).toBe('on-dinh');
  });
});

it('relay hút ngay khi mạch không có tụ', async () => {
  const m = new MayChay(ban([['P', 'nguon-dc', { dienAp: 5 }], ['K', 'relay']], 'P.duong K.cuon1', 'K.cuon2 P.am'), tinh); await m.buoc(20); expect(m.kq.bat.K).toBe(true);
});

describe('Tụ điện nạp và xả theo thời gian', () => {
  const rc = (r: number, c: number, them: LK[] = [], ...d: string[]) => ban([['P', 'nguon-dc', { dienAp: 5 }], ['R', 'dien-tro', { giaTri: r }], ['C', 'tu-dien', { giaTri: c }], ...them], 'P.duong R.1', 'R.2 C.duong', 'C.am P.am', ...d);
  const u = (m: MayChay, id = 'C') => m.kq.lk[id].u;
  it('nạp đúng đường cong 1 − e^(−t/RC), sai số dưới 0,5%', async () => {
    for (const [r, c] of [[10_000, 100], [1000, 100], [100_000, 47]]) {
      const tau = r * c * 1e-6, m = new MayChay(rc(r, c), tinh); await m.buoc(1); expect(u(m)).toBeLessThan(0.1);
      let t = 0.001;
      for (const k of [0.5, 1, 2]) { while (t < k * tau - 1e-9) { const h = Math.min(0.016, k * tau - t); await m.buoc(h * 1000); t += h; } expect(Math.abs(u(m) - 5 * (1 - Math.exp(-k)))).toBeLessThan(0.025); }
    }
  });
  it('nạp xong thì hết dòng và không tính lại nữa; nhịp nhanh hay chậm vẫn ra như nhau', async () => {
    const m = new MayChay(rc(1000, 100), tinh); await troi(m, 3000); expect(u(m)).toBeCloseTo(5, 2); expect(Math.abs(m.kq.lk.C.i)).toBeLessThan(1e-7); expect(m.bao).toEqual([]);
    const lan = m.lan; await troi(m, 2000); expect(m.lan).toBe(lan);
    const a = new MayChay(rc(10_000, 100), tinh), b = new MayChay(rc(10_000, 100), tinh);
    for (let i = 0; i < 100; i++) await a.buoc(10); for (let i = 0; i < 10; i++) await b.buoc(100); expect(Math.abs(u(a) - u(b))).toBeLessThan(0.01);
  });
  it('tụ rất nhỏ hoặc nối thẳng vào pin vẫn tính được, có nhắc dòng vọt', async () => {
    const nho = new MayChay(rc(100, 0.001), tinh); await troi(nho, 100); expect(u(nho)).toBeCloseTo(5, 2);
    const m = new MayChay(ban([['P', 'pin-9v'], ['C', 'tu-dien', { giaTri: 1000 }]], 'P.duong C.duong', 'C.am P.am'), tinh); await m.buoc(1); expect(m.bao.map((x) => x.tieuDe)).toContain('P cấp dòng lớn trong lúc tụ nạp');
    await troi(m, 3000); expect(u(m)).toBeCloseTo(9, 1); expect(m.bao).toEqual([]);
  });
  it('ngắt công tắc thì tụ nuôi LED sáng thêm rồi mờ dần', async () => {
    const b = (trangThai: string) => ban([['P', 'pin-9v'], ['S', 'cong-tac', { trangThai }], ['C', 'tu-dien', { giaTri: 1000 }], ['R', 'dien-tro', { giaTri: 470 }], ['D', 'led']], 'P.duong S.1', 'S.2 C.duong', 'C.am P.am', 'S.2 R.1', 'R.2 D.duong', 'D.am P.am');
    const m = new MayChay(b('dong'), tinh); await troi(m, 1000); const dau = m.kq.lk.D.i; expect(dau).toBeGreaterThan(0.013);
    m.doiBan(b('mo')); await troi(m, 100); expect(m.kq.lk.D.i).toBeGreaterThan(dau * 0.7); await troi(m, 900); expect(m.kq.lk.D.i).toBeLessThan(dau * 0.3); expect(m.kq.lk.D.i).toBeGreaterThan(1e-4);
    await troi(m, 6000); expect(m.kq.lk.D.i).toBeLessThan(5e-4);
  });
  it('chương trình đo được thời gian nạp: analogRead giữa hai lần chờ', async () => {
    const b = ban([['U', 'arduino-uno', {}, ct([bat('D8'), cho(0.1), in_('v', k('ml_analog', { CHAN: 'A0' })), cho(0.1), in_('v', k('ml_analog', { CHAN: 'A0' }))], [cho(1)])], ['R', 'dien-tro', { giaTri: 10_000 }], ['C', 'tu-dien', { giaTri: 10 }]], 'U.D8 R.1', 'R.2 C.duong', 'C.duong U.A0', 'C.am U.GND1');
    const m = new MayChay(b, tinh); for (let i = 0; i < 6; i++) await m.buoc(90);
    const [x, y] = m.manHinh.map((d) => Number(d.chu.split(' ')[1])); expect(Math.abs(x - 1023 * 0.632)).toBeLessThan(8); expect(Math.abs(y - 1023 * 0.865)).toBeLessThan(8);
  });
  it('tụ lọc chân bật tắt nhanh thành điện áp trung bình', async () => {
    const b = ban([['U', 'arduino-uno', {}, ct([k('ml_manh', { CHAN: 'D9' }, { V: n(40) })], [cho(1)])], ['R', 'dien-tro', { giaTri: 1000 }], ['C', 'tu-dien', { giaTri: 100 }]], 'U.D9 R.1', 'R.2 C.duong', 'C.am U.GND1');
    const m = new MayChay(b, tinh); await troi(m, 2000); expect(Math.abs(u(m) - 2)).toBeLessThan(0.02);
  });
  it('tụ và relay tự ngắt tạo thành mạch nhấp nháy, không bị báo treo', async () => {
    const b = ban([['P', 'nguon-dc', { dienAp: 5 }], ['K', 'relay'], ['C', 'tu-dien', { giaTri: 4700 }]], 'P.duong K.com', 'K.nc K.cuon1', 'K.cuon2 P.am', 'K.cuon1 C.duong', 'C.am P.am');
    const m = new MayChay(b, tinh); let doi = 0, cu = false; for (let i = 0; i < 200; i++) { await m.buoc(20); if (m.kq.bat.K !== cu) { doi++; cu = m.kq.bat.K; } }
    expect(doi).toBeGreaterThan(3); expect(m.bao.map((x) => x.tieuDe)).not.toContain('Mạch bật tắt liên tục');
  });
});

export const CT_DAY_DU = ct(
  [k('variables_set', x, { VALUE: n(0) }), k('ml_in', { CHU: 'Bắt đầu "M-Lab"' })],
  [bat('D13'), cho(0.5), k('ml_manh', { CHAN: 'D9' }, { V: k('variables_get', x) }), k('ml_cho', {}, { S: k('math_arithmetic', { OP: 'DIVIDE' }, { A: n(1), B: n(4) }) }),
    k('controls_ifelse', {}, { IF0: k('logic_operation', { OP: 'AND' }, { A: k('ml_nut', { CHAN: 'D2' }), B: k('logic_compare', { OP: 'LT' }, { A: k('ml_cach', { TRIG: 'D7', ECHO: 'D8' }), B: n(20) }) }), DO0: in_('t', k('ml_nhiet', { CHAN: 'D4', LOAI: 'NHIET' })), ELSE: tat('D13') }),
    k('controls_repeat_ext', {}, { TIMES: n(3), DO: k('math_change', x, { DELTA: k('math_random_int', {}, { FROM: n(1), TO: n(6) }) }) }),
    k('controls_whileUntil', { MODE: 'UNTIL' }, { BOOL: k('logic_compare', { OP: 'GT' }, { A: k('ml_analog', { CHAN: 'A0' }), B: n(-5) }), DO: cho(0.1) })],
);
it('xuất mã Arduino', () => expect(maArduino(CT_DAY_DU, 'arduino-uno')).toMatchSnapshot());
it('xuất mã khi chưa có khối nào', () => expect(maArduino(undefined, 'esp32')).toContain('void loop() {\n}'));
