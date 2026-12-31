import { useEffect, useRef, useState, type PointerEvent as PE } from 'react';
import { khongDau } from '../giao-dien/chu';
import type { Canh } from './canh';
import { chupHinhNho } from './canh';
import { DANH_MUC, ktMacDinh, NHOM } from './danh-muc';
import { datDeGap } from './diem';
import { bao, dungRobot } from './kho';
import type { LoaiMon } from './kieu';

/** Hình nhỏ chỉ chụp một lần trong mỗi lần mở ứng dụng. */
let hinhDaChup: Record<string, string> = {};
export function ThuVienRobot({ dong, canh }: { dong(): void; canh: () => Canh | null }) {
  const [tim, datTim] = useState(''), [hinh, datHinh] = useState(hinhDaChup), [keo, datKeo] = useState<{ l: LoaiMon; x: number; y: number } | null>(null);
  const boBam = useRef(false), dangKeo = useRef(false), goc = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const g = goc.current!, chan = (e: TouchEvent) => { if (dangKeo.current) e.preventDefault(); };
    g.addEventListener('touchmove', chan, { passive: false });
    let thoi = false; const con = DANH_MUC.filter((l) => !hinhDaChup[l.loai]);
    const hen = setTimeout(() => { if (con.length) void chupHinhNho(con.map((l) => ({ loai: l.loai, kt: ktMacDinh(l) })), (loai, url) => { hinhDaChup = { ...hinhDaChup, [loai]: url }; }, () => thoi).catch(() => {}).then(() => !thoi && datHinh(hinhDaChup)); }, 60);
    return () => { thoi = true; clearTimeout(hen); g.removeEventListener('touchmove', chan); };
  }, []);
  const tu = khongDau(tim.trim()), hop = DANH_MUC.filter((l) => khongDau(`${l.ten} ${l.nhom} ${l.chucNang}`).includes(tu));
  const them = (l: LoaiMon) => { if (boBam.current) { boBam.current = false; return; } dungRobot.getState().them(l.loai); bao(`Đã đặt ${l.ten} lên bàn.`); datDeGap(dungRobot.getState().chon[0]); dong(); setTimeout(() => canh()?.vua(), 80); };
  /** Chuột: kéo ngay. Cảm ứng: giữ 0,3 giây rồi kéo, để vẫn cuộn được danh sách. Máy đang bận thì hẹn giờ đến muộn, nên xét cả thời điểm chạm. */
  const batDau = (e: PE, l: LoaiMon) => {
    if (e.button) return;
    boBam.current = false; dangKeo.current = false;
    const { pointerId, clientX: x0, clientY: y0, timeStamp: luc } = e, camUng = e.pointerType !== 'mouse';
    const vao = (x: number, y: number) => { dangKeo.current = true; boBam.current = true; datKeo({ l, x, y }); if (camUng) navigator.vibrate?.(15); };
    const hen = camUng ? setTimeout(() => vao(x0, y0), 300) : undefined;
    const di = (ev: PointerEvent) => { if (ev.pointerId !== pointerId) return; if (dangKeo.current) datKeo({ l, x: ev.clientX, y: ev.clientY }); else if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) camUng && ev.timeStamp - luc < 300 ? xong() : vao(ev.clientX, ev.clientY); };
    const xong = () => { clearTimeout(hen); removeEventListener('pointermove', di); removeEventListener('pointerup', tha); removeEventListener('pointercancel', xong); dangKeo.current = false; datKeo(null); };
    const tha = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const trung = dangKeo.current && document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.closest('[data-vung=ban],.bang'))?.closest('[data-vung=ban]');
      xong();
      if (trung) { dungRobot.getState().them(l.loai, ...(canh()?.trenBan(ev.clientX, ev.clientY) ?? [0, 0])); dong(); }
      setTimeout(() => { boBam.current = false; }, 0);
    };
    addEventListener('pointermove', di); addEventListener('pointerup', tha); addEventListener('pointercancel', xong);
  };
  const veHinh = (l: LoaiMon) => (hinh[l.loai] ? <img src={hinh[l.loai]} width={76} height={52} alt="" draggable={false} /> : <span className="cho-hinh" />);
  return (
    <div ref={goc} className={`thu-vien${keo ? ' dang-keo' : ''}`}>
      <input type="search" placeholder="Tìm linh kiện" aria-label="Tìm linh kiện" value={tim} onChange={(e) => datTim(e.target.value)} />
      <p className="chi-dan">Bấm để đặt lên bàn, hoặc giữ rồi kéo đến chỗ bạn muốn.</p>
      {NHOM.map((g) => { const ds = hop.filter((l) => l.nhom === g); return ds.length > 0 && <section key={g}><h3>{g}</h3><div className="luoi">{ds.map((l) => <button key={l.loai} className="mon" data-loai={l.loai} onPointerDown={(e) => batDau(e, l)} onClick={() => them(l)} onContextMenu={(e) => e.preventDefault()}>{veHinh(l)}<span>{l.ten}</span></button>)}</div></section>; })}
      {!hop.length && <p className="rong-khong">Không có linh kiện nào khớp với “{tim}”.</p>}
      {keo && <div className="bong-keo" style={{ left: keo.x, top: keo.y }}>{veHinh(keo.l)}</div>}
    </div>
  );
}
