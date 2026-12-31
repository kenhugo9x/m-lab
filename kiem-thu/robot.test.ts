import { Quaternion, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { DANH_MUC, ktMacDinh, timLoai } from '../src/robot/danh-muc';
import { hopBao, layHinh } from '../src/robot/hinh';
import type { KT, Mon, V3 } from '../src/robot/kieu';
import * as R from '../src/robot/lap-rap';
import { gocTuMo, moTuGoc, servoKeo, timCham } from '../src/robot/va-cham';
import { MAU, canhTay, xeHaiBanh } from '../src/robot/mau';
import { docTep, xuatTep } from '../src/robot/luu';
import { docTep as docTepDien } from '../src/luu-tru/tep';

const mon = (id: string, loai: string, kt: KT = {}, p: V3 = [0, 0, 0], q: Mon['q'] = [0, 0, 0, 1]): Mon => ({ id, loai, ten: id, kt: { ...ktMacDinh(timLoai(loai)!), ...kt }, p, q });
const cho = (ds: Mon[], id: string, d: string) => new Vector3(...R.timDiem(ds.find((m) => m.id === id)!, d)!.p).applyMatrix4(R.theGioi(ds).get(id)!);
const gan = (ds: Mon[], a: string, b: string): Mon[] => { const [m, d] = a.split('.'), [n, e] = b.split('.'), r = R.gan(ds, { mon: m, diem: d }, { mon: n, diem: e }); if ('loi' in r) throw new Error(r.loi); return r.ds; };
const vi = (ds: Mon[], a: string, b: string): string => { try { gan(ds, a, b); return ''; } catch (e) { return (e as Error).message; } };
const moi = (ds: Mon[]) => ds.map((m) => R.theGioi(ds).get(m.id)!.elements.map((x) => Math.round(x * 100) / 100 + 0));

describe('Thư viện robot', () => {
  it('món nào cũng có tên, chức năng, cỡ, thông số, hình và điểm nối; số liệu đều ghi nguồn', () => {
    expect(DANH_MUC.length).toBe(34); expect(new Set(DANH_MUC.map((l) => l.loai)).size).toBe(34);
    for (const l of DANH_MUC) {
      const kt = ktMacDinh(l), h = layHinh(l.loai, kt).hinh, d = l.diem(kt);
      expect(l.chucNang.length, l.loai).toBeGreaterThan(20); expect(l.kichThuoc.length, l.loai).toBeGreaterThan(0); expect(l.thongSo.length, l.loai).toBeGreaterThan(0); if (l.loai === 'hop-gap') expect(d).toEqual([]); /* hộp để gắp không có chỗ bắt vít */ else expect(d.length, l.loai).toBeGreaterThan(0);
      expect(h.attributes.position.count, l.loai).toBeGreaterThan(30); expect(Array.from(h.attributes.position.array).every(Number.isFinite), l.loai).toBe(true);
      expect(new Set(d.map((x) => x.id)).size).toBe(d.length);
      for (const k of l.kichThuoc) { if (k.kieu === 'so') { expect(k.macDinh >= k.min && k.macDinh <= k.max, `${l.loai}.${k.id}`).toBe(true); } else expect(k.luaChon.some(([g]) => g === k.macDinh)).toBe(true); if (k.nguon === 'hang') expect(k.link, `${l.loai}.${k.id}`).toMatch(/^https:/); }
      for (const t of l.thongSo) if (t.nguon === 'hang') expect(t.link, `${l.loai} ${t.ten}`).toMatch(/^https:/);
      for (const x of d) { const [a, b] = [new Vector3(...x.n), new Vector3(...x.t)]; expect(a.length()).toBeCloseTo(1); expect(a.dot(b)).toBeCloseTo(0); const hop = hopBao(l.loai, kt).clone().expandByScalar(0.6); if (x.id === 'giua' && l.dong) continue; /* nằm trên bánh răng đang quay, không thuộc thân */ expect(hop.containsPoint(new Vector3(...x.p)), `${l.loai}.${x.id} nằm trên thân`).toBe(true); }
    }
  });
  it('hình đúng cỡ thật theo mm', () => {
    const co = (loai: string, kt: KT = {}) => { const v = hopBao(loai, { ...ktMacDinh(timLoai(loai)!), ...kt }).getSize(new Vector3()); return [v.x, v.y, v.z].map((x) => Math.round(x * 10) / 10); };
    expect(co('servo-mg90s')[2]).toBeCloseTo(32.5, 1); expect(co('servo-mg996r')[2]).toBeCloseTo(42.9, 1); expect(co('servo-mg996r')[1]).toBeLessThan(20.5);
    expect(co('tam-khung', { dai: 150, rong: 60, day: 5 })).toEqual([150, 60, 5]); expect(co('banh-xe')).toEqual([42, 42, 19]); expect(co('truc', { dk: 5, dai: 100 })).toEqual([5, 5, 100]);
    expect(co('dong-co-buoc')).toEqual([42.3, 42.3, 72]); expect(co('dong-co-n20')).toEqual([12, 10, 33.2]); expect(co('dai-oc')[2]).toBeCloseTo(2.5, 1);
  });
  it('dùng lại hình khi cỡ không đổi, kéo ngón tay gắp không dựng lại hình', () => {
    const kt = ktMacDinh(timLoai('tay-gap')!); expect(layHinh('tay-gap', kt).hinh).toBe(layHinh('tay-gap', { ...kt, mo: 5 }).hinh); expect(layHinh('tay-gap', kt, 0).hinh).toBe(layHinh('tay-gap', { ...kt, mo: 33 }, 0).hinh); expect(layHinh('tay-gap', kt).hinh).not.toBe(layHinh('tay-gap', { ...kt, dai: 60 }).hinh);
  });
});

describe('Điểm nối', () => {
  const D = (loai: string, d: string, kt: KT = {}) => R.timDiem(mon('x', loai, kt), d)!;
  it('vừa thì lắp được', () => {
    for (const [a, b] of [[D('servo-sg90', 'truc'), D('canh-servo-nho', 'rang')], [D('servo-mg90s', 'truc'), D('canh-servo-nho', 'rang')], [D('servo-mg996r', 'truc'), D('canh-servo-to', 'rang')], [D('servo-sg90', 'tai-d'), D('gia-l-nho', 'hoc-t')], [D('servo-mg90s', 'tai-t'), D('gia-dung-nho', 'hoc-s')], [D('servo-mg996r', 'tai-d'), D('gia-dung-to', 'hoc-t')], [D('dong-co-n20', 'truc'), D('banh-xe', 'trong')], [D('dong-co-n20', 'mat'), D('gia-n20', 'hoc-s')], [D('dong-co-buoc', 'mat'), D('gia-nema17', 'hoc-s')], [D('dong-co-28byj', 'mat'), D('gia-28byj', 'hoc-s')], [D('dong-co-buoc', 'truc'), D('khop-noi', 'lo1')], [D('truc', 'dau1'), D('con-truot', 'lo1')], [D('truc', 'dau2'), D('mat-bich', 'lo')], [D('bu-long', 'ren'), D('dai-oc', 'ren')], [D('bu-long', 'than'), D('tam-khung', 'l1-1t')], [D('vit', 'than'), D('canh-servo-nho', 'l1t')], [D('servo-sg90', 'tai-d'), D('tay-gap', 'hoc-t')], [D('servo-sg90', 'tai-d'), D('canh-tay', 'hoc-t')]] as const) { expect(R.xetHop(a, b), `${a.ten} + ${b.ten}`).toBeNull(); expect(R.xetHop(b, a)).toBeNull(); }
  });
  it('không vừa thì nói đúng lý do', () => {
    const x = (a: any, b: any) => R.xetHop(a, b) ?? '';
    expect(x(D('servo-mg996r', 'truc'), D('canh-servo-nho', 'rang'))).toContain('25 răng, còn lỗ dành cho trục 21 răng');
    expect(x(D('servo-mg996r', 'tai-d'), D('gia-l-nho', 'hoc-t'))).toContain('Khác cỡ vít'); expect(x(D('servo-sg90', 'tai-d', { a: 29 }), D('gia-l-nho', 'hoc-t'))).toContain('29 mm, chỗ lắp là 27,5'); expect(x(D('servo-sg90', 'tai-d', { dai: 25 }), D('gia-l-nho', 'hoc-t'))).toContain('không lọt khe');
    expect(x(D('dong-co-buoc', 'truc'), D('banh-xe', 'trong'))).toContain('5 mm to hơn lỗ 3 mm'); expect(x(D('truc', 'dau1', { dk: 4 }), D('khop-noi', 'lo1'))).toContain('bị lỏng'); expect(x(D('truc', 'dau1', { dk: 3 }), D('banh-xe', 'trong'))).toContain('Khác kiểu trục');
    expect(x(D('bu-long', 'than', { ren: '2.5' }), D('tam-khung', 'l1-1t'))).toContain('M3 và thân vít M2,5'); expect(x(D('bu-long', 'ren'), D('dai-oc', 'ren', { ren: '2' }))).toContain('Khác cỡ');
    expect(x(D('servo-sg90', 'truc'), D('tam-khung', 'l1-1t'))).toContain('Trục chỉ lắp với lỗ trục'); expect(x(D('dong-co-28byj', 'mat'), D('gia-28byj', 'hoc-s', { vong: 5 }))).toContain('không lọt lỗ');
  });
  it('gắn xong thì hai điểm trùng nhau, quay mặt vào nhau', () => {
    const ds = gan([mon('T', 'tam-khung', {}, [30, 40, 10]), mon('G', 'gia-l-nho', {}, [200, 0, 0])], 'G.de1d', 'T.l2-3t'); expect(cho(ds, 'G', 'de1d').distanceTo(cho(ds, 'T', 'l2-3t'))).toBeLessThan(1e-6);
    const w = R.theGioi(ds), n = (id: string, d: string) => new Vector3(...R.timDiem(ds.find((m) => m.id === id)!, d)!.n).transformDirection(w.get(id)!); expect(n('G', 'de1d').dot(n('T', 'l2-3t'))).toBeCloseTo(-1);
    expect(vi(ds, 'T.l1-1t', 'G.de2d')).toContain('vòng kín'); expect(vi([...ds, mon('B', 'bu-long')], 'B.than', 'T.l2-3t')).toContain('đã có món lắp');
  });
});

describe('Lắp ráp', () => {
  const tay = () => gan(gan(gan([mon('G', 'gia-dung-nho', {}, [10, 20, 0]), mon('S', 'servo-sg90'), mon('C', 'canh-servo-nho'), mon('T', 'thanh-noi', { ren: '2', buoc: 6 })], 'S.tai-d', 'G.hoc-t'), 'C.rang', 'S.truc'), 'T.l1d', 'C.l3t');
  it('dời, xoay món gốc thì cả cụm đi theo', () => {
    const ds = tay(), a = cho(ds, 'T', 'l5t'), q = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2), sau = ds.map((m) => (m.id === 'G' ? { ...m, p: [110, 20, 5] as V3 } : m)); expect(cho(sau, 'T', 'l5t').sub(a).toArray().map((x) => Math.round(x * 100) / 100)).toEqual([100, 0, 5]);
    const x = ds.map((m) => (m.id === 'G' ? { ...m, p: [0, 0, 0] as V3, q: [q.x, q.y, q.z, q.w] as Mon['q'] } : m)), b = cho(x, 'T', 'l5t'); expect(b.x).toBeCloseTo(-(a.y - 20), 3); expect(b.y).toBeCloseTo(a.x - 10, 3);
  });
  it('khớp xoay quay đúng góc quanh trục servo, món trước khớp đứng yên', () => {
    const ds = tay(), dat = (g: number) => ds.map((m) => (m.id === 'C' ? { ...m, gan: { ...m.gan!, khop: { ...m.gan!.khop, gt: g } } } : m)), tam = cho(ds, 'S', 'truc');
    const [a, b] = [cho(dat(0), 'T', 'l5t'), cho(dat(90), 'T', 'l5t')]; expect(a.clone().sub(tam).setZ(0).angleTo(b.clone().sub(tam).setZ(0)) * 180 / Math.PI).toBeCloseTo(90, 3); expect(a.distanceTo(tam)).toBeCloseTo(b.distanceTo(tam), 6); expect(cho(dat(0), 'S', 'truc').distanceTo(cho(dat(90), 'S', 'truc'))).toBe(0);
    expect(ds.find((m) => m.id === 'C')!.gan!.khop).toEqual({ kieu: 'xoay', gt: 90, min: 0, max: 180 });
  });
  it('khớp trượt đi dọc trục, không quá đầu trục', () => {
    let ds = gan([mon('R', 'truc', { dai: 100 }), mon('C', 'con-truot')], 'C.lo2', 'R.dau1'); const m = ds.find((x) => x.id === 'C')!, [dc, dn] = [R.timDiem(ds[0], 'dau1')!, R.timDiem(m, 'lo2')!]; expect(R.khopDuoc(dc, dn)).toEqual(['co-dinh', 'xoay', 'truot']); expect(m.gan!.sau).toBe(20);
    const dat = (gt: number) => ds.map((x) => (x.id === 'C' ? { ...x, gan: R.chinhGan({ ...x.gan!, khop: { kieu: 'truot', gt, min: 0, max: 80 } }, dc, dn) } : x)); expect(cho(dat(0), 'C', 'lo2').z).toBeCloseTo(30); expect(cho(dat(30), 'C', 'lo2').z).toBeCloseTo(0); expect(cho(dat(500), 'C', 'lo2').z).toBeCloseTo(-50);
  });
  it('đổi món gốc, tháo ra: mọi món đứng nguyên chỗ', () => {
    const ds = tay(); expect(moi(R.doiGoc(ds, 'T'))).toEqual(moi(ds)); expect(R.doiGoc(ds, 'T').find((m) => m.id === 'T')!.gan).toBeUndefined(); expect(R.gocCum(R.doiGoc(ds, 'T'), 'G')).toBe('T');
    const t = R.thao(ds, 'C'); expect(moi(t)).toEqual(moi(ds)); expect([...R.cum(t, 'T')].sort()).toEqual(['C', 'T']); expect([...R.cum(t, 'G')].sort()).toEqual(['G', 'S']);
    const x = R.xoa(ds, new Set(['S'])); expect(x.length).toBe(3); expect(x.find((m) => m.id === 'C')!.gan).toBeUndefined(); expect(moi(x)).toEqual(moi(ds).filter((_, i) => ds[i].id !== 'S'));
  });
  it('lắp cụm có gốc khác vào chỗ mới: cả cụm chạy theo điểm vừa lắp', () => { const ds = gan([...tay(), mon('N', 'tam-khung', { ren: '2' }, [0, 200, 0])], 'T.l9d', 'N.l1-1t'); expect(R.gocCum(ds, 'G')).toBe('N'); expect(cho(ds, 'T', 'l9d').distanceTo(cho(ds, 'N', 'l1-1t'))).toBeLessThan(1e-6); });
  it('thay SG90 bằng MG90S vẫn giữ chỗ nối; thay bằng MG996R thì tách và nói rõ', () => {
    const ds = tay(), a = R.doiMon(ds, 'S', mon('S', 'servo-mg90s')); expect(a.tach).toEqual([]); expect(R.cum(a.ds, 'G').size).toBe(4);
    const b = R.doiMon(ds, 'S', mon('S', 'servo-mg996r')); expect(b.tach.length).toBe(2); expect(b.tach.join()).toContain('vít'); expect(b.tach.join()).toContain('răng'); expect(b.ds.length).toBe(4);
    const c = R.doiMon(ds, 'G', { loai: 'gia-dung-nho', kt: { ...ds[0].kt, a: 40 } }); expect(c.tach[0]).toContain('không trùng');
  });
  it('mặt động cơ chỉ xoay từng nửa vòng; đếm lỗ trùng nhau', () => {
    const ds = tay(), m = ds.find((x) => x.id === 'S')!, d = R.timDiem(ds[0], 'hoc-t')!, e = R.timDiem(m, 'tai-d')!; expect(R.chinhGan({ ...m.gan!, goc: 100 }, d, e).goc).toBe(-180); expect(R.loTrung(ds, 'T')).toBeGreaterThanOrEqual(2); expect(R.loTrung(gan([mon('A', 'tam-khung'), mon('E', 'esp32', { ren: '3' })], 'E.l1d', 'A.l1-1t'), 'E')).toBe(1);
  });
});

describe('Robot mẫu và tệp', () => {
  it('cánh tay: một cụm, 3 khớp servo, xoay khớp eo thì tay gắp quét vòng quanh trục', () => {
    const ds = canhTay(); expect(R.cum(ds, ds[0].id).size).toBe(ds.length); expect(ds.filter((m) => m.gan?.khop.kieu === 'xoay').length).toBe(3); for (const m of ds) if (m.gan && R.timDiem(m, m.gan.diemCon)!.loai === 'lo' && !['bu-long', 'vit'].includes(m.loai)) expect(R.loTrung(ds, m.id), m.id).toBeGreaterThanOrEqual(2);
    const h = R.hopCum(ds, ds.map((m) => m.id)); expect(h.min.z).toBeCloseTo(0, 1); expect(h.max.z).toBeGreaterThan(150);
  });
  it('xe: hai bánh và bi cầu cùng chạm bàn, bánh lăn quanh trục nằm ngang, đối xứng hai bên', () => {
    const ds = xeHaiBanh(); expect(R.cum(ds, ds[0].id).size).toBe(ds.length); const w = R.theGioi(ds), day = (id: string) => hopBao(ds.find((m) => m.id === id)!.loai, ds.find((m) => m.id === id)!.kt).clone().applyMatrix4(w.get(id)!);
    const b = ds.filter((m) => m.loai === 'banh-xe-nho').map((m) => day(m.id)); for (const x of [...b, day(ds.find((m) => m.loai === 'bi-cau')!.id)]) expect(Math.abs(x.min.z)).toBeLessThan(0.6); expect(b[0].max.y + b[1].min.y).toBeCloseTo(0, 1); expect(b[0].max.x - b[1].max.x).toBeCloseTo(0, 3);
    expect(b.map((x) => Math.round(x.max.y - x.min.y))).toEqual([7, 7]); const san = day(ds[0].id), bi = day(ds.find((m) => m.loai === 'bi-cau')!.id); expect(b[0].min.y).toBeGreaterThan(san.max.y); expect(bi.min.y + bi.max.y).toBeCloseTo(0, 1); // bánh nằm ngoài sàn, bi ở giữa
  });
  it('sao lưu rồi mở lại y nguyên; tệp hỏng, tệp mạch điện bị từ chối; chỗ nối sai được tách ra', () => {
    for (const m of MAU) { const ds = m.tao(), r = docTep(xuatTep(m.ten, ds)); expect(moi(r.mon)).toEqual(moi(ds)); expect(r.mon.map((x) => x.gan?.cha)).toEqual(ds.map((x) => x.gan?.cha)); }
    expect(() => docTep('x')).toThrow('không đọc được'); expect(() => docTep('{"ungDung":"M-Lab","linhKien":[],"day":[]}')).toThrow('phòng Điện tử'); expect(() => docTep('{"ungDung":"M-Lab Robot","phienBan":5}')).toThrow('mới hơn'); expect(() => docTep('{"ungDung":"M-Lab Robot","phienBan":1,"mon":[{"id":"a","loai":"la"}]}')).toThrow('hỏng'); expect(() => docTepDien(xuatTep('a', []))).toThrow('không phải tệp sao lưu của M-Lab');
    const ds = canhTay(), v = ds.map((m, i) => (i === 0 ? { ...m, gan: { ...ds[1].gan!, cha: ds[1].id, diemCha: 'de2d', diemCon: 'l1-1t' } } : m)); expect(R.chuanHoa(v).filter((m) => !m.gan).length).toBeGreaterThan(0);
    expect(R.chuanHoa([{ ...mon('S', 'servo-sg90', { dai: 9999 }) }])[0].kt.dai).toBe(23.1);
  });
});

describe('Xuyên nhau, servo kéo ngón, ốc vít', () => {
  it('hai mẫu không có chỗ nào xuyên nhau và bắt đủ ốc', () => {
    for (const m of MAU) {
      const ds = m.tao(); expect(timCham(ds)).toEqual([]);
      // Mỗi mặt lắp động cơ, mỗi chỗ ghép bằng lỗ đều có vít đi qua đủ số lỗ
      const w = R.theGioi(ds), vit = ds.filter((x) => ['bu-long', 'vit'].includes(x.loai)).map((x) => ({ p: new Vector3().applyMatrix4(w.get(x.id)!), n: new Vector3(0, 0, 1).transformDirection(w.get(x.id)!), dai: Number(x.kt.dai), ren: Number(x.kt.ren) }));
      const qua = (x: Mon, id: string) => { const d = R.timDiem(x, id)!, p = new Vector3(...d.p).applyMatrix4(w.get(x.id)!); return vit.some((v) => { const e = p.clone().sub(v.p), t = e.dot(v.n); return v.ren === d.co && t < 0.1 && t > -v.dai - 0.1 && e.addScaledVector(v.n, -t).length() < 0.5; }); };
      for (const x of ds) { if (x.loai.startsWith('servo-')) for (const d of R.diemCua(x).filter((d) => /^e\dt$/.test(d.id))) expect(qua(x, d.id), `${x.id} ${d.id}`).toBe(true); if (x.loai === 'dong-co-n20') for (const d of ['v1', 'v2']) expect(qua(x, d), x.id).toBe(true); if (/^(gia-|bi-cau)/.test(x.loai)) for (const d of R.diemCua(x).filter((d) => /^(de|l)\dt$/.test(d.id))) expect(qua(x, d.id), `${x.id} ${d.id}`).toBe(true); if (x.loai === 'esp32') for (const d of ['l1t', 'l2t', 'l3t', 'l4t']) expect(qua(x, d), d).toBe(true); if (x.loai === 'tay-gap') for (const d of ['l1t', 'l2t', 'v1t', 'v2t', 'giua']) expect(qua(x, d), d).toBe(true); }
      expect(ds.filter((x) => x.loai === 'bu-long').length).toBe(ds.filter((x) => x.loai === 'dai-oc').length);
    }
  });
  it('báo đúng cặp xuyên nhau và độ sâu; chạm sát thì không báo', () => {
    const tam = (id: string, p: V3) => mon(id, 'tam-khung', { dai: 50, rong: 50, day: 4 }, p);
    expect(timCham([tam('A', [0, 0, 0]), tam('B', [0, 0, 4])])).toEqual([]); const [c] = timCham([tam('A', [0, 0, 0]), tam('B', [7, 3, 2.5])]); expect([c.a, c.b]).toEqual(['A', 'B']); expect(c.sau).toBeGreaterThan(1.2); expect(c.sau).toBeLessThan(1.8);
    const q = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2); expect(timCham([tam('A', [0, 0, 0]), { ...tam('B', [0, 0, 0]), q: [q.x, q.y, q.z, q.w] }]).length).toBe(1);
    // Bu lông trong lỗ thì được, đâm vào chỗ không có lỗ thì báo
    const bl = (p: V3) => mon('V', 'bu-long', { ren: '3', dai: 10 }, p); expect(timCham([tam('A', [0, 0, 0]), bl([0, 0, 4])])).toEqual([]); expect(timCham([tam('A', [0, 0, 0]), bl([5, 5, 4])]).length).toBe(1); expect(timCham([tam('A', [0, 0, 0]), bl([0, 0, 2])]).length).toBe(1);
    expect(timCham([mon('S', 'servo-sg90'), mon('T', 'servo-mg996r', {}, [10, 5, 0])])[0].sau).toBeGreaterThan(5); expect(timCham([mon('S', 'servo-sg90'), mon('T', 'servo-mg996r', {}, [60, 0, 0])])).toEqual([]);
  });
  it('mọi cặp lắp đúng kiểu đều không bị báo xuyên nhau', () => {
    const cap: [string, string, string, string, KT?, KT?][] = [['servo-sg90', 'truc', 'canh-servo-nho', 'rang'], ['servo-mg90s', 'truc', 'canh-servo-nho', 'rang'], ['servo-mg996r', 'truc', 'canh-servo-to', 'rang'], ['servo-sg90', 'tai-d', 'gia-l-nho', 'hoc-t'], ['servo-sg90', 'tai-t', 'gia-l-nho', 'hoc-s'], ['servo-mg90s', 'tai-d', 'gia-dung-nho', 'hoc-t'], ['servo-mg996r', 'tai-d', 'gia-dung-to', 'hoc-t'], ['servo-mg996r', 'tai-d', 'gia-l-to', 'hoc-t'], ['dong-co-n20', 'mat', 'gia-n20', 'hoc-s'], ['dong-co-buoc', 'mat', 'gia-nema17', 'hoc-s'], ['dong-co-28byj', 'mat', 'gia-28byj', 'hoc-s'], ['banh-xe', 'trong', 'dong-co-n20', 'truc'], ['khop-noi', 'lo1', 'dong-co-buoc', 'truc'], ['con-truot', 'lo1', 'truc', 'dau1'], ['mat-bich', 'lo', 'truc', 'dau2'], ['dai-oc', 'ren', 'bu-long', 'ren'], ['vit', 'than', 'dong-co-buoc', 'v1', { ren: '3', dai: 6 }], ['servo-sg90', 'tai-t', 'tay-gap', 'hoc-s'], ['servo-mg90s', 'tai-t', 'tay-gap', 'hoc-s'], ['servo-mg90s', 'tai-d', 'canh-tay', 'hoc-t']];
    for (const [a, da, b, db, ka, kb] of cap) expect(timCham(gan([mon('B', b, kb), mon('A', a, ka)], `A.${da}`, `B.${db}`)), `${a} + ${b}`).toEqual([]);
  });
  it('servo kéo ngón: 180 độ mở 40 mm, ngón không đụng nhau hay đụng bàn tay; lắp sai chỗ thì nói lý do', () => {
    for (const sv of ['servo-sg90', 'servo-mg90s']) { const ds = gan([mon('T', 'tay-gap'), mon('S', sv)], 'S.tai-t', 'T.hoc-s'); expect((servoKeo(ds, ds[0]) as any).servo?.id, sv).toBe('S'); for (const mo of [0, 5, 20, 40]) expect(timCham(ds.map((m) => (m.id === 'T' ? { ...m, kt: { ...m.kt, mo } } : m))), `${sv} ${mo}`).toEqual([]); const nguoc = ds.map((m) => (m.id === 'S' ? { ...m, gan: { ...m.gan!, goc: 180 } } : m)); expect((servoKeo(nguoc, ds[0]) as any).loi).toContain('Xoay chỗ lắp'); }
    const tren = gan([mon('T', 'tay-gap'), mon('S', 'servo-sg90')], 'S.tai-d', 'T.hoc-t'); expect((servoKeo(tren, tren[0]) as any).loi).toContain('mặt dưới bàn tay'); expect((servoKeo([mon('T', 'tay-gap')], mon('T', 'tay-gap')) as any).loi).toContain('Chưa có servo');
    expect(moTuGoc(180)).toBeCloseTo(40.2, 1); expect(gocTuMo(moTuGoc(77))).toBeCloseTo(77); expect(timLoai('tay-gap')!.dong!({ ...ktMacDinh(timLoai('tay-gap')!), mo: moTuGoc(90) })[0].goc).toBeCloseTo(90);
  });
  it('bài lưu bằng bản cũ vẫn mở được, cỡ mới lấy số của bản cũ', () => {
    const { le: _, ...kt } = { ...ktMacDinh(timLoai('canh-servo-nho')!), tay: 15, buoc: 6 } as KT, { ren: __, ...bo } = ktMacDinh(timLoai('esp32')!); const [c, e] = R.chuanHoa([{ ...mon('C', 'canh-servo-nho'), kt }, { ...mon('E', 'esp32'), kt: bo }]);
    expect(c.kt.le).toBe(3); expect(R.timDiem(c, 'l1t')!.p[0]).toBe(12); expect(R.timDiem(c, 'l2t')!.p[0]).toBe(6); expect(e.kt.ren).toBe('3');
  });
  it('tấm khung khoan thêm đúng cụm lỗ của bo Uno', () => {
    let ds = gan([mon('K', 'tam-khung', { khoan1: 'uno' }), mon('U', 'arduino-uno')], 'U.l1d', 'K.k1-1t'); expect(R.loTrung(ds, 'U')).toBe(4); expect(new Set(R.diemCua(ds[0]).map((d) => d.id)).size).toBe(R.diemCua(ds[0]).length);
  });
});
