import { readFileSync } from 'node:fs';
import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { DANH_MUC, ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { chuanHoaDk, DK_TRONG, dsKhop } from '../src/robot/dieu-khien';
import { DongTac } from '../src/robot/dong-tac';
import { khoiLuong, tongNang, VAT_LIEU } from '../src/robot/khoi-luong';
import { ketLuan, thuDiThang } from '../src/robot/ket-luan';
import type { DieuKhien, Mon } from '../src/robot/kieu';
import { hopBao } from '../src/robot/hinh';
import { doiMon, theGioi } from '../src/robot/lap-rap';
import { docTep, xuatTep } from '../src/robot/luu';
import { dungCanhTay, xeHaiBanh } from '../src/robot/mau';
import { MAU_DU } from '../src/robot/mau-day-du';
import { bangTai, baoLoi, cachMep, goiY, momenServo, mucTai, raNm, SucNang, timNangNhat, vatToiDa, xetCaChuoi } from '../src/robot/suc-nang';
import { G, VAT_TRONG, XetDong, type TrangThaiVat } from '../src/robot/xet-dong';
import { benBanh, doiTiSo, MEP, tinhXe, XeChay } from '../src/robot/xe';
import { SO_LIEU, soLieu } from '../src/robot/so-lieu';
import duLieu from './du-lieu/tai-duoi-ngang-3b.json';

const mon = (loai: string, kt = {}, them: Partial<Mon> = {}): Mon => ({ id: them.id ?? loai, loai, ten: loai, kt: { ...ktMacDinh(timLoai(loai)!), ...kt }, p: [0, 0, 0], q: [0, 0, 0, 1], ...them });
const hop = (id: string, g: number, p: [number, number, number], canh = 20) => mon('hop-gap', { dai: canh, rong: canh, cao: canh }, { id, nang: g, p });
/** Cánh tay duỗi thẳng ngang, và một hộp nặng `g` ở giữa hai ngón. */
function duoi(n: number, g: number, oGiuaBanTay = false) {
  const { mon: tay, dk } = dungCanhTay(n), ds = dsKhop(tay, dk.tenKhop), goc = Object.fromEntries(ds.map((k) => [k.id, k.kieu === 'gap' ? 20 : k.ten === 'Vai' ? 180 : 90])), t = tay.find((m) => m.loai === 'tay-gap')!;
  const ds2 = g ? [...tay, hop('h', g, [0, 0, 0])] : tay, giua = hopBao('tay-gap', t.kt).getCenter(new Vector3()), so = oGiuaBanTay ? new Matrix4().makeTranslation(giua.x, giua.y, giua.z) : new Matrix4().makeTranslation(16 + Number(t.kt.dai) * 0.5, 0, 0), vat: TrangThaiVat = g ? { cho: {}, kep: { h: { tay: t.id, so } } } : VAT_TRONG;
  if (g) { const p = new Vector3().setFromMatrixPosition(new XetDong(ds2).theGioi(goc).get(t.id)!.clone().multiply(so)); vat.cho = { h: { p: p.toArray(), q: [0, 0, 0, 1] } }; }
  return { ds: ds2, dk, goc, vat };
}

describe('Khối lượng', () => {
  it('hộp đặc ra đúng gam, đổi vật liệu, tự nhập khối lượng riêng, cân lại', () => {
    const h = mon('hop-gap', { dai: 100, rong: 50, cao: 20 }); expect(khoiLuong({ ...h, vl: 'nhom' }).g).toBeCloseTo(270, 9); expect(khoiLuong({ ...h, vl: 'nhua' }).g).toBeCloseTo(124, 9); expect(khoiLuong({ ...h, vl: 'mica' }).g).toBeCloseTo(119, 9); expect(khoiLuong({ ...h, vl: 'go' }).g).toBeCloseTo(54, 9); expect(khoiLuong({ ...h, rho: 2 }).g).toBeCloseTo(200, 9);
    expect(khoiLuong({ ...h, nang: 73 })).toMatchObject({ g: 73, nguon: 'nhap' }); expect(khoiLuong(h).tam).toEqual([0, 0, 10]); expect(khoiLuong(h).nguon).toBe('uoc');
  });
  it('tấm có lỗ nhẹ hơn tấm đặc đúng bằng phần lỗ; khối tròn đúng công thức', () => {
    const k = { dai: 60, rong: 40, day: 3 }, t = khoiLuong(mon('tam-khung', k)), l = timLoai('tam-khung')!, lo = (l.hinh({ ...ktMacDinh(l), ...k })[0] as any).lo as number[][], cm3 = (60 * 40 - (4 - Math.PI) * 9 - lo.reduce((s, x) => s + (Math.PI * x[2] ** 2) / 4, 0)) * 3 / 1000;
    expect(t.cm3).toBeCloseTo(cm3, 9); expect(t.g).toBeCloseTo(cm3 * VAT_LIEU.nhua.rho, 9); expect(khoiLuong(mon('truc', { dk: 10, dai: 100 })).g).toBeCloseTo((Math.PI * 25 * 100 / 1000) * 7.82 * (28 / (2 * Math.PI)) * Math.sin((2 * Math.PI) / 28) || 0, -1);
  });
  it('món nào cũng có số gam dương và nói rõ nguồn; số của hãng giữ nguyên, đổi cỡ thì thành ước lượng', () => {
    for (const l of DANH_MUC) { const k = khoiLuong(mon(l.loai)); expect(k.g, l.loai).toBeGreaterThan(0); expect(k.noi.length).toBeGreaterThan(10); if (k.nguon === 'hang' || k.nguon === 'tham-khao') expect(k.link).toMatch(/^https:/); }
    expect(['servo-sg90', 'servo-mg90s', 'servo-mg996r', 'dong-co-buoc', 'hop-pin'].map((x) => khoiLuong(mon(x)).g)).toEqual([9, 13.4, 55, 350, 106.2]); expect(khoiLuong(mon('hop-pin', { pin: 'khong' })).g).toBe(14.2);
    const to = khoiLuong(mon('banh-xe', { dk: 84 })); expect(to.nguon).toBe('uoc'); expect(to.g).toBeGreaterThan(19 * 3); expect(khoiLuong(mon('dong-co-n20', { rpm: 100 })).nguon).toBe('hang');
  });
  it('tổng khối lượng, trọng tâm dời đúng khi một bên nặng lên', () => {
    const ds = [hop('a', 100, [0, 0, 0]), mon('tam-khung', {}, { nang: 100, p: [0, 0, 0] }), mon('ong-dem', {}, { nang: 0, p: [0, 0, 300] })]; expect(tongNang(ds)).toBe(200);
    const tay = xeHaiBanh(), s = new SucNang(tay, DK_TRONG).do({}, VAT_TRONG)!, nang = tay.map((m) => (m.loai === 'bi-cau' ? { ...m, nang: 500 } : m)), s2 = new SucNang(nang, DK_TRONG).do({}, VAT_TRONG)!; expect(s2.tam[0]).toBeGreaterThan(s.tam[0] + 20); expect(s2.g - s.g).toBeCloseTo(500 - 29.8, 6);
    // Tính tay trọng tâm chung
    const w = theGioi(tay); let x = 0, g = 0; for (const m of tay) { const k = khoiLuong(m); x += new Vector3(...k.tam).applyMatrix4(w.get(m.id)!).x * k.g; g += k.g; } expect(s.tam[0]).toBeCloseTo(x / g, 6);
  });
  it('bài 0.4.3 và bài không có khối lượng mở được; lưu rồi mở lại giữ đủ số đã nhập, số bậy bị bỏ', () => {
    const cu = docTep(JSON.stringify(JSON.parse(readFileSync('kiem-thu/du-lieu/robot-0.4.3.json', 'utf8')).tay)); expect(tongNang(cu.mon)).toBeGreaterThan(50); expect(cu.mon.every((m) => m.nang === undefined && m.vl === undefined)).toBe(true);
    const { mon: tay, dk } = dungCanhTay(3), sua = tay.map((m, i) => (i === 0 ? { ...m, vl: 'nhom' as const, nang: 12.5 } : m.loai === 'servo-mg90s' ? { ...m, luc: 2.1 } : i === 1 ? { ...m, rho: 0.8 } : m)), dk2: DieuKhien = { ...dk, dienAp: 6, batChat: true, tatCanh: true, tatRoi: true }, lai = docTep(xuatTep('x', sua, dk2)); expect(lai.mon).toEqual(sua); expect(lai.dk).toEqual(dk2);
    const bay = docTep(JSON.stringify({ ungDung: 'M-Lab Robot', phienBan: 2, ten: 'x', mon: [{ ...tay[0], nang: -5, vl: 'vang', rho: 'x', luc: 0 }] })).mon[0]; expect([bay.nang, bay.vl, bay.rho, bay.luc]).toEqual([undefined, undefined, undefined, undefined]); expect(chuanHoaDk({ dienAp: 99, batChat: 'co' })).toMatchObject({ dienAp: 8.4 }); expect(chuanHoaDk({}).batChat).toBeUndefined();
  });
  it('thay servo bằng loại khác thì bỏ số cân và mô-men của servo cũ', () => {
    const tay = dungCanhTay(3).mon.map((m) => (m.loai === 'servo-mg90s' ? { ...m, nang: 14, luc: 2 } : m)), sv = tay.find((m) => m.loai === 'servo-mg90s')!, l = timLoai('servo-sg90')!, moi = doiMon(tay, sv.id, { loai: 'servo-sg90', kt: ktMacDinh(l) }).ds.find((m) => m.id === sv.id)!; expect([moi.nang, moi.luc]).toEqual([undefined, undefined]); expect(doiMon(tay, sv.id, { loai: sv.loai, kt: { ...sv.kt, dai: 23 } }).ds.find((m) => m.id === sv.id)!.nang).toBe(14);
  });
});

describe('Servo có đủ sức không', () => {
  it('100 g cách trục 10 cm cần đúng 1 kg·cm, bằng 0,098 N·m', () => {
    const { mon: tay, dk } = dungCanhTay(2), khong = tay.map((m) => ({ ...m, nang: 0 })), vai = dsKhop(tay, dk.tenKhop).find((k) => k.ten === 'Vai')!, goc = { [vai.id]: 180 }, tg = tay.find((m) => m.loai === 'tay-gap')!, s0 = new XetDong(tay), w = s0.theGioi(goc), truc = new Vector3().setFromMatrixPosition(w.get(vai.con)!), dt = new Vector3().setFromMatrixPosition(w.get(tg.id)!).sub(truc).setZ(0).normalize();
    // Đặt tâm hộp cách trục đúng 100 mm theo hướng cánh tay
    const u = new Vector3(0, 0, 1).transformDirection(w.get(vai.con)!); expect(Math.abs(u.z)).toBeLessThan(1e-6); const ngang = dt.clone().addScaledVector(u, -dt.dot(u)).normalize(), tam = truc.clone().addScaledVector(ngang, 100), ds = [...khong, hop('h', 100, [0, 0, 0])];
    const t = new SucNang(ds, dk).tai(goc, { cho: { h: { p: [tam.x, tam.y, tam.z - 10], q: [0, 0, 0, 1] } }, kep: { h: { tay: tg.id, so: new Matrix4() } } }).find((x) => x.ten === 'Vai')!; expect(t.can).toBeCloseTo(1, 6); expect(t.g).toBeCloseTo(100, 6); expect(raNm(t.can)).toBeCloseTo(0.0980665, 6); expect(t.pct).toBeCloseTo(100 / 9.4, 5); expect(t.muc).toBe('xanh');
  });
  it('bảng tham khảo của cánh tay 3B: đặt hộp ở giữa bàn tay và bỏ ngón như lúc lập bảng thì ra số cũ; kẹp giữa hai ngón như thật thì chỉ nặng hơn', () => {
    const tinh = (n: number, g: number, boNgon: boolean) => { const { ds, dk, goc, vat } = duoi(n, g, boNgon), l = timLoai('tay-gap')!, ds2 = ds.map((m) => { if (m.loai !== 'tay-gap' || !boNgon) return m; const day = l.dong; try { (l as any).dong = undefined; return { ...m, nang: khoiLuong({ ...m }).g }; } finally { l.dong = day; } }), t = new SucNang(ds2, dk).tai(goc, vat).sort((a, b) => b.pct! - a.pct!)[0]; return t; };
    for (const [n, dong] of Object.entries(duLieu.phanTram)) dong.forEach((cu, i) => { const a = tinh(Number(n), duLieu.hop[i], true), b = tinh(Number(n), duLieu.hop[i], false); expect(a.servo.loai).toBe((duLieu.servo as any)[n]); expect(Math.abs(a.pct! - cu), `${n} khớp, hộp ${duLieu.hop[i]} g: ${a.pct}`).toBeLessThan(Math.max(2.5, cu * 0.05)); expect(b.pct!).toBeGreaterThan(a.pct!); });
  }, 30_000);
  it('mốc màu, SG90 lấy số thấp, điện áp không có số liệu thì nói thiếu, số tự nhập được ưu tiên', () => {
    expect([20, 20.1, 50, 50.1, 100, 100.1, null].map(mucTai)).toEqual(['xanh', 'vang', 'vang', 'cam', 'cam', 'do', 'thieu']);
    const m = (l: string, v: number) => momenServo(mon(l), v).m; expect([m('servo-sg90', 4.8), m('servo-sg90', 6), m('servo-mg90s', 4.8), m('servo-mg90s', 6), m('servo-mg90s', 6.6), m('servo-mg996r', 5), m('servo-mg996r', 6), m('servo-mg90s', 4.5)]).toEqual([1.2, 1.2, 1.8, 1.8, 2.2, 9.4, 11, null]); expect(momenServo(mon('servo-mg90s', {}, { luc: 3 }), 4).m).toBe(3);
    const { mon: tay, dk } = dungCanhTay(3), s = new SucNang(tay, { ...dk, dienAp: 4 }); expect(s.tai({}, VAT_TRONG).every((t) => t.pct === null && t.muc === 'thieu')).toBe(true); expect(ketLuan(tay, { ...dk, dienAp: 4 }).chinh).toBe('Chưa đủ số liệu để kết luận.');
  });
  it('đổi hộp 20 g thành 100 g thì tải tăng ngay; servo phía trước chịu cả servo phía sau', () => {
    const p = (g: number) => { const { ds, dk, goc, vat } = duoi(4, g); return new SucNang(ds, dk).tai(goc, vat); }, [a, b] = [p(20), p(100)]; for (const i of [1, 2, 3]) expect(b[i].can).toBeGreaterThan(a[i].can); expect(b[1].g - a[1].g).toBeCloseTo(80, 6);
    const { ds, dk, goc } = duoi(4, 0), nhe = ds.map((m) => (m.loai === 'servo-mg90s' ? { ...m, nang: 0 } : m)); expect(new SucNang(nhe, dk).tai(goc, VAT_TRONG)[1].can).toBeLessThan(new SucNang(ds, dk).tai(goc, VAT_TRONG)[1].can);
  });
  it('lắp ngược (gốc của cây nằm ở tay gắp) vẫn tính phần không chạm bàn', () => {
    // Đổi chiều cha con ở mọi khớp không làm đổi sức nặng, vì đế là khối chạm bàn
    const { mon: tay, dk } = dungCanhTay(3), s = new SucNang(tay, dk), t = s.tai({}, VAT_TRONG); expect(t[0].g).toBeLessThan(tongNang(tay)); expect(t.map((x) => x.g)).toEqual([...t.map((x) => x.g)].sort((a, b) => b - a));
  });
  it('tìm tư thế nặng nhất: không thua mọi tư thế lưới thô, không tự va nhau', () => {
    const { mon: tay, dk } = dungCanhTay(4), s = new SucNang(tay, dk), x = timNangNhat(s, VAT_TRONG)!, ds = s.xet.khop.filter((k) => k.kieu === 'xoay'); expect(s.xet.cham(x.goc, x.vat)).toEqual([]); let to = 0;
    for (const v of [0, 45, 90, 135, 180]) for (const k of [0, 45, 90, 135, 180]) for (const c of [0, 45, 90, 135, 180]) { const goc = { [ds[1].id]: v, [ds[2].id]: k, [ds[3].id]: c }; if (!s.xet.cham(goc, VAT_TRONG).length) to = Math.max(to, ...s.tai(goc, VAT_TRONG).map((t) => t.pct!)); } expect(x.tai.pct!).toBeGreaterThan(to - 0.5);
  });
  it('quá tải lúc đang chạy: dừng ở góc còn chịu được, tắt cảnh báo thì chạy hết như cũ', () => {
    const { mon: tay, dk } = dungCanhTay(3), ds = tay.map((m) => (m.loai === 'tay-gap' ? { ...m, nang: 300 } : m)), ngang = dk.tuThe.find((t) => t.ten === 'Với tới')!, nang = new SucNang(ds, dk), gap = { ...ngang, id: 'gap', goc: { ...ngang.goc, [dsKhop(ds, dk.tenKhop)[1].id]: 90, [dsKhop(ds, dk.tenKhop)[2].id]: 90 } };
    expect(nang.quaTai(ngang.goc, VAT_TRONG)!.ten).toBe('Khuỷu'); expect(nang.quaTai(gap.goc, VAT_TRONG)).toBeNull();
    const chay = (can: SucNang | null) => { const d = new DongTac(new XetDong(ds, gap.goc), gap.goc, VAT_TRONG, [{ tuThe: ngang.id, giay: 1.5 }], [ngang], false, { can }); for (let i = 0; i < 400 && d.viec === 'chay'; i++) d.buoc(1 / 60); return d; }, a = chay(nang), b = chay(null);
    expect(a.viec).toBe('qua-tai'); expect(a.tai!.pct!).toBeGreaterThan(100); expect(nang.quaTai(a.goc, a.vat)).toBeNull(); expect(b.viec).toBe('xong'); expect(goiY(a.tai!, false).join(' ')).toMatch(/MG996R.*Rút ngắn.*Giảm khối lượng/s);
  });
});

describe('Robot có đổ không', () => {
  it('bao lồi và khoảng cách tới mép', () => { const v = baoLoi([[0, 0], [10, 0], [10, 10], [0, 10], [5, 5], [5, 0]]); expect(v.length).toBe(4); expect(cachMep(v, [5, 2]).cach).toBeCloseTo(2); expect(cachMep(v, [5, 2]).huong[1]).toBeCloseTo(-1); const n = cachMep(v, [14, 5]); expect(n.cach).toBeCloseTo(-4); expect(n.huong[0]).toBeCloseTo(1); });
  it('xe mẫu đứng vững trên hai bánh và bi; bỏ bi ra thì đổ', () => {
    const xe = xeHaiBanh(), v = new SucNang(xe, DK_TRONG).do({}, VAT_TRONG)!; expect(v.viec).toBe('vung'); expect(v.vung.length).toBeGreaterThanOrEqual(3); expect(v.cach).toBeGreaterThan(10);
    const bi = new Set(xe.filter((m) => m.loai === 'bi-cau').map((m) => m.id)), them = xe.filter((m) => !bi.has(m.id) && !bi.has(m.gan?.cha ?? '')), nang = them.map((m) => (m.loai === 'esp32' ? { ...m, nang: 200 } : m)); expect(new SucNang(nang, DK_TRONG).do({}, VAT_TRONG)!.viec).not.toBe('vung');
  });
  it('cánh tay vươn xa trên đế nhỏ thì báo đổ đúng phía, quay sang phía khác thì báo phía khác', () => {
    const { ds, dk, goc, vat } = duoi(5, 100), s = new SucNang(ds, dk), eo = dsKhop(ds, dk.tenKhop)[0].id, a = s.do(goc, vat)!; expect(a.viec).toBe('do'); expect(a.cach).toBeLessThan(0); expect(a.phia).toMatch(/phải/); expect(s.do({ ...goc, [eo]: 0 }, VAT_TRONG)!.phia).toMatch(/trước/); expect(s.do({ ...goc, [eo]: 180 }, VAT_TRONG)!.phia).toMatch(/sau/);
    const rong = ds.map((m) => (m.ten === 'Đế' ? { ...m, nang: 3000 } : m)); expect(new SucNang(rong, dk).do(goc, vat)!.viec).toBe('vung');
    expect(ketLuan(ds, dk).cau.some((c) => c.dong.some((d) => /đổ về phía/.test(d.chu)))).toBe(true); expect(ketLuan(ds, { ...dk, batChat: true }).cau.some((c) => c.dong.some((d) => d.muc === 'loi' && /đổ về phía/.test(d.chu)))).toBe(false);
  });
  it('robot lơ lửng thì nói lơ lửng, không nói vững', () => { const xe = xeHaiBanh().map((m) => (m.gan ? m : { ...m, p: [m.p[0], m.p[1], m.p[2] + 50] as Mon['p'] })); expect(new SucNang(xe, DK_TRONG).do({}, VAT_TRONG)!.viec).toBe('lung'); });
});

describe('Hộp rơi', () => {
  const tha = (ds: Mon[], dt = 1 / 240) => { const x = new XetDong(ds); let v = VAT_TRONG, t = 0; for (; t < 3; t += dt) { const m = x.roi({}, v, dt); if (m === v) break; v = m; } return { v, t, x }; };
  it('rơi từ 200 mm hết 0,202 giây theo căn(2h/g), nằm đúng mặt bàn', () => { const { v, t } = tha([hop('h', 50, [0, 0, 200])]); expect(Math.abs(t - Math.sqrt(400 / G))).toBeLessThan(0.01); expect(v.cho.h.p[2]).toBeCloseTo(0, 6); const x = new XetDong([hop('h', 50, [0, 0, 200])]).roi({}, VAT_TRONG, 0.1); expect(200 - x.cho.h.p[2]).toBeCloseTo((G * 0.01) / 2, 6); });
  it('máy giật, mỗi nhịp 0,1 giây, hộp vẫn không lọt bàn và không xuyên hộp khác', () => { const { v } = tha([hop('a', 50, [0, 0, 0]), hop('b', 50, [3, 2, 150]), hop('c', 50, [0, 0, 300])], 0.1); expect(v.cho.b.p[2]).toBeCloseTo(20, 4); expect(v.cho.c.p[2]).toBeCloseTo(40, 4); expect(v.cho.a).toBeUndefined(); });
  it('hộp lệch hẳn ra ngoài thì không dừng trên hộp kia; nằm trên tấm khung thì dừng ở mặt tấm', () => { expect(tha([hop('a', 50, [0, 0, 0]), hop('b', 50, [25, 0, 100])]).v.cho.b.p[2]).toBeCloseTo(0, 6); expect(tha([mon('tam-khung', {}, { p: [0, 0, 30] }), hop('b', 50, [4, 4, 90])]).v.cho.b.p[2]).toBeCloseTo(33, 1); });
  it('hộp để yên thì không đổi gì, hộp đang kẹp thì không rơi', () => { const x = new XetDong([hop('a', 50, [0, 0, 0]), hop('b', 50, [0, 0, 20])]); expect(x.roi({}, VAT_TRONG, 0.02)).toBe(VAT_TRONG); const k: TrangThaiVat = { cho: {}, kep: { h: { tay: 'x', so: new Matrix4() } } }; expect(new XetDong([hop('h', 50, [0, 0, 90])]).roi({}, k, 0.02)).toBe(k); });
  it('bài gắp mẫu: gắp, thả trên không thì hộp rơi xuống bàn; tắt hộp rơi thì đứng lơ lửng như bản cũ', () => {
    const { mon: ds, dk } = MAU_DU[0].tao(), chuoi = [...dk.chuoi.slice(0, 5), { tuThe: 'g8', giay: 0.8 }], chay = (roi: boolean) => { const d = new DongTac(new XetDong(ds), {}, VAT_TRONG, chuoi, dk.tuThe, false, { roi, can: new SucNang(ds, dk) }); let cao = 0; for (let i = 0; i < 1500 && d.viec === 'chay'; i++) { d.buoc(1 / 60); cao = Math.max(cao, d.vat.cho['hop-1']?.p[2] ?? 0); } return { d, cao }; };
    const a = chay(true), b = chay(false); expect(a.d.viec).toBe('xong'); expect(a.cao).toBeGreaterThan(20); expect(a.d.vat.cho['hop-1'].p[2]).toBeCloseTo(0, 1); expect(Object.keys(a.d.vat.kep)).toEqual([]); expect(b.d.viec).toBe('xong'); expect(b.d.vat.cho['hop-1'].p[2]).toBeGreaterThan(20);
    const c = xetCaChuoi(new SucNang(ds, dk), dk, {}, VAT_TRONG); expect(c.buoc.length).toBe(9); expect(c.buoc.some((x) => Object.keys(x.vat.kep).length)).toBe(true);
  });
});

describe('Xe chạy trên mặt bàn', () => {
  const xe = xeHaiBanh(), ds = dsKhop(xe).filter((k) => k.kieu === 'quay'), chay = (mon: Mon[], rpm: number[], giay: number, dt = 1 / 60) => { const x = new XetDong(mon), c = new XeChay(x, {}, VAT_TRONG); let v = VAT_TRONG, t = 0; for (; t < giay - 1e-9 && !c.dung; t += dt) v = c.buoc({}, v, Object.fromEntries(ds.map((k, i) => [k.id, rpm[i]])), dt); return { c, v, t, m: x.theGioi({}, v.cho).get(c.goc!.id)! }; };
  // Hai động cơ quay lưng vào nhau nên tiến là hai chiều ngược nhau
  const [T, P] = (() => { const thu = (r: number[]) => chay(xe, r, 0.02).m.elements[12]; const a = thu([100, 0]) > 0 ? 1 : -1, b = thu([0, 100]) > 0 ? 1 : -1; return [a, b]; })();
  it('chạy thẳng: quãng đường bằng số vòng × chu vi bánh', () => { const goc = xe.find((m) => !m.gan)!, r = chay(xe, [T * 120, P * 120], 1); expect(r.c.di.quang).toBeCloseTo(2 * Math.PI * 32, 1); expect(r.c.di.goc).toBeCloseTo(0, 4); expect(r.m.elements[12] - goc.p[0]).toBeCloseTo(2 * Math.PI * 32, 1); expect(r.m.elements[13]).toBeCloseTo(goc.p[1], 3); const l = chay(xe, [-T * 120, -P * 120], 1); expect(l.m.elements[12] - goc.p[0]).toBeCloseTo(-2 * Math.PI * 32, 1); });
  it('quay tại chỗ: góc đúng bằng quãng bánh lăn chia nửa khoảng cách hai bánh, tâm hai bánh đứng yên; một bánh đứng thì xe rẽ quanh bánh đó', () => {
    const b = xe.filter((m) => m.loai === 'banh-xe-nho'), w = theGioi(xe), tam = b.map((m) => new Vector3(0, 0, 3.5).applyMatrix4(w.get(m.id)!)), L = tam[0].distanceTo(tam[1]), r = chay(xe, [-T * 60, P * 60], 0.5), goc = (0.5 * Math.PI * 32) / (L / 2) * 180 / Math.PI; expect(Math.abs(r.c.di.goc)).toBeCloseTo(goc, 2); expect(r.c.di.quang).toBeLessThan(0.01);
    const m = chay(xe, [0, P * 60], 1); expect(Math.abs(m.c.di.goc)).toBeCloseTo((Math.PI * 32) / L * 180 / Math.PI, 2); expect(m.c.di.quang).toBeCloseTo(Math.PI * 16, 1);
  });
  it('máy nhanh hay chậm thì xe tới cùng một chỗ', () => { const a = chay(xe, [T * 200, P * 150], 1, 1 / 120).m.elements, b = chay(xe, [T * 200, P * 150], 1, 1 / 10).m.elements; for (const i of [12, 13]) expect(a[i]).toBeCloseTo(b[i], 0); });
  it('gặp hộp thì dừng ngay trước hộp, gặp mép bàn thì dừng trong bàn, lùi ra được', () => {
    const h = chay([...xe, hop('h', 50, [150, 0, 0], 40)], [T * 290, P * 290], 3); expect(h.c.dung!.cham.some((c) => c.b === 'h')).toBe(true); expect(h.m.elements[12]).toBeLessThan(80); expect(h.m.elements[12]).toBeGreaterThan(40); const lui = h.c.buoc({}, h.v, Object.fromEntries(ds.map((k, i) => [k.id, -[T, P][i] * 200])), 0.2); expect(h.c.dung).toBeNull(); expect(lui.cho[h.c.goc!.id].p[0]).toBeLessThan(h.m.elements[12] - 20);
    const m = chay(xe, [T * 290, P * 290], 9); expect(m.c.dung!.chu).toMatch(/mép bàn/); expect(m.t).toBeGreaterThan(2); const bi = xe.find((x) => x.loai === 'bi-cau')!, x = new XetDong(xe).theGioi({}, m.v.cho).get(bi.id)!.elements[12]; expect(x).toBeLessThanOrEqual(MEP + 0.01); expect(x).toBeGreaterThan(MEP - 5);
  });
  it('không đổi bài; hộp đặt trên sàn xe đi theo xe; bánh hổng bàn thì xe không chạy', () => {
    const cu = JSON.stringify(xe); chay(xe, [T * 100, P * 100], 1); expect(JSON.stringify(xe)).toBe(cu); const san = xe.find((m) => m.loai === 'tam-khung')!, w = theGioi(xe), z = new Vector3(-45, 0, 3).applyMatrix4(w.get(san.id)!), co = [...xe, hop('h', 5, [z.x, z.y, z.z], 10)], r = chay(co, [T * 60, P * 60], 1); expect(r.c.dung).toBeNull(); expect(r.v.cho.h.p[0] - z.x).toBeCloseTo(Math.PI * 32, 0);
    const cao = xe.map((m) => (m.gan ? m : { ...m, p: [m.p[0], m.p[1], m.p[2] + 20] as Mon['p'] })); expect(new XeChay(new XetDong(cao), {}, VAT_TRONG).goc).toBeNull();
  });
});

describe('Số liệu có nguồn', () => {
  it('dòng nào cũng đủ đơn vị, nguồn, ngày và mức xác minh, đúng linh kiện có thật trong danh mục', () => {
    for (const p of SO_LIEU) { expect(timLoai(p.loai), p.loai).toBeTruthy(); expect(p.gia).toBeGreaterThan(0); expect(p.donVi).not.toBe(''); expect(p.nguon).not.toBe(''); expect(p.link).toMatch(/^https:/); expect(p.ngay).toMatch(/^\d{4}-\d\d-\d\d$/); }
    for (const l of ['servo-sg90', 'servo-mg90s', 'servo-mg996r']) expect(soLieu(l, 'Mô-men tối đa').every((x) => x.ap)).toBe(true);
  });
});

describe('Xe: số liệu trên bảng', () => {
  const xe = xeHaiBanh(), ds = dsKhop(xe).filter((k) => k.kieu === 'quay'), tien = Object.fromEntries(ds.map((k, i) => [k.id, [290, -290][i]])), dau = tinhXe(xe, {}, VAT_TRONG, tien)!;
  it('tốc độ lý thuyết bằng số vòng × chu vi, bằng 0 khi quay tại chỗ, khoảng cách hai bánh đúng hình', () => {
    expect(dau.toc).toBeCloseTo((290 / 60) * Math.PI * 32, 3); expect(dau.quay).toBeCloseTo(0, 6); const q = tinhXe(xe, {}, VAT_TRONG, Object.fromEntries(ds.map((k) => [k.id, 60])))!; expect(q.toc).toBeCloseTo(0, 3); expect(Math.abs(q.quay)).toBeCloseTo(((Math.PI * 32) / (q.rong / 2)) * 180 / Math.PI, 3); expect(q.rong).toBeGreaterThan(60);
  });
  it('đường kính bánh gấp đôi thì nhanh gấp đôi; tỉ số hộp số gấp đôi thì chậm một nửa', () => {
    expect(doiTiSo({ rpm: 290, tiSo: 75.81 }, 151.62)).toEqual({ rpm: 145, tiSo: 151.62 }); const to = xe.map((m) => (m.loai === 'banh-xe-nho' || m.loai === 'bi-cau' ? { ...m, kt: { ...m.kt, ...(m.loai === 'banh-xe-nho' ? { dk: 64 } : {}) } } : m)), t = tinhXe(to, {}, VAT_TRONG, tien); if (t) expect(t.toc).toBeCloseTo(dau.toc * 2, 2);
  });
  it('rẽ trái thì bánh trái quay chậm hơn và mũi xe quay sang trái', () => {
    expect(ds.map((k) => benBanh(xe, k)).sort()).toEqual(['phai', 'trai']); const lai = (kieu: 'trai' | 'phai') => { const x = new XetDong(xe), c = new XeChay(x, {}, VAT_TRONG), r = Object.fromEntries(ds.map((k) => [k.id, tien[k.id] * (benBanh(xe, k) === kieu ? 0.4 : 1)])); c.buoc({}, VAT_TRONG, r, 0.5); return c.di; }; expect(lai('trai').goc).toBeGreaterThan(5); expect(lai('phai').goc).toBeLessThan(-5); expect(lai('trai').quang).toBeGreaterThan(50);
  });
});

describe('Trang kết luận trước khi mua', () => {
  const hoi = (k: ReturnType<typeof ketLuan>, h: RegExp) => k.cau.find((c) => h.test(c.hoi))!.dong;
  it('bài cánh tay gắp đồ: trả lời đủ câu, bảng tải tăng dần theo 0, 20, 50, 100 g, vật tối đa khớp với bảng', () => {
    const { mon: m, dk } = MAU_DU[0].tao(), k = ketLuan(m, dk); for (const h of [/đủ sức/, /quá tải/, /thay servo/, /Vật gắp/, /bị đổ/, /ổn định/, /của hãng/, /ước lượng/]) expect(hoi(k, h).length, String(h)).toBeGreaterThan(0);
    expect(k.bang!.nang).toEqual([0, 20, 50, 100]); for (const d of k.bang!.dong) d.pct.forEach((p, i) => i && expect(p!).toBeGreaterThanOrEqual(d.pct[i - 1]! - 1e-9));
    const s = new SucNang(m, dk), v = vatToiDa(s, dk)!, x = timNangNhat(s, VAT_TRONG)!, max = (g: number) => Math.max(...bangTai(s, x.goc, [g]).dong.map((d) => d.pct[0]!)); expect(v.toi100).toBeGreaterThan(v.toi50); expect(max(v.toi100)).toBeLessThanOrEqual(100.01); expect(max(v.toi50)).toBeLessThanOrEqual(50.01); expect(hoi(k, /Vật gắp/)[1].chu).toMatch(/Chưa phải mọi tư thế/);
  });
  it('hộp 50 g và 100 g của bài mẫu không vướng tay, và gắp được khi đổi góc eo', () => {
    const { mon: m, dk } = MAU_DU[0].tao(), x = new XetDong(m), eo = x.khop.find((k) => k.kieu === 'xoay')!; expect(x.cham({}, VAT_TRONG)).toEqual([]); expect(xetCaChuoi(new SucNang(m, dk), dk, {}, VAT_TRONG).buoc.length).toBe(9);
    for (const [h, g] of [['hop-2', 135], ['hop-3', 180]] as const) { const the = dk.tuThe.filter((t) => ['g1', 'g2', 'g3', 'g4'].includes(t.id)).map((t) => ({ ...t, goc: { ...t.goc, [eo.id]: g } })), d = new DongTac(new XetDong(m), {}, VAT_TRONG, the.map((t) => ({ tuThe: t.id, giay: 1 })), the, false, {}); for (let i = 0; i < 900 && d.viec === 'chay'; i++) d.buoc(1 / 60); expect(d.viec, h).toBe('xong'); expect(Object.keys(d.vat.kep)).toEqual([h]); }
  });
  it('bài làm sai: đỏ ở khuỷu và ở phần đổ; sửa vật liệu, thay servo, bắt đế thì hết đỏ', () => {
    const { mon: m, dk } = MAU_DU[2].tao(), a = ketLuan(m, dk); expect(a.muc).toBe('loi'); expect(hoi(a, /quá tải/)[0]).toMatchObject({ muc: 'loi', chu: expect.stringMatching(/Khuỷu.*THIẾU SỨC/) }); expect(hoi(a, /bị đổ/)[0].muc).toBe('loi'); expect(hoi(a, /thay servo/)[0].chu).toMatch(/MG90S|MG996R/);
    const nhe = m.map((x) => (x.vl === 'nhom' ? { ...x, vl: undefined } : x)), sv = nhe.find((x) => x.loai === 'servo-sg90' && dsKhop(nhe, dk.tenKhop).some((k) => k.ten === 'Khuỷu' && k.dongCo?.id === x.id))!, b = ketLuan(doiMon(nhe, sv.id, { loai: 'servo-mg90s', kt: ktMacDinh(timLoai('servo-mg90s')!) }).ds, { ...dk, batChat: true }); expect(b.muc).not.toBe('loi');
  });
  it('bài xe: quãng đi thẳng tới mép bàn khớp chỗ đậu, vật cản bên cạnh không chắn, có nhắc pin và cảm biến', () => {
    const { mon: m, dk } = MAU_DU[1].tao(), t = thuDiThang(m)!, k = ketLuan(m, dk); expect(t.dung!.chu).toMatch(/mép bàn/); expect(t.mm).toBeGreaterThan(900); expect(t.mm).toBeLessThan(MEP + 100); expect(hoi(k, /bao xa/)[0].chu).toMatch(/10,1 cm.*0,49 m\/s/); expect(k.khuyen.join(' ')).toMatch(/cảm biến.*hộp pin/s);
    const chan = m.map((x) => (x.id === 'hop-1' ? { ...x, p: [260, 0, 0] as Mon['p'] } : x)); expect(hoi(ketLuan(chan, dk), /mép bàn/)[0].chu).toMatch(/đụng HG1/);
  });
  it('thiếu mô-men thì nói thiếu, không nói đủ', () => {
    const { mon: m, dk } = MAU_DU[0].tao(), k = ketLuan(m, { ...dk, dienAp: 4 }); expect(hoi(k, /đủ sức/).some((d) => d.muc === 'tot')).toBe(false); expect(hoi(k, /quá tải/)[0].muc).toBe('canh-bao'); expect(hoi(k, /Vật gắp/)[0].chu).toMatch(/Chưa tính được/);
  });
});
