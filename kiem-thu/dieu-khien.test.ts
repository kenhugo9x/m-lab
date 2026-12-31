import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { BAI_MAU } from '../src/khoi-lenh/bai-mau';
import type { BanThietKe } from '../src/kieu';
import { docTep as docTepDien, nangCap, xuatTep as xuatTepDien } from '../src/luu-tru/tep';
import { ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { apDung, chuanHoaDk, chupTuThe, dichTuThe, DK_TRONG, dsKhop, giayNhoNhat, tenMoi, thieuKhop, xetChuoi } from '../src/robot/dieu-khien';
import { DongTac } from '../src/robot/dong-tac';
import { khopCanGhep, xetDangChay, xetGhep } from '../src/robot/ghep';
import type { DieuKhien, Mon, V3 } from '../src/robot/kieu';
import { LaiTheoMach } from '../src/robot/lai-theo-mach';
import { gan, theGioi, xoa } from '../src/robot/lap-rap';
import { docTep, xuatTep } from '../src/robot/luu';
import { canhTay, dungCanhTay } from '../src/robot/mau';
import { MAU_DU } from '../src/robot/mau-day-du';
import { moTuGoc, timCham } from '../src/robot/va-cham';
import { huongXe } from '../src/robot/xe';
import { BAN, soBuocXet, VAT_TRONG, XetDong } from '../src/robot/xet-dong';
import { MayChay } from '../src/tinh-toan/chay';
import { moNgspice } from '../src/tinh-toan/dong-co-tinh';
import type { BoTinh } from '../src/tinh-toan/mach';
import { buocServo, LOAI_SERVO, tocDoServo } from '../src/tinh-toan/servo';

let tinh: BoTinh;
beforeAll(async () => {
  vi.stubGlobal('fetch', async () => new Response(await readFile('src/tinh-toan/ngspice/ngspice.wasm'), { headers: { 'content-type': 'application/wasm' } }));
  tinh = await moNgspice('http://m-lab/ngspice.wasm');
}, 30_000);
const lay = (ds: Mon[], loai: string, i = 0) => ds.filter((m) => m.loai === loai)[i];
const hop = (p: V3, kt = {}): Mon => ({ id: 'H', loai: 'hop-gap', ten: 'HG1', kt: { ...ktMacDinh(timLoai('hop-gap')!), ...kt }, p, q: [0, 0, 0, 1] });
const chayHet = (d: DongTac, giay = 0.0167, xem?: () => void) => { for (let i = 0; i < 20_000 && d.viec === 'chay'; i++) { d.buoc(giay); xem?.(); } return d; };
const { mon: TAY, dk: DK } = dungCanhTay(4), KHOP = dsKhop(TAY);

describe('Tư thế', () => {
  it('ba tư thế mẫu; lưu ra tệp rồi mở lại đúng từng góc', () => {
    expect(DK.tuThe.map((t) => t.ten)).toEqual(['Nghỉ', 'Với tới', 'Thu tay']);
    const lai = docTep(xuatTep('Tay', TAY, DK)); expect(lai.mon).toEqual(TAY); expect(lai.dk).toEqual(DK);
    for (const t of lai.dk.tuThe) { const g = apDung(lai.mon, dichTuThe(dsKhop(lai.mon), t)); for (const k of dsKhop(g)) expect(k.gt).toBeCloseTo(t.goc[k.id], 6); }
  });
  it('kéo thử không đổi bài và không đổi tư thế đã lưu', () => {
    const cu = JSON.stringify([TAY, DK]), k = KHOP[1], thu = apDung(TAY, { [k.id]: 33 }); expect(dsKhop(thu)[1].gt).toBe(33); expect(chupTuThe(KHOP, { [k.id]: 33 })[k.id]).toBe(33); expect(JSON.stringify([TAY, DK])).toBe(cu);
    expect(dsKhop(apDung(TAY, { [k.id]: 999 }))[1].gt).toBe(180); expect(apDung(TAY, {})).toBe(TAY);
  });
  it('xóa một servo: tư thế vẫn dùng được cho các khớp còn lại, robot mở lại bình thường', () => {
    const boDi = lay(TAY, 'servo-mg90s'), con = xoa(TAY, new Set([boDi.id])), ds = dsKhop(con), t = DK.tuThe[1]; expect(ds.some((k) => k.id === boDi.id)).toBe(false); expect(thieuKhop(ds, t).thua).toBe(1);
    const g = dichTuThe(ds, t); expect(Object.keys(g).sort()).toEqual(ds.map((k) => k.id).sort()); expect(chayHet(new DongTac(new XetDong(con), {}, VAT_TRONG, [{ tuThe: t.id, giay: 1 }], DK.tuThe)).viec).toMatch(/xong|va-cham/);
    const lai = docTep(xuatTep('a', con, DK)); expect(lai.dk.tuThe).toEqual(DK.tuThe); expect(lai.mon.length).toBe(TAY.length - 1);
  });
  it('tên trùng thì tự thêm số; dữ liệu điều khiển hỏng thì về trống, robot không hỏng theo', () => {
    expect(tenMoi('Nghỉ', DK.tuThe)).toBe('Nghỉ 2'); expect(chuanHoaDk(undefined)).toEqual(DK_TRONG); expect(chuanHoaDk({ tuThe: 'x', chuoi: [{ giay: 1 }, { tuThe: 'a', giay: NaN }], ghep: 5, tenKhop: [1] })).toEqual({ ...DK_TRONG, chuoi: [{ tuThe: 'a', giay: 1 }] });
  });
  it('khớp đi dần từ góc hiện tại theo tốc độ servo, không nhảy về 0', () => {
    const d = new DongTac(new XetDong(TAY), {}, VAT_TRONG, [{ tuThe: 'mau-2', giay: 0 }], DK.tuThe), k = KHOP[1]; let cu = k.gt, giay = 0; expect(cu).toBe(90);
    chayHet(d, 0.02, () => { const v = d.goc[k.id]; expect(v).toBeGreaterThanOrEqual(cu - 1e-9); expect(v - cu).toBeLessThanOrEqual(k.tocDo * 0.02 + 1e-6); cu = v; giay += 0.02; }); expect(d.viec).toBe('xong'); expect(cu).toBe(170); expect(giay).toBeGreaterThan(80 / k.tocDo - 0.001);
  });
});

describe('Chuỗi động tác', () => {
  it('chạy đúng thứ tự, đúng thời gian, tới đúng góc; lặp lại thì về bước đầu', () => {
    const d = new DongTac(new XetDong(TAY), {}, VAT_TRONG, DK.chuoi, DK.tuThe), qua: string[] = [], toi: number[] = []; let n = 0; const k = KHOP[1];
    chayHet(d, 0.02, () => { n++; if (qua[qua.length - 1] !== d.ten) qua.push(d.ten); toi.push(d.goc[k.id]); }); expect(d.viec).toBe('xong'); expect(qua).toEqual(['Với tới', 'Thu tay', 'Nghỉ']); expect(n * 0.02).toBeCloseTo(4.5, 0); expect(Math.max(...toi)).toBe(170); expect(Math.min(...toi)).toBe(75); expect(d.goc[k.id]).toBe(90);
    const l = new DongTac(new XetDong(TAY), {}, VAT_TRONG, DK.chuoi, DK.tuThe, true); for (let i = 0; i < 480; i++) l.buoc(0.02); expect(l.viec).toBe('chay'); l.dung(); expect(l.viec).toBe('dung');
  });
  it('tạm dừng giữ nguyên góc, tiếp tục đi từ chỗ đó; dừng khẩn cấp thì mọi khớp đứng ngay', () => {
    const d = new DongTac(new XetDong(TAY), {}, VAT_TRONG, DK.chuoi, DK.tuThe); for (let i = 0; i < 37; i++) d.buoc(0.02); d.tamDung(); const g = { ...d.goc }; for (let i = 0; i < 100; i++) d.buoc(0.05); expect(d.goc).toEqual(g);
    d.tiepTuc(); d.buoc(0.02); for (const k of KHOP) expect(Math.abs(d.goc[k.id] - g[k.id])).toBeLessThanOrEqual(k.tocDo * 0.02 + 1e-6); expect(d.goc).not.toEqual(g);
    const h = { ...d.goc }; d.dung(); d.buoc(1); d.tiepTuc(); d.buoc(1); expect(d.goc).toEqual(h); expect(d.viec).toBe('dung');
  });
  it('thời gian quá ngắn: báo thời gian tối thiểu và khớp nào chậm nhất', () => {
    const ds = dsKhop(TAY, DK.tenKhop), x = xetChuoi(ds, DK.tuThe, [{ tuThe: 'mau-1', giay: 1 }, { tuThe: 'mau-2', giay: 0.1 }, { tuThe: 'mau-3', giay: 1 }], false); expect(x[0]).toEqual({}); expect(x[1]).toEqual({ can: 0.3, loi: 'Quá nhanh: Vai cần ít nhất 0,3 giây.' }); expect(x[2]).toEqual({});
    // 80 độ với servo 0,17 giây cho 60 độ là 0,227 giây
    expect(giayNhoNhat(ds, DK.tuThe[0].goc, DK.tuThe[1].goc)).toMatchObject({ giay: 0.3, khop: { ten: 'Vai' } }); expect(xetChuoi(ds, DK.tuThe, [{ tuThe: 'mất', giay: 1 }], false)[0].loi).toContain('đã bị xóa');
    expect(xetChuoi(ds, DK.tuThe, [{ tuThe: 'mau-1', giay: 0.1 }, { tuThe: 'mau-2', giay: 2 }], true)[0].can).toBe(0.3);
  });
  it('va chạm giữa đường: chậm lại, dừng trước chỗ vướng, nói đúng bước và đúng món', () => {
    const vat = hop([120, 95, 0], { dai: 60, rong: 60, cao: 100 }), mon = [...TAY, vat], tt = [{ id: 'a', ten: 'Nghỉ', goc: DK.tuThe[0].goc }, { id: 'b', ten: 'Gập xuống', goc: { ...DK.tuThe[0].goc, [KHOP[1].id]: 178 } }], x = new XetDong(mon);
    const d = new DongTac(x, {}, VAT_TRONG, [{ tuThe: 'a', giay: 0.5 }, { tuThe: 'b', giay: 2 }], tt); let cham = false; chayHet(d, 0.0167, () => { cham ||= d.chamLai; }); expect(d.viec).toBe('va-cham'); expect(cham).toBe(true); expect(d.i).toBe(1); expect(d.ten).toBe('Gập xuống');
    expect(d.cham.some((c) => c.a === 'H' || c.b === 'H')).toBe(true); expect(d.goc[KHOP[1].id]).toBeLessThan(178); expect(new XetDong(mon).cham(d.goc, d.vat)).toEqual([]); expect(new XetDong(mon).cham({ ...d.goc, [KHOP[1].id]: d.goc[KHOP[1].id] + 6 }, d.vat).length).toBeGreaterThan(0);
    const b = new DongTac(new XetDong(canhTay()), {}, VAT_TRONG, [{ tuThe: 'x', giay: 1 }], [{ id: 'x', ten: 'x', goc: { [dsKhop(canhTay())[1].id]: 180 } }]); chayHet(b); expect(b.viec).toBe('va-cham'); expect(b.cham[0].b).toBe(BAN);
  });
  it('xét va chạm ít nhất mỗi 3 độ, khung hình thưa cũng không nhảy qua vật cản', () => {
    expect(soBuocXet(KHOP, {}, { [KHOP[1].id]: 100 })).toBe(4); expect(soBuocXet(KHOP, {}, { [KHOP[1].id]: 93 })).toBe(1);
    const mon = [...TAY, hop([120, 95, 0], { dai: 60, rong: 60, cao: 100 })], tt = [{ id: 'b', ten: 'b', goc: { [KHOP[1].id]: 178 } }], dung = [0.004, 0.0167, 0.1].map((g) => { const d = chayHet(new DongTac(new XetDong(mon), {}, VAT_TRONG, [{ tuThe: 'b', giay: 0.3 }], tt), g); expect(d.viec).toBe('va-cham'); return d.goc[KHOP[1].id]; }); expect(Math.max(...dung) - Math.min(...dung)).toBeLessThan(0.01);
  });
  it('khung xương tính nhanh cho cùng kết quả với phép tính đầy đủ', () => {
    for (const mon of [TAY, dungCanhTay(6).mon, canhTay()]) { const goc = Object.fromEntries(dsKhop(mon).map((k, i) => [k.id, k.kieu === 'gap' ? 11 : 40 + i * 23])), a = new XetDong(mon).theGioi(goc), b = theGioi(apDung(mon, goc)); for (const m of mon) a.get(m.id)!.elements.forEach((x, i) => expect(x).toBeCloseTo(b.get(m.id)!.elements[i], 6)); }
  });
});

describe('Cánh tay 2 đến 6 khớp', () => {
  it.each([2, 3, 4, 5, 6])('%i khớp: đủ bộ phận, mỗi khớp một servo, bắt đủ ốc, không vướng ở ba tư thế và trên đường đi', (n) => {
    const { mon, dk } = dungCanhTay(n), ds = dsKhop(mon, dk.tenKhop), xoay = ds.filter((k) => k.kieu === 'xoay'), kep = ds.filter((k) => k.kieu === 'gap'); expect(xoay.length).toBe(n); expect(kep.length).toBe(1); expect(new Set(ds.map((k) => k.dongCo!.id)).size).toBe(n + 1); expect(ds.every((k) => k.dongCo!.loai.startsWith('servo-'))).toBe(true);
    expect(mon.some((m) => m.ten === 'Đế')).toBe(true); expect(ds.map((k) => k.ten).slice(0, 2)).toEqual(['Eo', 'Vai']); expect(ds.map((k) => k.ten)).toContain('Tay gắp'); if (n > 2) expect(ds.map((k) => k.ten)).toContain('Khuỷu'); if (n > 3) expect(ds.some((k) => /cổ tay/i.test(k.ten))).toBe(true);
    expect(mon.filter((m) => !m.gan).length).toBe(1); expect(mon.filter((m) => m.loai === 'bu-long').length).toBe(mon.filter((m) => m.loai === 'dai-oc').length); expect(docTep(xuatTep('t', mon, dk))).toEqual({ ten: 't', mon, dk });
    for (const t of dk.tuThe) expect(timCham(apDung(mon, t.goc)), t.ten).toEqual([]);
    const vong = ['mau-2', 'mau-3', 'mau-1', 'mau-3', 'mau-2', 'mau-1'].map((t) => ({ tuThe: t, giay: 1 })); expect(chayHet(new DongTac(new XetDong(mon), {}, VAT_TRONG, vong, dk.tuThe), 0.033).viec).toBe('xong'); expect(xetChuoi(ds, dk.tuThe, dk.chuoi, true).some((x) => x.loi)).toBe(false);
  });
});

describe('Hộp để gắp', () => {
  const tg = () => { let m = canhTay(); const t = lay(m, 'tay-gap'); m = [{ ...t, gan: undefined, p: [0, 0, 5], q: [0, 0, 0, 1], kt: { ...t.kt, mo: 36 } } as Mon]; return m; };
  it('hai ngón khép tới hai bên thì giữ hộp, hộp lệch thì được đẩy vào giữa; mở ra thì hộp ở nguyên chỗ', () => {
    const [t] = tg(), mon = [t, hop([35, 5, 8], { rong: 20, dai: 20, cao: 16 })], x = new XetDong(mon); let r = { goc: {} as Record<string, number>, vat: VAT_TRONG }; const di = (mo: number) => { r = x.gap({ [t.id]: mo }, r.vat); };
    di(34); expect(r.vat.cho.H).toBeUndefined(); expect(r.vat.kep).toEqual({}); di(26); expect(r.vat.cho.H.p[1]).toBeCloseTo(3); di(12); expect(r.goc[t.id]).toBe(20); expect(Object.keys(r.vat.kep)).toEqual(['H']); expect(r.vat.cho.H.p[1]).toBeCloseTo(0);
    di(25); expect(r.vat.kep).toEqual({}); expect(r.vat.cho.H.p[1]).toBeCloseTo(0); const p = r.vat.cho.H.p; di(36); expect(r.vat.cho.H.p).toEqual(p);
  });
  it('hộp to hơn tay mở, nằm ngoài ngón hoặc xoay chéo thì không gắp được', () => {
    const [t] = tg(); for (const h of [hop([35, 0, 8], { rong: 45 }), hop([90, 0, 8]), { ...hop([35, 0, 8]), q: [0, 0, Math.sin(0.4), Math.cos(0.4)] as Mon['q'] }]) expect(new XetDong([t, h]).gap({ [t.id]: 1 }, VAT_TRONG).vat.kep).toEqual({});
  });
});

describe('Loại servo', () => {
  it('tốc độ theo loại, sửa được theo servo thật; SG90 và bài cũ giữ đúng tốc độ trước đây', () => {
    expect(tocDoServo(4.8)).toBeCloseTo(600); expect(tocDoServo(6)).toBeCloseTo(666.7, 0); expect(tocDoServo(4.8, undefined)).toBeCloseTo(600); expect(tocDoServo(4.8, 'mg90s')).toBeCloseTo(600); expect(tocDoServo(4.8, 'mg996r')).toBeCloseTo(60 / 0.17); expect(tocDoServo(4.8, 'mg996r', 0.34)).toBeCloseTo(60 / 0.34); expect(buocServo(0, 180, 4.8, 0.1, 'mg996r')).toBeCloseTo(35.3, 1);
    const cu = BAI_MAU.find((b) => b.ten.includes('Servo'))!.tao(), bo = { ...cu, linhKien: cu.linhKien.map((l) => (l.loai === 'servo' ? { ...l, thongSo: {} } : l)) }; expect(nangCap(bo).linhKien.find((l) => l.loai === 'servo')!.thongSo).toEqual({ loaiServo: 'sg90', tocDo: 0.1 }); expect(LOAI_SERVO.mg996r.giay).toBe(0.17);
  });
  it('MG996R lấy điện từ chân 5V của bo thì cảnh báo; nguồn riêng thì không', async () => {
    const cu = BAI_MAU.find((b) => b.ten.includes('Servo'))!.tao(), m = new MayChay({ ...cu, linhKien: cu.linhKien.map((l) => (l.loai === 'servo' ? { ...l, thongSo: { loaiServo: 'mg996r', tocDo: 0.17 } } : l)) }, tinh); for (let i = 0; i < 10; i++) await m.buoc(20); expect(m.bao.map((b) => b.tieuDe).join()).toContain('không nên lấy điện từ bo mạch');
    const r = new MayChay(MAU_DU[0].tao().mach.ban, tinh); for (let i = 0; i < 40; i++) await r.buoc(20); expect(r.bao).toEqual([]);
  });
});

describe('Ghép với mạch', () => {
  const tay = () => { const x = MAU_DU[0].tao(); x.dk = { ...x.dk, ghep: { ...x.dk.ghep!, bai: 'b', tenBai: 'Mạch' } }; return x; }, chu = (mon: Mon[], dk: DieuKhien, b: BanThietKe | null) => xetGhep(mon, dk, b).filter((s) => s.muc === 'loi').map((s) => s.chu).join('\n');
  const boDay = (b: BanThietKe, lk: string, c: string) => ({ ...b, day: b.day.filter((d) => !(d.den[0] === lk && d.den[1] === c)) });
  it('mẫu ghép đúng thì không báo gì; chưa ghép, ghép trùng, xóa servo, mất bài mạch, khác loại đều báo', () => {
    const { mon, dk, mach } = tay(), khop = khopCanGhep(mon, dk.tenKhop), g = dk.ghep!; expect(khop.length).toBe(5); expect(xetGhep(mon, dk, mach.ban)).toEqual([]);
    expect(chu(mon, { ...dk, ghep: undefined }, null)).toContain('Chưa chọn bài mạch'); expect(chu(mon, dk, null)).toContain('Mất kết nối: bài mạch “Mạch”'); expect(chu(mon, { ...dk, ghep: { ...g, noi: {} } }, mach.ban)).toContain('Chưa ghép động cơ nào');
    const { [khop[0].id]: _, ...thieu } = g.noi; expect(xetGhep(mon, { ...dk, ghep: { ...g, noi: thieu } }, mach.ban)).toEqual([{ muc: 'canh-bao', chu: 'Eo: chưa ghép, khớp này sẽ đứng yên.', khop: khop[0].id }]);
    expect(chu(mon, { ...dk, ghep: { ...g, noi: { ...g.noi, [khop[0].id]: g.noi[khop[1].id] } } }, mach.ban)).toContain('Eo và Vai cùng ghép với SV2'); expect(chu(mon, dk, { ...mach.ban, linhKien: mach.ban.linhKien.filter((l) => l.id !== 'sv3'), day: mach.ban.day.filter((d) => d.den[0] !== 'sv3') })).toBe('Khuỷu: SV3 đã bị xóa khỏi bài mạch.');
    const khac = xetGhep(mon, dk, { ...mach.ban, linhKien: mach.ban.linhKien.map((l) => (l.id === 'sv1' ? { ...l, thongSo: { loaiServo: 'sg90', tocDo: 0.1 } } : l)) }); expect(khac).toHaveLength(1); expect(khac[0]).toMatchObject({ muc: 'canh-bao' }); expect(khac[0].chu).toContain('khác loại: trên robot là MG996R, trong mạch SV1 là SG90');
  });
  it('thiếu nguồn, thiếu GND, thiếu GND chung, thiếu dây lệnh, sai chân đều báo và không cho chạy', () => {
    const { mon, dk, mach: { ban } } = tay(); expect(chu(mon, dk, boDay(ban, 'sv1', 'vcc'))).toContain('SV1: thiếu nguồn'); expect(chu(mon, dk, boDay(ban, 'sv1', 'gnd'))).toContain('SV1: thiếu GND, dây nâu'); expect(chu(mon, dk, boDay(ban, 'u1', 'GND2'))).toContain('SV1: thiếu GND chung'); expect(chu(mon, dk, boDay(ban, 'sv1', 'lenh'))).toContain('chưa nối dây lệnh');
    expect(chu(mon, dk, { ...ban, day: ban.day.map((d) => (d.den[0] === 'sv1' && d.den[1] === 'lenh' ? { ...d, tu: ['u1', '3V3'] as [string, string] } : d)) })).toContain('SV1: dây lệnh nối sai chân'); expect(chu(mon, dk, { ...ban, linhKien: ban.linhKien.map((l) => ({ ...l, chuongTrinh: undefined })) })).toContain('chưa có chương trình');
  });
  it('bảng ghép lưu trong bài robot, không đổi bài mạch; bài mạch vẫn mở riêng được', () => {
    const { mon, dk, mach } = tay(), cu = JSON.stringify(mach.ban); xetGhep(mon, dk, mach.ban); expect(JSON.stringify(mach.ban)).toBe(cu); expect(docTep(xuatTep('r', mon, dk)).dk.ghep).toEqual(dk.ghep); expect(xuatTep('r', mon, dk)).not.toContain('Servo.h'); const m = docTepDien(xuatTepDien(mach.ten, mach.ban)); expect(m.ban.linhKien.length).toBe(mach.ban.linhKien.length);
  });
});

describe('Chạy chương trình', () => {
  const chay = async (i: number, sua: (b: BanThietKe) => BanThietKe = (b) => b, giay = 3, suaMon: (m: Mon[]) => Mon[] = (m) => m, xem?: (l: LaiTheoMach, m: MayChay) => void) => {
    const { mon, dk, mach } = MAU_DU[i].tao(), ds = suaMon(mon), l = new LaiTheoMach(ds, { ...dk, ghep: { ...dk.ghep!, bai: 'b' } }, {}, VAT_TRONG), m = new MayChay(sua(mach.ban), tinh), g = l.gocDau(); for (const id in g) m.servo[id] = { goc: g[id], viec: 'cho' };
    while (m.thoiGian < giay * 1000 && l.viec === 'chay') { const d = 16.7 * l.heSo; await m.buoc(d); l.nhip(m, d / 1000); xem?.(l, m); } return { l, m, mon: ds, dk };
  };
  it('cánh tay mẫu: khởi động từ góc đang đứng, gắp hộp, chuyển sang chỗ mới, thả ra', async () => {
    const dau: number[] = [], kep: boolean[] = []; const { l, mon } = await chay(0, undefined, 7, undefined, (x) => { if (dau.length < 20) dau.push(x.goc[KHOP[1].id] ?? 90); kep.push(!!x.vat.kep['hop-1']); });
    expect(l.viec).toBe('chay'); expect(l.soat).toEqual([]); for (const v of dau) expect(Math.abs(v - 90)).toBeLessThan(4); expect(kep.filter((k, i) => k !== kep[i - 1]).length).toBe(3); const h = mon.find((m) => m.id === 'hop-1')!, p = l.vat.cho['hop-1'].p; expect(Math.hypot(p[0] - h.p[0], p[1] - h.p[1])).toBeGreaterThan(80); expect(Math.abs(p[2])).toBeLessThan(0.5);
  }, 30_000);
  it('khớp có giới hạn hẹp hơn chương trình thì dừng ở giới hạn và báo', async () => {
    const { l, mon } = await chay(0, (b) => ({ ...b, linhKien: b.linhKien.map((x) => (x.id === 'u1' ? { ...x, chuongTrinh: { dung: 'ma' as const, ma: '#include <Servo.h>\nServo s;\nvoid setup() { s.write(30); s.attach(3); }\nvoid loop() {}' } } : x)) }), 1.4, (ds) => ds.filter((m) => m.loai !== 'hop-gap').map((m) => (m.gan?.khop.kieu === 'xoay' && m.gan.cha === KHOP[0].id ? { ...m, gan: { ...m.gan, khop: { ...m.gan.khop, min: 60 } } } : m)));
    expect(l.goc[dsKhop(mon)[0].id]).toBe(60); expect(l.han).toContain('Eo dừng ở giới hạn 60 độ, chương trình muốn tới 30');
  }, 20_000);
  it('chương trình lái vào vật cản thì robot dừng trước khi chạm', async () => {
    const { l } = await chay(0, undefined, 8, (ds) => [...ds, { ...hop([165, 50, 0], { dai: 40, rong: 20, cao: 120 }), id: 'can', ten: 'HG2' }]); expect(l.viec).toBe('va-cham'); expect(l.cham.some((c) => c.a === 'can' || c.b === 'can')).toBe(true);
  }, 30_000);
  it('mạch sai lúc chạy: mất GND chung, sai chân, nguồn yếu, mã lỗi thì robot đứng yên và nói lý do', async () => {
    const nhu = (f: (b: BanThietKe) => BanThietKe, giay = 2) => chay(0, f, giay), chu = (l: LaiTheoMach) => l.soat.filter((s) => s.muc === 'loi').map((s) => s.chu).join('\n');
    const a = await nhu((b) => ({ ...b, day: b.day.filter((d) => d.den[1] !== 'GND2') })); expect(a.l.viec).toBe('loi'); expect(chu(a.l)).toContain('không nhận được lệnh'); expect(Object.keys(a.l.goc)).toEqual([]);
    const s = await nhu((b) => ({ ...b, day: b.day.map((d) => (d.den[0] === 'sv1' && d.den[1] === 'lenh' ? { ...d, tu: ['u1', 'D4'] as [string, string] } : d)) }), 2.5); expect(s.l.viec).toBe('loi'); expect(chu(s.l)).toContain('SV1 nối sai chân: chương trình gửi lệnh ra chân D3');
    const n = await nhu((b) => ({ ...b, linhKien: b.linhKien.map((l) => (l.id === 'n1' ? { ...l, loai: 'nguon-dc', thongSo: { dienAp: 3.3, dongMax: 5 } } : l)) })); expect(n.l.viec).toBe('loi'); expect(chu(n.l)).toContain('SV1: thiếu nguồn. Servo chỉ nhận 3,'); expect(Object.keys(n.l.goc)).toEqual([]);
    const m = await nhu((b) => ({ ...b, linhKien: b.linhKien.map((l) => (l.id === 'u1' ? { ...l, chuongTrinh: { dung: 'ma' as const, ma: 'void setup() { sai }\nvoid loop() {}' } } : l)) })); expect(m.l.viec).toBe('loi'); expect(chu(m.l)).toContain('chương trình bị dừng');
    expect(xetDangChay(a.mon, a.dk, new MayChay(MAU_DU[0].tao().mach.ban, tinh))).toEqual([]);
  }, 40_000);
});

describe('Động cơ DC và xe hai bánh', () => {
  it('N20 quay theo vòng/phút; xe mẫu tiến, dừng, lùi, quay tại chỗ; đổi hai dây thì đổi chiều', async () => {
    const lai = async (sua: (b: BanThietKe) => BanThietKe) => { const { mon, dk, mach } = MAU_DU[1].tao(), l = new LaiTheoMach(mon, dk, {}, VAT_TRONG), m = new MayChay(sua(mach.ban), tinh), qua: string[] = [], rpm: number[] = []; while (m.thoiGian < 7500) { await m.buoc(16.7); l.nhip(m, 0.0167); const h = huongXe(mon, l.rpm); if (qua[qua.length - 1] !== h) { qua.push(h); rpm.push(Math.max(...Object.values(l.rpm).map(Math.abs))); } } expect(l.viec).toBe('chay'); expect(l.soat).toEqual([]); return { qua, rpm }; };
    const a = await lai((b) => b); expect(a.qua).toEqual(['', 'Xe tiến', '', 'Xe lùi', '', 'Xe quay tại chỗ sang trái', '']); expect(a.rpm[1]).toBeGreaterThan(270); expect(a.rpm[1]).toBeLessThan(310); expect(a.rpm[5]).toBeLessThan(a.rpm[1] * 0.85);
    const doi = await lai((b) => ({ ...b, day: b.day.map((d) => (d.den[0] === 'dc1' ? { ...d, den: ['dc1', d.den[1] === '1' ? '2' : '1'] as [string, string] } : d)) })); expect(doi.qua[1]).toBe('Xe quay tại chỗ sang trái');
  }, 40_000);
  it('một phút quay đúng số vòng ghi trên động cơ, chiều quay theo dấu', () => {
    const { mon } = MAU_DU[1].tao(), [a, b] = dsKhop(mon); expect(a.kieu).toBe('quay'); expect(a.tocDo).toBe(290 * 6); expect(huongXe(mon, { [a.id]: 100, [b.id]: -100 })).toBe('Xe tiến'); expect(huongXe(mon, { [a.id]: -100, [b.id]: 100 })).toBe('Xe lùi'); expect(huongXe(mon, { [a.id]: 100 })).toBe('Xe tiến, rẽ phải'); expect(huongXe(mon, {})).toBe('');
  });
  it('mức điện nửa thì quay nửa số vòng, và bài động cơ cũ có số vòng mặc định', () => {
    const cu: BanThietKe = { phienBan: 1, linhKien: [{ id: 'm', loai: 'dong-co-dc', ten: 'DC1', x: 0, y: 0, xoay: 0, thongSo: { dienAp: 6, dong: 200 } }], day: [] }; expect(nangCap(cu).linhKien[0].thongSo.rpm).toBe(290);
  });
});

describe('Bài robot lưu từ bản 0.4.3', () => {
  const cu = JSON.parse(readFileSync('kiem-thu/du-lieu/robot-0.4.3.json', 'utf8'));
  it('mở được, giữ nguyên từng món và từng góc, phần điều khiển trống', () => {
    for (const t of [cu.tay, cu.xe]) { const m = docTep(JSON.stringify(t)); expect(m.dk).toEqual(DK_TRONG); expect(m.mon.length).toBe(t.mon.length); m.mon.forEach((x, i) => { const { rpm: _, tiSo: __, ...kt } = x.kt; /* hai ô thêm về sau, bài cũ nhận số mặc định của hãng */ expect({ ...x, kt }).toEqual({ ...t.mon[i], q: x.q }); x.q.forEach((v, j) => expect(v).toBeCloseTo(t.mon[i].q[j], 5)); if (x.loai === 'dong-co-n20') expect([x.kt.rpm, x.kt.tiSo]).toEqual([290, 75.81]); }); }
    const g = dsKhop(docTep(JSON.stringify(cu.tay)).mon).map((k) => Math.round(k.gt * 10) / 10); expect(g).toEqual([61, 118, 140, Math.round(moTuGoc(90) * 10) / 10]);
  });
  it('bài cũ thêm được tư thế, lưu rồi mở lại đúng', () => {
    const m = docTep(JSON.stringify(cu.tay)), dk = { ...m.dk, tuThe: [{ id: 't', ten: 'Một', goc: chupTuThe(dsKhop(m.mon), {}) }] }, l = docTep(xuatTep('x', m.mon, dk)); expect(l.dk).toEqual(dk); expect(l.mon).toEqual(m.mon); expect(gan(m.mon, { mon: 'khong', diem: 'x' }, { mon: 'co', diem: 'y' })).toHaveProperty('loi');
  });
});
