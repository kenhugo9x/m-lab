import { timLinhKien } from '../linh-kien/danh-muc';
import { MAU_DAY, dungKho } from '../trang-thai';

/** Thanh sửa nhanh khi chọn một dây: đổi màu, đổi đầu nối, xóa. */
export function ThanhDay() {
  const s = dungKho();
  const chon = s.day.filter((d) => d.selected);
  if (chon.length !== 1 || s.nut.some((n) => n.selected)) return null;
  const d = chon[0];
  const dau = (id: string, chan: string) => { const n = s.nut.find((x) => x.id === id)!; return { ten: n.data.ten, chan: timLinhKien(n.data.loai)!.chan.find((c) => c.id === chan)!.ten }; };
  const [a, b] = [dau(d.source, d.sourceHandle!), dau(d.target, d.targetHandle!)];
  return (
    <div className="thanh-day" role="group" aria-label="Sửa dây">
      <span>Dây từ <b>{a.ten}: {a.chan}</b> đến <b>{b.ten}: {b.chan}</b></span>
      <div className="mau-day">{MAU_DAY.map(([m, t]) => <button key={m} style={{ background: m }} aria-label={`Dây màu ${t}`} aria-pressed={d.data!.mau === m} onClick={() => s.doiMau(d.id, m)} />)}</div>
      <div className="hang-nut"><button onClick={() => s.doiDau(d.id, 'source')}>Đổi đầu {a.ten}</button><button onClick={() => s.doiDau(d.id, 'target')}>Đổi đầu {b.ten}</button><button className="nguy" onClick={s.xoaChon}>Xóa dây</button></div>
    </div>
  );
}
