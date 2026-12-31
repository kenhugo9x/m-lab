import { useReactFlow } from '@xyflow/react';
import { useEffect, useRef, useState, type PointerEvent as PE } from 'react';
import { DANH_MUC, NHOM, thongSoMacDinh } from '../linh-kien/danh-muc';
import { HinhLinhKien } from '../linh-kien/hinh';
import type { LinhKien } from '../kieu';
import { dungKho } from '../trang-thai';
import { khongDau } from './chu';

export function ThuVien({ dong }: { dong(): void }) {
  const [tim, datTim] = useState('');
  const [keo, datKeo] = useState<{ l: LinhKien; x: number; y: number } | null>(null);
  const boBam = useRef(false);
  const dangKeo = useRef(false);
  const goc = useRef<HTMLDivElement>(null);
  // Phải gắn sẵn trước khi chạm, nếu không trình duyệt sẽ coi thao tác kéo là cuộn trang
  useEffect(() => {
    const chan = (e: TouchEvent) => { if (dangKeo.current) e.preventDefault(); };
    const g = goc.current!;
    g.addEventListener('touchmove', chan, { passive: false });
    return () => g.removeEventListener('touchmove', chan);
  }, []);
  const rf = useReactFlow();
  const hop = DANH_MUC.filter((l) => khongDau(`${l.ten} ${l.nhom} ${l.moTa}`).includes(khongDau(tim.trim())));

  const datLen = (l: LinhKien, x: number, y: number, tranh = false) => {
    const p = rf.screenToFlowPosition({ x, y }, { snapToGrid: false });
    dungKho.getState().them(l.loai, p.x, p.y, tranh);
  };
  const themGiua = (l: LinhKien) => {
    if (boBam.current) { boBam.current = false; return; }
    const r = document.querySelector('[data-vung=ban]')!.getBoundingClientRect();
    datLen(l, r.x + r.width / 2, r.y + r.height / 2, true);
    if (!dungKho.getState().khoa) dungKho.getState().bao(`Đã đặt ${l.ten} lên bàn.`);
    dong();
    // Chỗ trống có thể nằm ngoài phần đang nhìn thấy, nhất là trên điện thoại: thu lại cho thấy món vừa đặt
    const id = dungKho.getState().nut.find((n) => n.selected)?.id;
    setTimeout(() => {
      const n = id && document.querySelector(`.react-flow__node[data-id="${id}"]`)?.getBoundingClientRect(), b = document.querySelector('[data-vung=ban]')?.getBoundingClientRect();
      if (n && b && (n.left < b.left + 8 || n.right > b.right - 8 || n.top < b.top + 64 || n.bottom > b.bottom - 30)) void rf.fitView({ padding: { top: '76px', left: '24px', right: '64px', bottom: '44px' }, maxZoom: 1.2, duration: 200 });
    }, 250);
  };

  /** Chuột: kéo ngay. Cảm ứng: giữ 0,3 giây rồi kéo, để vẫn cuộn được danh sách. */
  const batDau = (e: PE, l: LinhKien) => {
    if (e.button) return;
    boBam.current = false;
    const { pointerId, clientX: x0, clientY: y0 } = e;
    const camUng = e.pointerType !== 'mouse';
    dangKeo.current = false;
    const vao = (x: number, y: number) => { dangKeo.current = true; boBam.current = true; datKeo({ l, x, y }); if (camUng) navigator.vibrate?.(15); };
    const hen = camUng ? setTimeout(() => vao(x0, y0), 300) : undefined;
    const di = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      if (dangKeo.current) datKeo({ l, x: ev.clientX, y: ev.clientY });
      else if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 6) camUng ? xong() : vao(ev.clientX, ev.clientY);
    };
    const xong = () => {
      clearTimeout(hen);
      removeEventListener('pointermove', di); removeEventListener('pointerup', tha); removeEventListener('pointercancel', xong);
      dangKeo.current = false;
      datKeo(null);
    };
    const tha = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const trungBan = dangKeo.current && document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.closest('[data-vung=ban],.bang'))?.closest('[data-vung=ban]');
      xong();
      if (trungBan) { datLen(l, ev.clientX, ev.clientY); dong(); }
      setTimeout(() => { boBam.current = false; }, 0);
    };
    addEventListener('pointermove', di); addEventListener('pointerup', tha); addEventListener('pointercancel', xong);
  };

  return (
    <div ref={goc} className={`thu-vien${keo ? ' dang-keo' : ''}`}>
      <input type="search" placeholder="Tìm linh kiện" aria-label="Tìm linh kiện" value={tim} onChange={(e) => datTim(e.target.value)} />
      <p className="chi-dan">Bấm để đặt lên bàn, hoặc giữ rồi kéo đến chỗ bạn muốn.</p>
      {NHOM.map((g) => {
        const ds = hop.filter((l) => l.nhom === g);
        return ds.length > 0 && (
          <section key={g}>
            <h3>{g}</h3>
            <div className="luoi">
              {ds.map((l) => (
                <button key={l.loai} className="mon" onPointerDown={(e) => batDau(e, l)} onClick={() => themGiua(l)} onContextMenu={(e) => e.preventDefault()} data-loai={l.loai}>
                  <HinhNho l={l} /><span>{l.ten}</span>
                </button>
              ))}
            </div>
          </section>
        );
      })}
      {!hop.length && <p className="rong-khong">Không có linh kiện nào khớp với “{tim}”.</p>}
      {keo && <div className="bong-keo" style={{ left: keo.x, top: keo.y }}><HinhLinhKien loai={keo.l.loai} thongSo={thongSoMacDinh(keo.l)} /></div>}
    </div>
  );
}

function HinhNho({ l }: { l: LinhKien }) {
  const t = Math.min(72 / l.rong, 46 / l.cao, 1);
  return (
    <span className="hinh-nho"><span style={{ width: l.rong * t, height: l.cao * t }}>
      <span style={{ display: 'block', width: l.rong, height: l.cao, transform: `scale(${t})`, transformOrigin: '0 0' }}><HinhLinhKien loai={l.loai} thongSo={thongSoMacDinh(l)} /></span>
    </span></span>
  );
}
