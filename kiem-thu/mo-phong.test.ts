import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { BanThietKe } from '../src/kieu';
import { DANH_MUC, thongSoMacDinh } from '../src/linh-kien/danh-muc';
import { BAI_MAU } from '../src/khoi-lenh/bai-mau';
import { moNgspice } from '../src/tinh-toan/dong-co-tinh';
import { kiemTra } from '../src/tinh-toan/kiem-tra';
import { chuanBi, giaiMach, type BoNho, type BoTinh, type DauVao } from '../src/tinh-toan/mach';

import { dienTro } from '../src/tinh-toan/so-do';

let tinh: BoTinh;
// Trong trình duyệt, bộ tính tải tệp wasm qua mạng. Ở đây đọc thẳng từ đĩa.
beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(await readFile('src/tinh-toan/ngspice/ngspice.wasm'), { headers: { 'content-type': 'application/wasm' } }));
  tinh = await moNgspice('http://m-lab/ngspice.wasm');
}, 30_000);

type LK = [id: string, loai: string, thongSo?: Record<string, string | number>];
const ban = (lk: LK[], ...day: string[]): BanThietKe => ({
  phienBan: 2,
  linhKien: lk.map(([id, loai, t]) => ({ id, loai, ten: id, x: 0, y: 0, xoay: 0, thongSo: { ...thongSoMacDinh(DANH_MUC.find((l) => l.loai === loai)!), ...t } })),
  day: day.map((d, i) => { const [a, b] = d.split(' '); return { id: `d${i}`, tu: a.split('.') as [string, string], den: b.split('.') as [string, string], mau: '#c8372d' }; }),
});
const chay = async (b: BanThietKe, vao: Partial<DauVao> = {}, nho?: BoNho) => { const r = await giaiMach(chuanBi(b), { nhan: {}, gpio: {}, ...vao }, tinh, nho); return { ...r.kq, nho: r.nho, bao: kiemTra(b, r.kq) }; };
const tieuDe = (r: { bao: { muc: string; tieuDe: string }[] }, muc = 'loi') => r.bao.filter((b) => b.muc === muc).map((b) => b.tieuDe);
const gan = (a: number, b: number, sai = 0.01) => expect(Math.abs(a - b) / b, `${a} so với ${b}`).toBeLessThan(sai);
const LED1 = (r: number, them = {}): BanThietKe => ban([['P', 'pin-9v'], ['R', 'dien-tro', { giaTri: r, ...them }], ['D', 'led']], 'P.duong R.1', 'R.2 D.duong', 'D.am P.am');

describe('Tính đúng (sai số tối đa 1%)', () => {
  it('9 V qua 1 kΩ và 2 kΩ: giữa là 6 V, dòng 3 mA', async () => {
    const r = await chay(ban([['P', 'nguon-dc', { dienAp: 9 }], ['A', 'dien-tro', { giaTri: 1000 }], ['B', 'dien-tro', { giaTri: 2000 }]], 'P.duong A.1', 'A.2 B.1', 'B.2 P.am'));
    gan(r.lk.B.u, 6); gan(r.lk.A.i, 0.003); gan(r.lk.P.i, 0.003); gan(r.lk.B.p, 0.018); expect(r.bao).toEqual([]);
  });
  it('5 V, 220 Ω, LED đỏ: 13 đến 15 mA', async () => {
    const r = await chay(ban([['P', 'nguon-dc'], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']], 'P.duong R.1', 'R.2 D.duong', 'D.am P.am'));
    expect(r.lk.D.i).toBeGreaterThan(0.013); expect(r.lk.D.i).toBeLessThan(0.015); expect(r.bao).toEqual([]);
  });
  it('mỗi màu LED sụt đúng điện áp danh định ở khoảng 20 mA', async () => {
    for (const [mau, vf] of [['red', 1.95], ['yellow', 2.1], ['green', 2.2], ['blue', 3.1], ['white', 3.1]] as const) {
      const r = await chay(ban([['P', 'nguon-dc', { dienAp: 12 }], ['R', 'dien-tro', { giaTri: (12 - vf) / 0.02, congSuat: '1' }], ['D', 'led', { mau }]], 'P.duong R.1', 'R.2 D.duong', 'D.am P.am'));
      gan(r.lk.D.u, vf); gan(r.lk.D.i, 0.02);
    }
  });
  it('hai điện trở song song và mạch qua breadboard', async () => {
    const r = await chay(ban([['P', 'nguon-dc'], ['A', 'dien-tro', { giaTri: 1000 }], ['B', 'dien-tro', { giaTri: 1000 }], ['BB', 'breadboard']], 'P.duong BB.a1', 'BB.b1 A.1', 'BB.c1 B.1', 'A.2 BB.f9', 'B.2 BB.g9', 'BB.j9 P.am'));
    gan(r.lk.P.i, 0.01);
  });
  it('tụ điện nạp đầy thì không cho dòng chạy qua', async () => {
    const r = await chay(ban([['P', 'nguon-dc'], ['R', 'dien-tro'], ['C', 'tu-dien']], 'P.duong R.1', 'R.2 C.duong', 'C.am P.am'));
    gan(r.lk.C.u, 5); expect(Math.abs(r.lk.R.i)).toBeLessThan(1e-6);
  });
  it('hai cụm mạch rời nhau được tính riêng', async () => {
    const a = LED1(470), b = ban([['P2', 'nguon-dc'], ['R2', 'dien-tro', { giaTri: 500 }]], 'P2.duong R2.1', 'R2.2 P2.am');
    const r = await chay({ ...a, linhKien: [...a.linhKien, ...b.linhKien], day: [...a.day, ...b.day.map((d) => ({ ...d, id: `x${d.id}` }))] });
    gan(r.lk.R2.i, 0.01); expect(r.lk.D.i).toBeGreaterThan(0.013);
  });
});

describe('Báo lỗi đấu nối', () => {
  it('LED nối thẳng pin 9 V: nguy cơ cháy', async () => expect(tieuDe(await chay(ban([['P', 'pin-9v'], ['D', 'led']], 'P.duong D.duong', 'D.am P.am')))).toContain('D thiếu điện trở bảo vệ'));
  it('điện trở quá nhỏ: nguy cơ cháy', async () => expect(tieuDe(await chay(LED1(100)))).toContain('D có nguy cơ cháy'));
  it('5 V song song 9 V: hai nguồn đánh nhau', async () => expect(tieuDe(await chay(ban([['A', 'nguon-dc'], ['P', 'pin-9v']], 'A.duong P.duong', 'A.am P.am')))).toContain('A đang bị nguồn khác đẩy điện ngược vào'));
  it('ngắn mạch trực tiếp và qua công tắc', async () => {
    expect(tieuDe(await chay(ban([['P', 'pin-9v']], 'P.duong P.am')))).toContain('P bị ngắn mạch');
    expect(tieuDe(await chay(ban([['P', 'pin-9v'], ['S', 'cong-tac', { trangThai: 'dong' }]], 'P.duong S.1', 'S.2 P.am')))).toContain('P gần như bị ngắn mạch');
  });
  it('LED ngược, mạch hở, không có nguồn, chưa nối dây', async () => {
    expect(tieuDe(await chay(ban([['P', 'nguon-dc', { dienAp: 3 }], ['D', 'led']], 'P.duong D.am', 'D.duong P.am')), 'loi')).toContain('D đang được đấu ngược cực');
    const ho = await chay(ban([['P', 'pin-9v'], ['R', 'dien-tro'], ['D', 'led']], 'P.duong R.1', 'R.2 D.duong'));
    expect(ho.lk.D.i).toBeLessThan(1e-5); expect(tieuDe(ho, 'canh-bao')).toEqual(['Mạch đang hở, chưa có dòng điện chạy']); expect(ho.bao[0].chiTiet).toContain('Chân chưa nối: P (cực âm (−)), D (chân âm (−), chân ngắn)');
    const yeu = await chay(ban([['P', 'nguon-dc', { dienAp: 2 }], ['R', 'dien-tro'], ['D', 'led', { mau: 'blue' }]], 'P.duong R.1', 'R.2 D.duong', 'D.am P.am'));
    expect(tieuDe(yeu, 'goi-y')).toEqual(['D chưa đủ điện để sáng']);
    expect(tieuDe(await chay(ban([['R', 'dien-tro'], ['D', 'led']], 'R.2 D.duong')))).toContain('Mạch chưa có nguồn điện');
    expect(tieuDe(await chay(ban([['P', 'pin-9v'], ['D', 'led']])), 'goi-y')).toContain('Chưa nối dây: P, D');
  });
  it('điện trở quá công suất, đổi loại lớn hơn thì hết', async () => {
    const m = (congSuat: string) => ban([['P', 'nguon-dc', { dienAp: 12 }], ['R', 'dien-tro', { giaTri: 100, congSuat }]], 'P.duong R.1', 'R.2 P.am');
    expect(tieuDe(await chay(m('0.25')))).toContain('R bị quá tải'); expect(tieuDe(await chay(m('5')))).toEqual([]);
  });
  it('tụ điện ngược cực', async () => expect(tieuDe(await chay(ban([['P', 'nguon-dc'], ['R', 'dien-tro'], ['C', 'tu-dien']], 'P.duong R.1', 'R.2 C.am', 'C.duong P.am')))).toContain('C bị nối ngược cực'));
  it('mạch đúng không báo lỗi', async () => expect((await chay(LED1(470))).bao).toEqual([]));
});

describe('Thiết bị đóng cắt', () => {
  it('nút nhấn và công tắc', async () => {
    const b = ban([['P', 'pin-9v'], ['N', 'nut-nhan'], ['R', 'dien-tro', { giaTri: 470 }], ['D', 'led']], 'P.duong N.1t', 'N.2p R.1', 'R.2 D.duong', 'D.am P.am');
    expect((await chay(b)).lk.D.i).toBeLessThan(1e-5); expect((await chay(b, { nhan: { N: true } })).lk.D.i).toBeGreaterThan(0.013);
  });
  it('relay hút, đổi tiếp điểm, và nhả khi mất điện', async () => {
    const m = (u: number) => ban([['V', 'nguon-dc', { dienAp: u }], ['K', 'relay'], ['P', 'pin-9v'], ['M', 'dong-co-dc', { dienAp: 9 }], ['R', 'dien-tro']], 'V.duong K.cuon1', 'K.cuon2 V.am', 'P.duong K.com', 'K.no M.1', 'M.2 P.am', 'K.nc R.1', 'R.2 P.am');
    const bat = await chay(m(5)); expect(bat.bat.K).toBe(true); gan(bat.lk.K.i, 5 / 70); expect(bat.lk.M.i).toBeGreaterThan(0.15); expect(bat.lk.R.i).toBeLessThan(1e-5);
    const giu = await chay(m(2), {}, bat.nho); expect(giu.bat.K).toBe(true); expect((await chay(m(2))).bat.K).toBe(false);
    const tat = await chay(m(0), {}, bat.nho); expect(tat.bat.K).toBe(false); expect(tat.lk.R.i).toBeGreaterThan(0.005);
  });
  it('relay tự ngắt chính mình: báo bật tắt liên tục, không treo', async () => {
    const r = await chay(ban([['V', 'nguon-dc'], ['K', 'relay']], 'V.duong K.com', 'K.nc K.cuon1', 'K.cuon2 V.am'));
    expect(tieuDe(r)).toContain('Mạch bật tắt liên tục');
  });
  it('L298N quay thuận, quay ngược, dừng', async () => {
    const b = ban([['P', 'nguon-dc', { dienAp: 12 }], ['V', 'nguon-dc'], ['L', 'l298n'], ['M', 'dong-co-dc', { dienAp: 12 }], ['S', 'cong-tac', { trangThai: 'dong' }]], 'P.duong L.12v', 'P.am L.gnd', 'V.am L.gnd', 'V.duong S.1', 'S.2 L.in1', 'L.out1 M.1', 'L.out2 M.2');
    const r = await chay(b); expect(r.lk.M.u).toBeGreaterThan(9.5); expect(r.lk.M.u).toBeLessThan(10.5);
    const nguoc = structuredClone(b); nguoc.day[4].den[1] = 'in2'; expect((await chay(nguoc)).lk.M.u).toBeLessThan(-9.5);
    b.linhKien[4].thongSo.trangThai = 'mo'; expect(Math.abs((await chay(b)).lk.M.u)).toBeLessThan(0.1);
  });
});

describe('Vi điều khiển', () => {
  const uno = ban([['U', 'arduino-uno'], ['R', 'dien-tro', { giaTri: 220 }], ['D', 'led']], 'U.D13 R.1', 'R.2 D.duong', 'D.am U.GND1');
  it('chân xuất bật, tắt, và độ mạnh 50%', async () => {
    const g = (muc: number) => ({ gpio: { U: { D13: { ra: true as const, muc } } } });
    const bat = await chay(uno, g(1)); expect(bat.lk.D.i).toBeGreaterThan(0.011); expect(bat.bao).toEqual([]);
    expect((await chay(uno, g(0))).lk.D.i).toBeLessThan(1e-6);
    gan((await chay(uno, g(0.5))).lk.D.i, bat.lk.D.i / 2);
  });
  it('5 V vào chân ESP32: báo sai', async () => {
    const r = await chay(ban([['E', 'esp32'], ['P', 'nguon-dc'], ['R', 'dien-tro']], 'P.duong E.D4', 'P.am E.GND1'));
    expect(tieuDe(r)).toContain('E: chân D4 nhận điện áp quá cao');
  });
  it('chân nối thẳng LED hoặc động cơ: quá dòng', async () => {
    const r = await chay(ban([['U', 'arduino-uno'], ['M', 'dong-co-dc']], 'U.D9 M.1', 'M.2 U.GND1'), { gpio: { U: { D9: { ra: true, muc: 1 } } } });
    expect(tieuDe(r)).toContain('U: chân D9 bị quá dòng');
  });
  it('điện trở kéo lên và nút nhấn', async () => {
    const b = ban([['U', 'arduino-uno'], ['N', 'nut-nhan']], 'U.D2 N.1t', 'N.2t U.GND1'), v = { gpio: { U: { D2: { ra: false as const, keoLen: true } } } };
    expect((await chay(b, v)).ap['U/D2']).toBeGreaterThan(4.9); expect((await chay(b, { ...v, nhan: { N: true } })).ap['U/D2']).toBeLessThan(0.01);
  });
  it('cấp điện qua VIN bằng pin 9 V, và báo khi VIN thiếu điện', async () => {
    const m = (u: number) => ban([['P', 'nguon-dc', { dienAp: u }], ['U', 'arduino-uno', { cap: 'vin' }], ['R', 'dien-tro', { giaTri: 100 }]], 'P.duong U.VIN', 'P.am U.GND1', 'U.5V R.1', 'R.2 U.GND2');
    const r = await chay(m(9)); gan(r.ap['U/5V'], 5); gan(r.lk.P.i, 0.095); expect(tieuDe(r)).toEqual([]);
    expect(tieuDe(await chay(m(4)))).toContain('U chưa có điện');
  });
  it('ECHO 5 V nối thẳng ESP32: báo sai', async () => expect(tieuDe(await chay(ban([['E', 'esp32'], ['H', 'cam-bien-khoang-cach']], 'E.VIN H.vcc', 'E.GND1 H.gnd', 'E.D5 H.trig', 'E.D18 H.echo')))).toContain('H: chân ECHO nối thẳng vào E'));
  it('quang trở: càng sáng AO càng thấp', async () => {
    const m = (anhSang: number) => ban([['U', 'arduino-uno'], ['S', 'cam-bien-sang', { anhSang }]], 'U.5V S.vcc', 'U.GND1 S.gnd', 'U.A0 S.ao');
    const toi = await chay(m(1)), sang = await chay(m(1000)); expect(toi.ap['U/A0']).toBeGreaterThan(4); expect(sang.ap['U/A0']).toBeLessThan(1); expect(toi.bao).toEqual([]);
    expect(sang.ap['S/do']).toBeLessThan(0.5); expect(toi.ap['S/do']).toBeGreaterThan(4);
  });
});

describe('Nhiều LED, công tắc, nút nhấn', () => {
  const mau = (ten: string) => BAI_MAU.find((b) => b.ten.includes(ten))!.tao();
  it('ba LED nối tiếp: cùng dòng, điện áp cộng lại bằng nguồn', async () => {
    const r = await chay(mau('nối tiếp')), [a, b, c] = ['led1', 'led2', 'led3'].map((x) => r.lk[x]);
    gan(b.i, a.i); gan(c.i, a.i); gan(r.lk.r1.i, a.i); gan(a.u + b.u + c.u + r.lk.r1.u, r.lk.p1.u);
    expect(a.i).toBeGreaterThan(0.012); expect(a.i).toBeLessThan(0.02); expect(r.bao).toEqual([]);
  });
  it('nối tiếp mà một LED ngược thì cả ba tắt, báo đúng LED ngược', async () => {
    const m = mau('nối tiếp'); m.day = m.day.map((d) => { const doi = ([l, c]: [string, string]): [string, string] => (l === 'led2' ? [l, c === 'am' ? 'duong' : 'am'] : [l, c]); return { ...d, tu: doi(d.tu), den: doi(d.den) }; });
    const r = await chay(m); for (const x of ['led1', 'led2', 'led3']) expect(Math.abs(r.lk[x].i)).toBeLessThan(1e-5);
    expect(r.bao.filter((x) => x.tieuDe.includes('ngược cực')).map((x) => x.lk)).toEqual(['led2']);
  });
  it('bốn LED xanh dương nối tiếp với pin 9 V thì không đủ điện áp', async () => {
    const r = await chay(ban([['P', 'pin-9v'], ['R', 'dien-tro'], ...['A', 'B', 'C', 'D'].map((x): LK => [x, 'led', { mau: 'blue' }])], 'P.duong R.1', 'R.2 A.duong', 'A.am B.duong', 'B.am C.duong', 'C.am D.duong', 'D.am P.am'));
    expect(r.lk.A.i).toBeLessThan(5e-4); expect(tieuDe(r, 'goi-y').join()).toMatch(/chưa đủ điện để sáng/);
  });
  it('hai LED song song: dòng nguồn bằng tổng, bỏ một LED thì LED kia không đổi', async () => {
    const m = mau('song song'), r = await chay(m); gan(r.lk.p1.i, r.lk.led1.i + r.lk.led2.i); expect(r.lk.led2.i).toBeGreaterThan(0.012); expect(r.bao).toEqual([]);
    const mot = await chay({ ...m, day: m.day.filter((d) => ![...d.tu, ...d.den].includes('led1')) });
    expect(mot.lk.led1.i).toBeLessThan(1e-6); gan(mot.lk.led2.i, r.lk.led2.i, 0.02);
  });
  it('song song chung một điện trở: LED đỏ giành gần hết dòng của LED trắng', async () => {
    const r = await chay(ban([['P', 'pin-9v'], ['R', 'dien-tro', { giaTri: 470 }], ['A', 'led'], ['B', 'led', { mau: 'white' }]], 'P.duong R.1', 'R.2 A.duong', 'R.2 B.duong', 'A.am P.am', 'B.am P.am'));
    expect(r.lk.A.i).toBeGreaterThan(0.013); expect(r.lk.B.i).toBeLessThan(1e-4);
  });
  it('công tắc và nút nhấn: ngắt thì tắt, nối thì sáng', async () => {
    const ct = mau('Công tắc'); expect((await chay(ct)).lk.led1.i).toBeLessThan(1e-6);
    ct.linhKien.find((l) => l.id === 'ct1')!.thongSo.trangThai = 'dong'; const bat = await chay(ct); expect(bat.lk.led1.i).toBeGreaterThan(0.012); expect(bat.bao).toEqual([]);
    const nn = mau('Nút nhấn'); expect((await chay(nn)).lk.led1.i).toBeLessThan(1e-6); gan((await chay(nn, { nhan: { nn1: true } })).lk.led1.i, bat.lk.led1.i);
  });
  it('pin nối thẳng LED: báo có nguy cơ cháy', async () => expect(tieuDe(await chay(mau('thiếu điện trở')))).toContain('LED1 thiếu điện trở bảo vệ'));
});

describe('Báo lỗi đấu nối', () => {
  const bao = async (b: BanThietKe, lk: string) => (await chay(b)).bao.filter((x) => x.lk === lk).map((x) => `${x.muc}: ${x.tieuDe}`);
  it('thiếu điện trở: qua công tắc, ampe kế, nhiều LED nối tiếp; có điện trở thì không báo', async () => {
    const r = await chay(ban([['P', 'pin-9v'], ['S', 'cong-tac', { trangThai: 'dong' }], ['A', 'ampe-ke'], ['X', 'led'], ['Y', 'led']], 'P.duong S.1', 'S.2 A.duong', 'A.am X.duong', 'X.am Y.duong', 'Y.am P.am'));
    expect(tieuDe(r)).toEqual(expect.arrayContaining(['X thiếu điện trở bảo vệ', 'Y thiếu điện trở bảo vệ'])); expect(r.bao[0].chiTiet).toContain('390 Ω'); // (9 − 1,95 × 2) ÷ 15 mA = 340 Ω
    expect(tieuDe(await chay(LED1(100)))).toEqual(['R bị quá tải', 'D có nguy cơ cháy']);
    // LED khác mắc song song không được tính là đường không có điện trở
    const ss = await chay(ban([['P', 'pin-9v'], ['R', 'dien-tro', { giaTri: 100, congSuat: '5' }], ['X', 'led'], ['Y', 'led']], 'P.duong R.1', 'R.2 X.duong', 'R.2 Y.duong', 'X.am P.am', 'Y.am P.am')); expect(tieuDe(ss)).toEqual(['X có nguy cơ cháy', 'Y có nguy cơ cháy']);
  });
  it('LED thiếu điện trở nối vào chân 5V của Arduino', async () => expect(await bao(ban([['U', 'arduino-uno'], ['D', 'led']], 'U.5V D.duong', 'D.am U.GND1'), 'D')).toEqual(['loi: D thiếu điện trở bảo vệ']));
  it('hai LED ngược chiều nhau cùng chỗ là cố ý, chỉ nhắc nhẹ', async () => expect(await bao(ban([['P', 'pin-9v'], ['R', 'dien-tro', { giaTri: 470 }], ['X', 'led'], ['Y', 'led']], 'P.duong R.1', 'R.2 X.duong', 'X.am P.am', 'R.2 Y.am', 'Y.duong P.am'), 'Y')).toEqual(['canh-bao: Y đang được đấu ngược cực']));
  it('hở một nhánh trong khi nhánh khác vẫn chạy', async () => { const m = LED1(470); m.linhKien.push({ ...m.linhKien[1], id: 'Q', ten: 'Q' }); m.day.push({ id: 'q', tu: ['P', 'duong'], den: ['Q', '1'], mau: '#000000' }); expect(await bao(m, 'Q')).toEqual(['canh-bao: Q đang hở một đầu']); });
  it('hai chân cắm cùng một cột breadboard, nút nhấn nối nhầm hai chân thông nhau', async () => {
    expect(await bao(ban([['P', 'pin-9v'], ['B', 'breadboard'], ['R', 'dien-tro'], ['D', 'led']], 'P.duong B.a1', 'R.1 B.b1', 'R.2 B.c1', 'D.duong B.d1', 'D.am P.am'), 'R')).toEqual(['canh-bao: R nối sai vị trí']);
    expect(await bao(ban([['P', 'pin-9v'], ['N', 'nut-nhan'], ['R', 'dien-tro', { giaTri: 470 }], ['D', 'led']], 'P.duong N.1t', 'N.1p R.1', 'R.2 D.duong', 'D.am P.am'), 'N')).toContain('canh-bao: N nối sai vị trí');
  });
  it('công tắc đang ngắt: nói rõ ngắt ở đâu, không coi là lỗi', async () => { const r = await chay(BAI_MAU.find((b) => b.ten.includes('Công tắc'))!.tao()); expect(r.bao).toHaveLength(1); expect(r.bao[0].muc).toBe('goi-y'); expect(r.bao[0].chiTiet).toContain('ngắt ở CT1'); });
  it('vôn kế, ampe kế: đo đúng, không làm đổi mạch, mắc sai thì báo', async () => {
    const r = await chay(BAI_MAU.find((b) => b.ten.includes('vôn kế'))!.tao()); gan(r.lk.v1.u, r.lk.led1.u); gan(r.lk.a1.i, r.lk.led1.i); expect(r.bao).toEqual([]);
    gan(r.lk.led1.i, (await chay(LED1(470))).lk.D.i, 0.002);
    expect(await bao(ban([['P', 'pin-9v'], ['V', 'von-ke'], ['R', 'dien-tro'], ['D', 'led']], 'P.duong V.duong', 'V.am R.1', 'R.2 D.duong', 'D.am P.am'), 'V')).toEqual(['canh-bao: V đang mắc nối tiếp']);
    expect(await bao(ban([['P', 'nguon-12v'], ['A', 'ampe-ke']], 'P.duong A.duong', 'A.am P.am'), 'A')).toEqual(['loi: A đang làm ngắn mạch']);
    const v = await chay(ban([['P', 'pin-9v'], ['V', 'von-ke']], 'P.duong V.am', 'P.am V.duong')); gan(v.lk.V.u, -9); expect(v.bao).toEqual([]);
  });
});

describe('Điện trở trong bảng số đo', () => it('điện trở lấy giá trị ghi, món khác lấy U chia I, nguồn thì không', () => {
  expect(dienTro('dien-tro', { giaTri: 4700 }, { u: 0, i: 0 })).toBe('4,7 kΩ'); expect(dienTro('led', {}, { u: 2, i: 0.01 })).toBe('200 Ω');
  expect(dienTro('pin-9v', {}, { u: 9, i: 0.01 })).toBe('–'); expect(dienTro('led', {}, { u: 2, i: 0 })).toBe('–');
}));

describe('Nguồn điện, cầu chì, cảm biến chuyển động', () => {
  it.each([['pin-1v5', 1.5], ['pin-3v7', 3.7], ['nguon-5v', 5], ['nguon-12v', 12], ['bo-doi-nguon', 12]])('%s cấp đúng điện áp', async (loai, v) => {
    const r = await chay(ban([['P', loai], ['R', 'dien-tro', { giaTri: 1000 }]], 'P.duong R.1', 'R.2 P.am'));
    gan(r.lk.R.u, v); gan(r.lk.P.i, v / 1000); expect(r.bao).toEqual([]);
    expect(tieuDe(await chay(ban([['P', loai]], 'P.duong P.am')))).toContain('P bị ngắn mạch');
  });
  it('hai viên 1,5 V nối tiếp làm LED đỏ sáng, một viên thì không đủ', async () => {
    const hai = await chay(ban([['A', 'pin-1v5'], ['B', 'pin-1v5'], ['R', 'dien-tro', { giaTri: 68 }], ['D', 'led']], 'A.duong B.am', 'B.duong R.1', 'R.2 D.duong', 'D.am A.am'));
    expect(hai.lk.D.i).toBeGreaterThan(0.01); gan(hai.lk.R.u + hai.lk.D.u, 3); expect(hai.bao).toEqual([]);
    const mot = await chay(ban([['A', 'pin-1v5'], ['R', 'dien-tro'], ['D', 'led']], 'A.duong R.1', 'R.2 D.duong', 'D.am A.am'));
    expect(mot.lk.D.i).toBeLessThan(5e-4); expect(tieuDe(mot, 'goi-y')).toEqual(['D chưa đủ điện để sáng']);
  });
  const oa = (u: number, r: number, dienAp = '5') => ban([['P', 'nguon-dc', { dienAp: u }], ['O', 'on-ap', { dienAp }], ['R', 'dien-tro', { giaTri: r, congSuat: '5' }]], 'P.duong O.vao', 'P.am O.gnd', 'O.ra R.1', 'R.2 O.gnd');
  it('ổn áp: ra đúng mức, dòng vào bằng dòng ra cộng phần tự dùng', async () => {
    const r = await chay(oa(9, 100)); gan(r.lk.R.u, 5); gan(r.lk.O.i, 0.05); gan(r.lk.P.i, 0.05 + 9 / 2000); expect(r.bao).toEqual([]);
    gan((await chay(oa(5, 1000, '3.3'))).lk.R.u, 3.3);
  });
  it('ổn áp: thiếu áp, quá áp, quá nóng, quá dòng, nối ngược, không có điện vào', async () => {
    const thap = await chay(oa(6, 1000)); gan(thap.lk.R.u, 4); expect(tieuDe(thap, 'canh-bao')).toContain('O chưa đủ điện áp vào');
    expect(tieuDe(await chay(oa(20, 1000, '3.3')))).toContain('O nhận điện áp vào quá cao');
    expect(tieuDe(await chay(oa(12, 10)), 'canh-bao')).toContain('O sẽ rất nóng');
    expect(tieuDe(await chay(oa(9, 3)))).toContain('O bị quá dòng');
    const nguoc = oa(9, 1000); nguoc.day[0].tu[1] = 'am'; nguoc.day[1].tu[1] = 'duong';
    const n = await chay(nguoc); expect(tieuDe(n)).toContain('O bị nối ngược nguồn'); expect(Math.abs(n.lk.R.u)).toBeLessThan(0.01);
    expect(Math.abs((await chay(oa(0, 1000))).lk.R.u)).toBeLessThan(0.01);
  });
  it('ổn áp vẫn đúng khi GND của nó không phải điểm chuẩn', async () => {
    const r = await chay(ban([['A', 'nguon-dc', { dienAp: 5 }], ['B', 'nguon-dc', { dienAp: 9 }], ['O', 'on-ap'], ['R', 'dien-tro', { giaTri: 100 }]], 'A.duong B.am', 'B.duong O.vao', 'B.am O.gnd', 'O.ra R.1', 'R.2 O.gnd'));
    gan(r.lk.R.u, 5); gan(r.lk.B.i, 0.0545); expect(Math.abs(r.lk.A.i)).toBeLessThan(1e-6);
  });
  const cc = (r: number, them = {}) => ban([['P', 'nguon-dc', { dienAp: 12, dongMax: 10 }], ['F', 'cau-chi', them], ['R', 'dien-tro', { giaTri: r, congSuat: '5' }]], 'P.duong F.1', 'F.2 R.1', 'R.2 P.am');
  it('cầu chì: đủ tải thì giữ, hơi quá thì cảnh báo, quá nhiều thì đứt và mạch hết dòng', async () => {
    const on = await chay(cc(100)); gan(on.lk.R.i, 0.12); expect(on.bat.F).toBe(false); expect(on.bao).toEqual([]);
    const hoi = await chay(cc(20, { dongMax: 0.5 })); expect(hoi.bat.F).toBe(false); expect(tieuDe(hoi, 'canh-bao')).toContain('F đang quá tải');
    const dut = await chay(cc(2)); expect(dut.bat.F).toBe(true); expect(dut.lk.R.i).toBeLessThan(1e-5); expect(tieuDe(dut)).toEqual(['F đã đứt']);
    expect((await chay(cc(100), {}, dut.nho)).bat.F).toBe(true); expect((await chay(cc(100, { trangThai: 'dut' }))).lk.R.i).toBeLessThan(1e-5);
  });
  it('cầu chì cứu mạch khi ngắn mạch', async () => expect(tieuDe(await chay(ban([['P', 'nguon-12v'], ['F', 'cau-chi']], 'P.duong F.1', 'F.2 P.am')))).toEqual(['F đã đứt']));
  it('PIR: có người thì OUT lên 3,3 V, thiếu điện thì không', async () => {
    const ra = { 'S/ra': true }, m = (chuyenDong: string, chan = '5V') => ban([['U', 'arduino-uno'], ['S', 'cam-bien-chuyen-dong', { chuyenDong }]], `U.${chan} S.vcc`, 'U.GND1 S.gnd', 'S.out U.D2');
    gan((await chay(m('co'), {}, ra)).ap['U/D2'], 3.3); expect((await chay(m('khong'))).ap['U/D2']).toBeLessThan(0.01);
    const tai = await chay(ban([['P', 'nguon-5v'], ['S', 'cam-bien-chuyen-dong', { chuyenDong: 'co' }], ['R', 'dien-tro', { giaTri: 1000 }]], 'P.duong S.vcc', 'P.am S.gnd', 'S.out R.1', 'R.2 P.am'), {}, ra);
    gan(tai.lk.R.i, 0.00165); gan(tai.lk.P.i, 0.00165 + 5 / 77_000); // dòng ra lấy từ chính nguồn cấp
    const yeu = await chay(m('co', '3V3'), {}, ra); expect(yeu.ap['U/D2']).toBeLessThan(0.01); expect(tieuDe(yeu, 'canh-bao')).toContain('S chưa đủ điện để hoạt động');
  });
});

it('mọi linh kiện cùng lúc vẫn tính được, đủ nhanh', async () => {
  const b = ban(DANH_MUC.map((l) => [l.loai, l.loai] as LK));
  // Lấy số giữa của 20 lần đo, để một lần máy bận việc khác không làm sai kết quả
  const lau: number[] = []; for (let i = 0; i < 20; i++) { const t = performance.now(); await chay(b); lau.push(performance.now() - t); }
  expect(lau.sort((x, y) => x - y)[10]).toBeLessThan(50);
});
