import { dungMay } from '../mo-phong';
import { timLinhKien } from '../linh-kien/danh-muc';
import { dungKho } from '../trang-thai';
import { vietSo } from './chu';

/** Thanh kéo hiện trên bàn khi đang chạy và đã chọn một cảm biến: giả làm nóng lên, tối đi, vật lại gần... */
export function ThanhCamBien() {
  const chay = dungMay((s) => s.trangThai === 'chay');
  const chon = dungKho((s) => { const c = s.nut.filter((n) => n.selected); return c.length === 1 ? c[0] : null; });
  if (!chay || !chon?.data.loai.startsWith('cam-bien') || chon.data.loai === 'cam-bien-chuyen-dong') return null;
  const { ghiNho, chinhNhanh } = dungKho.getState();
  return (
    <div className="thanh-cam-bien" role="group" aria-label={`Điều chỉnh ${chon.data.ten}`}>
      {timLinhKien(chon.data.loai)!.thongSo.map((t) => {
        if (t.kieu !== 'so') return null;
        const v = Number(chon.data.thongSo[t.id]), log = t.max / Math.max(t.min, 1e-9) > 1000 && t.min > 0;
        const ra = (x: number) => (log ? Number((t.min * (t.max / t.min) ** (x / 1000)).toPrecision(2)) : x);
        return (
          <label key={t.id}><span>{t.ten}: <b>{vietSo(v)} {t.donVi}</b></span>
            <input type="range" min={log ? 0 : t.min} max={log ? 1000 : t.max} step={1} value={log ? (Math.log(v / t.min) / Math.log(t.max / t.min)) * 1000 : v}
              onPointerDown={ghiNho} onChange={(e) => chinhNhanh(chon.id, { [t.id]: ra(Number(e.target.value)) })} /></label>
        );
      })}
    </div>
  );
}
