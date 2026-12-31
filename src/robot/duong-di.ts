import { Vector3 } from 'three';
import { doanKhop, doanThang, type DoanDi } from './doan';
import { DongHoc } from './dong-hoc';
import { DongTac } from './dong-tac';
import { keCham, timCach, type BoiCanh, type Cach, type KetQuaDiem, type LoiDiem } from './giai-diem';
import { timOm } from './gap-hop';
import { canhDung, doNghieng, xemKep } from './kep';
import { hopCum } from './lap-rap';
import type { Buoc, Goc, HuongTay, Mon, TuThe, V3 } from './kieu';
import type { TrangThaiVat, XetDong } from './xet-dong';

/* Từ chỗ đang đứng tới tư thế đích: xét cả đường đi, vướng thì đổi tư thế đích hoặc nhấc tay lên cao rồi mới sang. */
export type KieuDi = 'khop' | 'thang';
export interface Chang { goc: Goc; thang: boolean }
export interface KetQuaDi extends KetQuaDiem { /** Các chặng phải đi, chặng cuối là đích */ chang: Chang[]; /** Đường tâm kẹp đi qua */ duong: V3[]; /** Từ nấc này trở đi bị vướng */ chan?: number; /** Phải nhấc tay lên cao trước */ nhac: boolean }
interface Thu { duong: V3[]; loi: LoiDiem | null; chan?: number }
const GOI_Y = 'Đi tới một điểm cao hơn ở phía trên trước, rồi mới tới điểm này.';

/** Đi thử từng nấc như lúc chạy thật: va chạm, quá tải, đổ. */
export function* diThu(c: BoiCanh, dh: DongHoc, chang: Chang[], huong: HuongTay): Generator<void, Thu> {
  let goc = c.goc, vat: TrangThaiVat = c.vat; const duong: V3[] = [dh.tam(goc)], dau = c.suc.do(goc, vat), xetDo = !c.dk.batChat && !c.dk.tatCanh;
  for (const x of chang) {
    const d: DoanDi | { loi: string } = x.thang ? doanThang(dh, c.xet.khop, goc, x.goc, huong) : doanKhop(c.xet.khop, goc, x.goc); if ('loi' in d) return { duong, loi: { loai: 'duong', chu: d.loi, goiY: 'Chọn kiểu “Quay khớp”, hoặc chọn điểm gần hơn.' } };
    let r = { goc, vat };
    for (let i = 1; i <= d.n; i++) {
      r = c.xet.gap(d.noi(i / d.n), vat); vat = r.vat; duong.push(dh.tam(r.goc)); const cham = c.xet.cham(r.goc, vat), chan = duong.length - 1, bao = (chu: string, them: Partial<LoiDiem> = {}): Thu => ({ duong, chan, loi: { loai: 'duong', chu: `Tới được đích nhưng giữa đường ${chu}.`, goiY: GOI_Y, ...them } });
      if (cham.length) return bao(keCham(c, cham), { cham });
      const nang = c.dk.tatCanh ? null : c.suc.quaTai(r.goc, vat); if (nang) return bao(`servo ${nang.servo.ten} quá tải ${Math.ceil(nang.pct!)}%`);
      if (xetDo && i % 3 === 0) { const v = c.suc.do(r.goc, vat); if (v?.viec === 'do' && !(dau?.viec === 'do' && v.cach >= dau.cach - 0.5)) return bao(`robot dễ đổ về phía ${v.phia}`, { goiY: 'Bắt chặt đế vào bàn rồi bật “Đế bắt chặt vào bàn”, hoặc chọn điểm gần thân robot hơn.' }); }
      yield;
    }
    goc = r.goc;
  }
  return { duong, loi: null };
}
/** Nhấc tay lên trên cả hai đầu rồi sang ngang, sau đó mới hạ xuống. */
function* quaTren(c: BoiCanh, dh: DongHoc, x: Cach, huong: HuongTay): Generator<void, Goc[][]> {
  const tu = dh.q(c.goc), a = dh.xuoi(tu).p, b = dh.xuoi(x.q).p, kq: Goc[][] = [];
  for (const them of [50, 100]) {
    const z = Math.max(a.z, b.z) + them, len = dh.giai(new Vector3(a.x, a.y, z), tu), sang = [huong, 'tu-chon' as const].map((h) => dh.giai(new Vector3(b.x, b.y, z), x.q, h)).find((r) => r.dat);
    if (sang) { if (len.dat) kq.push([dh.goc(len.q), dh.goc(sang.q)]); kq.push([dh.goc(sang.q)]); } yield;
  }
  return kq;
}
/** Các chỗ lùi ra khỏi `q` để hai ngón không quệt vào hộp: lùi theo chiều ngón tay, hoặc nhấc thẳng lên. */
function luiRa(dh: DongHoc, q: number[], nhac: boolean): Goc[] {
  const { p, a, b } = dh.xuoi(q), kq: Goc[] = [], len = new Vector3(0, 0, 1);
  for (const d of [45, 30, 22]) for (const h of nhac ? [len] : [a.clone().negate(), len]) { const r = dh.giai(p.clone().addScaledVector(h, d), q, { b }); if (r.dat) kq.push(dh.goc(r.q)); }
  return kq;
}
/** `hop` là hộp muốn gắp: tay mở ra, tới gần rồi tiến thẳng vào cho hai ngón ở hai bên hộp. */
export function* timDuong(c: BoiCanh, dh: DongHoc, p: V3, huong: HuongTay, kieu: KieuDi, hop?: Mon): Generator<void, KetQuaDi> {
  const nay = xemKep(c.xet, c.goc, c.vat), thang = kieu === 'thang', tay = dh.xuoi(dh.q(c.goc)); if (nay?.hop.id === hop?.id) hop = undefined;
  // Đang cầm hộp thì cố giữ nguyên độ nghiêng của tay để đặt hộp xuống cho phẳng
  const camQ = nay?.cam ? c.vat.cho[nay.hop.id]?.q ?? nay.hop.q : null, u = camQ && canhDung(camQ);
  const { ds: moi, ...kq } = hop ? yield* om(c, dh, p, hop, huong) : yield* timCach(c, dh, p, huong, nay?.cam && huong === 'tu-chon' ? { az: tay.a.dot(u!), bz: tay.b.dot(u!) } : undefined); if (kq.loi || !kq.cach) return { ...kq, chang: [], duong: [], nhac: false };
  // Đặt hộp xuống bàn mà tay buộc phải nghiêng thì hộp sẽ chênh vênh, nên không nhận những tư thế đó
  const id = nay?.cam ? nay.hop.id : '', lech = (x: Cach) => { const q = x.vat.cho[id]?.q; return !id || !q || hopCum([{ ...nay!.hop, ...x.vat.cho[id] }], [id]).min.z > 40 ? 0 : doNghieng(q); }, ds = moi.filter((x) => lech(x) < 8);
  if (!ds.length) return { ...kq, loi: { loai: 'hop', chu: `Muốn đặt ${nay!.hop.ten} ở đây, tay phải nghiêng hộp ${Math.round(Math.min(...moi.map(lech)))} độ nên hộp không nằm phẳng được.`, goiY: 'Chọn chỗ khác gần đó, hoặc dùng cánh tay nhiều khớp hơn.' }, chang: [], duong: [], nhac: false };
  const kep = dh.tay.id, them = (x: Cach): Goc => (hop ? { [kep]: x.goc[kep] } : {}), an = ds.filter((x) => !x.loi), dich = (x: Cach, t = thang): Chang => ({ goc: { ...dh.goc(x.q), ...them(x) }, thang: t }); let dau: Thu | null = null;
  const mo = (x: Cach): Chang[] => (hop ? [{ goc: { ...dh.goc(dh.q(c.goc)), ...them(x) }, thang: false }] : []);
  if (!hop) for (const x of an.slice(0, 6)) { const chang = [dich(x)], r = yield* diThu(c, dh, chang, huong); if (!r.loi) return { ...kq, cach: x, chang, duong: r.duong, nhac: false }; dau ??= r; }
  if (hop || nay) {
    const ra: (Goc | null)[] = [...(nay ? [] : [null]), ...(nay ? luiRa(dh, dh.q(c.goc), nay.cam) : [])];
    for (const x of an.slice(0, 5)) { const vao: (Goc | null)[] = hop || nay?.cam ? luiRa(dh, x.q, !hop) : [null]; for (let t = 0; t < ra.length + vao.length - 1 && t < 6; t++) for (let i = 0; i <= t; i++) if (i < ra.length && t - i < vao.length) {
      const r0 = ra[i], v0 = vao[t - i], chang: Chang[] = [...(r0 ? [{ goc: r0, thang: true }] : []), ...mo(x).map((m) => (r0 ? { ...m, goc: { ...r0, ...them(x) } } : m)), ...(v0 ? [{ goc: { ...v0, ...them(x) }, thang }] : []), dich(x, thang || !!v0)], r = yield* diThu(c, dh, chang, huong);
      if (!r.loi) return { ...kq, cach: x, chang, duong: r.duong, nhac: !hop }; dau ??= r;
    } }
  }
  for (const x of an.slice(0, 3)) for (const g of yield* quaTren(c, dh, x, huong)) for (const v of hop ? luiRa(dh, x.q, false).slice(0, 2) : [null]) { const chang = [...mo(x), ...g.map((goc) => ({ goc: { ...goc, ...them(x) }, thang })), ...(v ? [{ goc: { ...v, ...them(x) }, thang }] : []), dich(x, thang || !!v)], r = yield* diThu(c, dh, chang, huong); if (!r.loi) return { ...kq, cach: x, chang, duong: r.duong, nhac: !hop }; dau ??= r; }
  // Tay đang ở chỗ thấp, chật: về góc ban đầu của robot rồi mới sang
  const nghi = dh.goc(dh.gocNghi()), roiCho: (Goc | null)[] = [...luiRa(dh, dh.q(c.goc), true).slice(0, 1), null];
  for (const x of an.slice(0, 3)) for (const l of roiCho) for (const v of hop || nay?.cam ? luiRa(dh, x.q, !hop).slice(0, 2) : [null]) { const chang: Chang[] = [...(l ? [{ goc: l, thang: true }] : []), { goc: nghi, thang: false }, ...mo(x).map((m) => ({ ...m, goc: { ...nghi, ...them(x) } })), ...(v ? [{ goc: { ...v, ...them(x) }, thang: false }] : []), dich(x, thang || !!v)], r = yield* diThu(c, dh, chang, huong); if (!r.loi) return { ...kq, cach: x, chang, duong: r.duong, nhac: !hop }; }
  return { ...kq, loi: dau?.loi ?? { loai: 'duong', chu: `Tới được ${hop ? hop.ten : 'đích'} nhưng không có chỗ để tay gắp tiến vào.`, goiY: GOI_Y }, chang: [], duong: dau?.duong ?? [], chan: dau?.chan, nhac: false };
}
function* om(c: BoiCanh, dh: DongHoc, p: V3, hop: Mon, huong: HuongTay): Generator<void, KetQuaDiem & { ds: Cach[] }> { const { ds, loi } = yield* timOm(c, dh, p, hop, huong), cach = ds[0] ?? null; return { ds, cach, loi, tam: cach && dh.xuoi(cach.q).p.toArray(), so: ds.length, an: ds.filter((x) => !x.loi).length }; }

/** Bắt đầu chuỗi khi tay đang ở chỗ thấp: đi thẳng tới bước 1 mà vướng thì cần qua những góc nào trước. Không vướng, hoặc không có cách nào, thì trả về rỗng. */
export function duongVe(xet: XetDong, goc: Goc, vat: TrangThaiVat, buoc: Buoc, tuThe: TuThe): Goc[] {
  const thu = (qua: Goc[]) => { const ds = [...qua.map((g, i): TuThe => ({ id: `ve-${i}`, ten: '', goc: g })), tuThe], d = new DongTac(xet, goc, vat, ds.map((t) => (t === tuThe ? buoc : { tuThe: t.id, giay: 0 })), ds, false, { roi: true }); for (let i = 0; i < 4000 && d.viec === 'chay'; i++) d.buoc(1 / 30); return d.viec === 'xong'; };
  if (thu([])) return []; const nghi: Goc = Object.fromEntries(xet.khop.filter((k) => k.kieu !== 'quay').map((k) => [k.id, k.gt])); if (thu([nghi])) return [nghi];
  const dh = DongHoc.tao(xet, vat.cho); if (!('loi' in dh)) for (const l of luiRa(dh, dh.q(goc), false)) { const g = { ...goc, ...l }; if (thu([g])) return [g]; if (thu([g, nghi])) return [g, nghi]; } return [];
}
