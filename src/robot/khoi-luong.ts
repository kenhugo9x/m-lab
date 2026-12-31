import { Matrix4, Quaternion, Euler, Vector3 } from 'three';
import { timLoai } from './danh-muc';
import { maTranDong } from './hinh';
import { SO_LIEU, soLieu } from './so-lieu';
import type { Khoi, KT, Mon, V3, VatLieu } from './kieu';

/* Mỗi món nặng bao nhiêu gam và số đó ở đâu ra. Có số cân thì dùng số cân, có số của hãng thì dùng số của hãng, còn lại lấy thể tích nhân khối lượng riêng. */
const BANG = 'https://engineeringtoolbox.com/density-solids-d_1265.html';
export const VAT_LIEU: Record<VatLieu, { ten: string; rho: number; link: string }> = {
  nhua: { ten: 'Nhựa in 3D (PLA)', rho: 1.24, link: 'https://all3dp.com/2/pla-density-what-s-the-density-of-pla-filament-plastic/' },
  mica: { ten: 'Mica', rho: 1.19, link: BANG }, go: { ten: 'Gỗ ép', rho: 0.54, link: BANG }, nhom: { ten: 'Nhôm', rho: 2.7, link: BANG }, thep: { ten: 'Thép', rho: 7.82, link: BANG },
};
export const NHAN_UOC = 'ƯỚC LƯỢNG – CẦN CÂN THỰC TẾ';
export const RHO_MIN = 0.01, RHO_MAX = 25, NANG_MAX = 20_000;

/** Số gam có nguồn, đúng với cỡ ban đầu của món. */
const CO_SO = Object.fromEntries(SO_LIEU.filter((x) => x.ten === 'Khối lượng').map((x) => [x.loai, { g: x.gia, nguon: x.xm === 'hang' ? ('hang' as const) : ('tham-khao' as const), link: x.link }]));
/** Hộp pin có thêm bốn viên pin bên trong. */
const themTrong = (m: Mon) => (m.loai === 'hop-pin' && m.kt.pin !== 'khong' ? 4 * soLieu('hop-pin', 'Khối lượng 1 viên pin AA')[0].gia : 0);
/** Vật liệu ban đầu của những món phải ước lượng. Không ghi ở đây là nhựa in 3D. */
const VL_DAU: Record<string, VatLieu> = { 'hop-gap': 'go', vit: 'thep', 'bu-long': 'thep', 'dai-oc': 'thep', truc: 'thep', 'canh-servo-to': 'nhom', 'khop-noi': 'nhom', 'mat-bich': 'nhom' };
/** Bo mạch không có số của hãng: sợi thủy tinh, đồng và linh kiện, M-Lab tự chọn 2 g/cm³. */
const RHO_BO = 2;

/** Thể tích (mm³) và tâm của một khối, tính bằng công thức hình học. */
function theTich(k: Khoi): { v: number; tam: V3 } {
  if (k.k === 'hop') return { v: k.s[0] * k.s[1] * k.s[2], tam: [0, 0, k.s[2] / 2] };
  if (k.k === 'bi') return { v: (Math.PI * k.d ** 3) / 6, tam: [0, 0, 0] };
  if (k.k === 'tru') { const a = k.d, b = k.d2 ?? k.d, t = a * a + a * b + b * b, c = k.canh ?? 0, s = c > 2 ? (c / 2) * Math.sin((2 * Math.PI) / c) : Math.PI; return { v: (s * k.h * t) / 12, tam: [0, 0, (k.h * (a * a + 2 * a * b + 3 * b * b)) / (4 * t)] }; }
  const [d, r, day] = k.s, b = k.tron ? 0 : Math.max(0, Math.min(k.bo ?? 0, d / 2, r / 2)); let s = k.tron ? (Math.PI * d * d) / 4 : d * r - (4 - Math.PI) * b * b, mx = 0, my = 0;
  for (const [x, y, q] of k.lo ?? []) { const a = (Math.PI * q * q) / 4; s -= a; mx -= a * x; my -= a * y; }
  for (const [x, y, a, c] of k.khe ?? []) { s -= a * c; mx -= a * c * x; my -= a * c * y; }
  return s > 0 ? { v: s * day, tam: [mx / s, my / s, day / 2] } : { v: 0, tam: [0, 0, day / 2] };
}
const DO = Math.PI / 180, MOT = new Vector3(1, 1, 1);
/** Thể tích cả món (cm³) và trọng tâm trong hệ tọa độ của món, coi như chất liệu đều. */
export function hinhKhoi(loai: string, kt: KT): { cm3: number; tam: V3 } {
  const l = timLoai(loai)!, tong = new Vector3(), p = new Vector3(); let v = 0;
  const them = (k: Khoi, ngoai?: Matrix4) => {
    if (k.mem) return; const t = theTich(k); if (!t.v) return;
    p.set(...t.tam).applyMatrix4(new Matrix4().compose(new Vector3(...(k.p ?? [0, 0, 0])), new Quaternion().setFromEuler(new Euler(...(k.r ?? [0, 0, 0]).map((g) => g * DO) as V3, 'ZYX')), MOT)); if (ngoai) p.applyMatrix4(ngoai);
    v += t.v; tong.addScaledVector(p, t.v);
  };
  l.hinh(kt).forEach((k) => them(k)); l.dong?.(kt).forEach((d) => { const m = maTranDong(d); d.hinh.forEach((k) => them(k, m)); });
  return { cm3: v / 1000, tam: v ? tong.divideScalar(v).toArray() : [0, 0, 0] };
}

export interface KhoiLuong {
  g: number;
  /** nhap: người dùng cân rồi nhập. uoc: thể tích nhân khối lượng riêng. */
  nguon: 'nhap' | 'hang' | 'tham-khao' | 'uoc';
  link?: string;
  /** Một câu nói số này từ đâu */
  noi: string;
  cm3: number; tam: V3;
  vl: VatLieu | null; rho: number;
  /** Chọn được vật liệu: món không có số gam của hãng */
  doiVl: boolean;
}
const viet = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
const nho = new WeakMap<Mon, KhoiLuong>(), nhoKt = new WeakMap<KT, KhoiLuong['tam']>();
function tinh(m: Mon): KhoiLuong {
  const l = timLoai(m.loai)!, { cm3, tam } = hinhKhoi(m.loai, m.kt), so = CO_SO[m.loai] as (typeof CO_SO)[string] | undefined, bo = m.loai === 'esp32';
  const vl = m.rho !== undefined ? null : m.vl ?? (bo ? null : VL_DAU[m.loai] ?? 'nhua'), rho = m.rho ?? (vl ? VAT_LIEU[vl].rho : RHO_BO), chung = { cm3, tam, vl, rho, doiVl: !so };
  if (m.nang !== undefined) return { ...chung, g: m.nang, nguon: 'nhap', noi: 'Bạn cân món thật rồi nhập.' };
  if (so) {
    const goc = Object.fromEntries(l.kichThuoc.map((k) => [k.id, k.macDinh])) as KT, doi = l.kichThuoc.some((k) => k.kieu === 'so' && !k.khop && !['rpm', 'tiSo'].includes(k.id) && Math.abs(Number(m.kt[k.id]) - Number(k.macDinh)) > 0.05), g = so.g + themTrong(m);
    if (!doi || m.loai === 'bi-cau') return { ...chung, g, nguon: so.nguon, link: so.link, noi: so.nguon === 'hang' ? 'Số của nhà sản xuất.' : 'Số từ nơi bán hoặc bảng dữ liệu.' };
    return { ...chung, g: (g * cm3) / hinhKhoi(m.loai, { ...goc, ...(m.kt.pin !== undefined && { pin: m.kt.pin }) }).cm3, nguon: 'uoc', link: so.link, noi: `Bạn đã đổi cỡ, nên tính theo tỉ lệ từ số ${viet(g)} g của cỡ ban đầu.` };
  }
  return { ...chung, g: cm3 * rho, nguon: 'uoc', ...(vl && { link: VAT_LIEU[vl].link }), noi: `Thể tích ${viet(cm3)} cm³ × khối lượng riêng ${viet(rho)} g/cm³${m.rho !== undefined ? ' bạn nhập' : vl ? '' : ' do M-Lab tự chọn cho bo mạch'}.${vl === 'nhua' ? ' Tính như in đặc, in rỗng bên trong thì nhẹ hơn.' : ''}` };
}
export function khoiLuong(m: Mon): KhoiLuong { let k = nho.get(m); if (!k) nho.set(m, (k = tinh(m))); return k; }
/** Trọng tâm riêng của món. Tay gắp đang mở thì ngón dời ra, chênh rất ít nên tính theo độ mở đang lưu. */
export const tamMon = (m: Mon): V3 => { let t = nhoKt.get(m.kt); if (!t) nhoKt.set(m.kt, (t = khoiLuong(m).tam)); return t; };
export const laThat = (k: KhoiLuong) => k.nguon === 'nhap' || k.nguon === 'hang';
export const tongNang = (ds: Mon[]) => ds.reduce((s, m) => s + khoiLuong(m).g, 0);
