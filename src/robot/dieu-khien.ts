import { layLoaiServo } from '../tinh-toan/servo';
import { timLoai } from './danh-muc';
import type { Buoc, DieuKhien, Goc, HuongTay, Mon, TuThe, V3 } from './kieu';
import { timDiem } from './lap-rap';
import { gocTuMo, moTuGoc, servoKeo } from './va-cham';

/** Một khớp cử động của robot. Mã khớp là mã của động cơ quay nó, không có động cơ thì là mã món con. */
export interface KhopDong {
  id: string;
  /** xoay: tới góc rồi giữ. truot: trượt dọc trục. gap: hai ngón tay gắp. quay: quay liên tục (động cơ DC). */
  kieu: 'xoay' | 'truot' | 'gap' | 'quay';
  /** Món mang giá trị khớp */
  con: string;
  dongCo?: Mon;
  nhan: string;
  ten: string;
  min: number; max: number; gt: number;
  /** Tốc độ lớn nhất, độ mỗi giây (mm mỗi giây với trượt và tay gắp) */
  tocDo: number;
}
export const DK_TRONG: DieuKhien = { tenKhop: {}, tuThe: [], chuoi: [], lap: false };
export const LA_SERVO = (loai?: string) => !!loai?.startsWith('servo-');
export const loaiMach = (loai: string) => loai.replace('servo-', '');
/** Khớp không có động cơ: tốc độ tự chọn, để bạn nhìn kịp. */
const TAY = { xoay: 180, truot: 60, gap: 60 };
export const donVi = (k: Pick<KhopDong, 'kieu'>) => (k.kieu === 'truot' || k.kieu === 'gap' ? 'mm' : 'độ');

const nho = new WeakMap<Mon[], KhopDong[]>();
function tinhKhop(mon: Mon[]): KhopDong[] {
  const kq: KhopDong[] = [], bang = new Map(mon.map((m) => [m.id, m]));
  for (const m of mon) if (m.gan && m.gan.khop.kieu !== 'co-dinh') {
    const cha = bang.get(m.gan.cha), dc = cha && timDiem(cha, m.gan.diemCha), dn = timDiem(m, m.gan.diemCon); if (!cha || !dc || !dn) continue;
    const { kieu, gt, min, max } = m.gan.khop, dongCo = kieu !== 'xoay' ? undefined : dc.quay ? cha : dn.quay ? m : undefined, quay = dongCo?.loai === 'dong-co-n20', nhan = `${m.ten} ${kieu === 'xoay' ? 'quay' : 'trượt'} trên ${cha.ten}`;
    kq.push({ id: (dongCo ?? m).id, kieu: quay ? 'quay' : (kieu as 'xoay' | 'truot'), con: m.id, dongCo, nhan, ten: nhan, min, max, gt, tocDo: quay ? Number(dongCo!.kt.rpm) * 6 : LA_SERVO(dongCo?.loai) ? 60 / layLoaiServo(loaiMach(dongCo!.loai)).giay : TAY[kieu as 'xoay' | 'truot'] });
  }
  for (const m of mon) if (m.loai === 'tay-gap') {
    const keo = servoKeo(mon, m), sv = 'servo' in keo ? keo.servo : undefined, nhan = sv ? `${sv.ten} kéo ngón của ${m.ten}` : `${m.ten}: mở ngón`;
    kq.push({ id: m.id, kieu: 'gap', con: m.id, dongCo: sv, nhan, ten: nhan, min: 0, max: Number(m.kt.moMax), gt: Math.min(Number(m.kt.mo), Number(m.kt.moMax)), tocDo: sv ? moTuGoc(60 / layLoaiServo(loaiMach(sv.loai)).giay) : TAY.gap });
  }
  return kq;
}
export function dsKhop(mon: Mon[], ten: Record<string, string> = {}): KhopDong[] {
  let ds = nho.get(mon); if (!ds) nho.set(mon, (ds = tinhKhop(mon)));
  return ds.map((k) => (ten[k.id] ? { ...k, ten: ten[k.id] } : k));
}
/** Các khớp ghi vào tư thế: mọi khớp trừ loại quay liên tục. */
export const khopTuThe = (ds: KhopDong[]) => ds.filter((k) => k.kieu !== 'quay');
export const gocCua = (ds: KhopDong[]): Goc => Object.fromEntries(ds.map((k) => [k.id, k.gt]));
const kep = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
/** Giữ giá trị trong giới hạn của khớp. Khớp quay liên tục thì vòng lại trong một vòng. */
export const trongHan = (k: KhopDong, v: number) => (k.kieu === 'quay' ? v % 360 : kep(v, k.min, k.max));

export type ChoVat = Record<string, Pick<Mon, 'p' | 'q'>>;
/** Robot như đang thấy trên bàn: góc đang thử và chỗ của hộp đè lên góc đã lưu. Không đổi bài. */
export function apDung(mon: Mon[], goc: Goc, vat: ChoVat = {}): Mon[] {
  const theo = new Map(dsKhop(mon).filter((k) => goc[k.id] !== undefined).map((k) => [k.con + (k.kieu === 'gap' ? '#' : ''), trongHan(k, goc[k.id])]));
  if (!theo.size && !Object.keys(vat).length) return mon;
  return mon.map((m) => {
    const g = theo.get(m.id), mo = theo.get(`${m.id}#`), v = vat[m.id]; if (g === undefined && mo === undefined && !v) return m;
    return { ...m, ...v, ...(g !== undefined && m.gan && { gan: { ...m.gan, khop: { ...m.gan.khop, gt: g } } }), ...(mo !== undefined && { kt: { ...m.kt, mo } }) };
  });
}

/* ---------- Tư thế ---------- */
export const chupTuThe = (ds: KhopDong[], goc: Goc): Goc => Object.fromEntries(khopTuThe(ds).map((k) => [k.id, Math.round(trongHan(k, goc[k.id] ?? k.gt) * 100) / 100]));
/** Đích của từng khớp hiện có. Khớp đã bị xóa thì bỏ qua, khớp mới thêm mà tư thế chưa biết thì đứng yên. */
export const dichTuThe = (ds: KhopDong[], t: TuThe): Goc => Object.fromEntries(khopTuThe(ds).filter((k) => Number.isFinite(t.goc[k.id])).map((k) => [k.id, trongHan(k, t.goc[k.id])]));
export const thieuKhop = (ds: KhopDong[], t: TuThe) => ({ thua: Object.keys(t.goc).filter((id) => !ds.some((k) => k.id === id)).length, moi: khopTuThe(ds).filter((k) => t.goc[k.id] === undefined).length });
export const tenMoi = (goc: string, ds: { ten: string }[]) => { if (!ds.some((x) => x.ten === goc)) return goc; let i = 2; while (ds.some((x) => x.ten === `${goc} ${i}`)) i++; return `${goc} ${i}`; };

/** Số giây ngắn nhất để mọi khớp kịp đi từ `tu` tới `den` với tốc độ của động cơ. Làm tròn lên 0,1 giây. */
export function giayNhoNhat(ds: KhopDong[], tu: Goc, den: Goc): { giay: number; khop?: KhopDong } {
  let giay = 0, khop: KhopDong | undefined;
  for (const k of ds) if (den[k.id] !== undefined) { const t = Math.abs(den[k.id] - (tu[k.id] ?? k.gt)) / k.tocDo; if (t > giay) { giay = t; khop = k; } }
  return { giay: Math.ceil(giay * 10 - 1e-6) / 10, khop };
}
export interface XetBuoc { loi?: string; can?: number }
/** Xét từng bước của chuỗi: tư thế còn không, thời gian có đủ không. Bước đầu đi từ góc đang đứng nên không chặn, chỉ kéo dài ra khi chạy. */
export function xetChuoi(ds: KhopDong[], tuThe: TuThe[], chuoi: Buoc[], lap: boolean, thang?: (b: Buoc, tu: Goc, den: Goc, t: TuThe) => XetBuoc | null): XetBuoc[] {
  const den = chuoi.map((b) => { const t = tuThe.find((x) => x.id === b.tuThe); return t && dichTuThe(ds, t); }), day = (i: number): Goc => { const g: Goc = {}; for (let j = 0; j <= i; j++) Object.assign(g, den[j]); return g; };
  return chuoi.map((b, i) => {
    if (!den[i]) return { loi: 'Tư thế này đã bị xóa. Hãy chọn tư thế khác hoặc bỏ bước này.' };
    if (!(i || lap)) return {};
    if (i === 0 && chuoi.length < 2) return {};
    const tu = { ...day(chuoi.length - 1), ...(i ? day(i - 1) : {}) }, x = thang?.(b, tu, den[i]!, tuThe.find((t) => t.id === b.tuThe)!); if (x) return x;
    const { giay, khop } = giayNhoNhat(ds, tu, den[i]!);
    return b.giay < giay - 1e-6 ? { can: giay, loi: `Quá nhanh: ${khop!.ten} cần ít nhất ${String(giay).replace('.', ',')} giây.` } : {};
  });
}

/* ---------- Đọc bài ---------- */
/** Phần điều khiển đọc từ kho hoặc từ tệp. Thiếu hay sai mục nào thì mục đó về mặc định, không làm hỏng robot. */
export function chuanHoaDk(tho: any): DieuKhien {
  const chu = (x: any, m = 40) => (typeof x === 'string' && x.trim() ? x.slice(0, m) : ''), vat = (x: any): Record<string, any> => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const tenKhop = Object.fromEntries(Object.entries(vat(tho?.tenKhop)).flatMap(([k, v]) => (chu(v) ? [[k, chu(v)]] : []))), thay = new Set<string>();
  const tuThe = (Array.isArray(tho?.tuThe) ? tho.tuThe : []).slice(0, 200).flatMap((t: any): TuThe[] => { if (typeof t?.id !== 'string' || thay.has(t.id)) return []; thay.add(t.id); const p = t.diem?.p, diem = Array.isArray(p) && p.length === 3 && p.every(Number.isFinite) ? { p: [p[0], p[1], p[2]] as V3, huong: (['xuong', 'ngang'].includes(t.diem.huong) ? t.diem.huong : 'tu-chon') as HuongTay } : undefined; return [{ id: t.id, ten: chu(t.ten) || 'Tư thế', goc: Object.fromEntries(Object.entries(vat(t.goc)).filter(([, v]) => Number.isFinite(v))) as Goc, ...(diem && { diem }) }]; });
  const chuoi = (Array.isArray(tho?.chuoi) ? tho.chuoi : []).slice(0, 200).flatMap((b: any): Buoc[] => (typeof b?.tuThe === 'string' ? [{ tuThe: b.tuThe, giay: Number.isFinite(b.giay) ? kep(b.giay, 0.1, 60) : 1, ...(b.thang === true && { thang: true as const }) }] : []));
  const g = tho?.ghep, noi = Object.fromEntries(Object.entries(vat(g?.noi)).flatMap(([k, c]: [string, any]) => (typeof c?.lk === 'string' ? [[k, { lk: c.lk, ten: chu(c.ten) || c.lk, loai: chu(c.loai) }]] : [])));
  return { tenKhop, tuThe, chuoi, lap: tho?.lap === true, ...(Number.isFinite(tho?.dienAp) && { dienAp: kep(tho.dienAp, 3, 8.4) }), ...(['batChat', 'tatCanh', 'tatRoi'] as const).reduce((o, k) => (tho?.[k] === true ? { ...o, [k]: true } : o), {}), ...(typeof g?.bai === 'string' && { ghep: { bai: g.bai, tenBai: chu(g.tenBai, 60) || 'Bài mạch', noi } }) };
}
export const giaTriServo = (k: KhopDong, v: number) => (k.kieu === 'gap' ? gocTuMo(v) : v);
export const tuServo = (k: KhopDong, goc: number) => (k.kieu === 'gap' ? moTuGoc(goc) : goc);
export const tenLoai = (loai: string) => timLoai(loai)?.ten ?? loai;
