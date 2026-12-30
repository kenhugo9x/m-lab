import type { BanThietKe, ChuongTrinh, Xoay } from '../kieu';
import { CAM_DUOC } from '../linh-kien/cam-bang';
import { thongSoMacDinh, timLinhKien } from '../linh-kien/danh-muc';

export const BAN_TRONG: BanThietKe = { phienBan: 3, linhKien: [], day: [] };
export const xuatTep = (ten: string, ban: BanThietKe) => JSON.stringify({ ungDung: 'M-Lab', ten, ...ban }, null, 1);

/** Bài lưu từ bản cũ: giữ nguyên mọi thứ, chỉ bổ sung thông số mới bằng giá trị mặc định. */
export function nangCap(b: BanThietKe): BanThietKe {
  return { ...b, phienBan: 3, linhKien: b.linhKien.map((l) => { const mau = timLinhKien(l.loai); return mau ? { ...l, thongSo: { ...thongSoMacDinh(mau), ...l.thongSo } } : l; }) };
}
const chuongTrinhHopLe = (c: any): c is ChuongTrinh => !!c && typeof c === 'object' && (c.blocks === undefined || (typeof c.blocks === 'object' && Array.isArray(c.blocks?.blocks))) && (c.ma === undefined || (typeof c.ma === 'string' && c.ma.length <= 200_000)) && (c.dung === undefined || c.dung === 'khoi' || c.dung === 'ma');

/** Đọc tệp sao lưu. Tệp hỏng thì báo lỗi, không nhận một nửa. */
export function docTep(chu: string): { ten: string; ban: BanThietKe } {
  let d: any;
  try { d = JSON.parse(chu); } catch { throw new Error('Tệp này không đọc được. Hãy chọn đúng tệp sao lưu của M-Lab.'); }
  if (d?.ungDung !== 'M-Lab' || !Array.isArray(d.linhKien) || !Array.isArray(d.day)) throw new Error('Đây không phải tệp sao lưu của M-Lab.');
  if (![1, 2, 3].includes(d.phienBan)) throw new Error('Tệp này được tạo từ phiên bản M-Lab mới hơn. Hãy cập nhật ứng dụng rồi thử lại.');
  const hong = () => new Error('Tệp sao lưu bị hỏng nên chưa mở được. Bài hiện tại vẫn giữ nguyên.');
  const loaiCua = new Map<string, string>();
  const linhKien = d.linhKien.map((l: any) => {
    const mau = timLinhKien(l?.loai);
    if (!mau || typeof l.id !== 'string' || loaiCua.has(l.id) || !Number.isFinite(l.x) || !Number.isFinite(l.y) || ![0, 90, 180, 270].includes(l.xoay)) throw hong();
    loaiCua.set(l.id, l.loai);
    const thongSo = thongSoMacDinh(mau);
    for (const t of mau.thongSo) {
      const v = l.thongSo?.[t.id];
      if (t.kieu === 'so' ? typeof v === 'number' && v >= t.min && v <= t.max : t.luaChon.some(([g]) => g === v)) thongSo[t.id] = v;
    }
    return { id: l.id, loai: l.loai, ten: String(l.ten ?? mau.ten).slice(0, 40), x: l.x, y: l.y, xoay: l.xoay as Xoay, thongSo, ...(chuongTrinhHopLe(l.chuongTrinh) && { chuongTrinh: l.chuongTrinh }) };
  });
  const coChan = (dau: any) => Array.isArray(dau) && !!timLinhKien(loaiCua.get(dau[0]) ?? '')?.chan.some((p) => p.id === dau[1]);
  for (const [i, l] of linhKien.entries()) {
    const c = d.linhKien[i].cam, mau = timLinhKien(l.loai)!;
    if (c && loaiCua.get(c.bang) === 'breadboard' && CAM_DUOC.has(l.loai) && mau.chan.every((p) => coChan([c.bang, c.lo?.[p.id]]))) l.cam = { bang: c.bang, lo: Object.fromEntries(mau.chan.map((p) => [p.id, c.lo[p.id]])) };
  }
  const maDay = new Set<string>();
  const day = d.day.map((k: any) => {
    if (typeof k?.id !== 'string' || maDay.has(k.id) || !coChan(k.tu) || !coChan(k.den)) throw hong();
    maDay.add(k.id);
    return { id: k.id, tu: [k.tu[0], k.tu[1]], den: [k.den[0], k.den[1]], mau: /^#[0-9a-f]{6}$/i.test(k.mau) ? k.mau : '#2f7d4f' };
  });
  return { ten: String(d.ten || 'Bài mở từ tệp').slice(0, 60), ban: { phienBan: 3, linhKien, day } };
}
