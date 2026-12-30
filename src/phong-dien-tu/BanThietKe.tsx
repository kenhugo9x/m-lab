import { Background, BackgroundVariant, ConnectionMode, ReactFlow, useReactFlow, type AriaLabelConfig } from '@xyflow/react';
import { useEffect, useRef } from 'react';
import { timLinhKien } from '../linh-kien/danh-muc';
import { dungKho } from '../trang-thai';
import { BieuTuong } from '../giao-dien/BieuTuong';
import { DayDien } from './DayDien';
import { NutLinhKien } from './NutLinhKien';

/** Chừa chỗ cho thanh công cụ và nút thu phóng. */
const LE = { top: '76px', left: '24px', right: '64px', bottom: '44px' } as const;
const LOAI_NUT = { lk: NutLinhKien };
const LOAI_DAY = { day: DayDien };
const NHAN: Partial<AriaLabelConfig> = {
  'node.a11yDescription.default': 'Nhấn Enter hoặc phím cách để chọn linh kiện. Dùng phím mũi tên để di chuyển, Delete để xóa.',
  'node.a11yDescription.keyboardDisabled': 'Nhấn Enter hoặc phím cách để chọn linh kiện.',
  'node.a11yDescription.ariaLiveMessage': ({ x, y }: { x: number; y: number }) => `Đã di chuyển linh kiện đến ${x}, ${y}`,
  'edge.a11yDescription.default': 'Nhấn Enter hoặc phím cách để chọn dây. Nhấn Delete để xóa.',
};

export function BanThietKe() {
  const s = dungKho();
  const rf = useReactFlow();
  const khung = useRef<HTMLDivElement>(null);
  const coChon = s.nut.some((n) => n.selected);
  const coChonDay = s.day.some((d) => d.selected);
  const vua = () => void rf.fitView({ padding: LE, maxZoom: 1.4, duration: 250 });

  useEffect(() => { if (!dungKho.getState().nut.length) return; const t = setTimeout(() => void rf.fitView({ padding: LE, maxZoom: 1.2 }), 80); return () => clearTimeout(t); }, [s.id, rf]);

  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea,dialog')) return;
      const k = e.key.toLowerCase();
      const kho = dungKho.getState();
      const lenh = e.ctrlKey || e.metaKey;
      if (lenh && k === 'z') { e.preventDefault(); e.shiftKey ? kho.lamLai() : kho.hoanTac(); }
      else if (lenh && k === 'y') { e.preventDefault(); kho.lamLai(); }
      else if (lenh && k === 'd') { e.preventDefault(); kho.nhanDoi(); }
      else if (k === 'delete' || k === 'backspace') kho.xoaChon();
      else if (k === 'escape') kho.huyNoi();
      else if (k === 'r' && !lenh) kho.xoayChon();
    };
    addEventListener('keydown', phim);
    return () => removeEventListener('keydown', phim);
  }, []);

  const n = s.dangNoi && s.nut.find((x) => x.id === s.dangNoi!.lk);
  const chan = n && timLinhKien(n.data.loai)?.chan.find((p) => p.id === s.dangNoi!.chan);

  return (
    <div className={`ban${s.dangNoi ? ' cho-noi' : ''}`} ref={khung} data-vung="ban">
      <ReactFlow
        nodes={s.nut} edges={s.day} nodeTypes={LOAI_NUT} edgeTypes={LOAI_DAY}
        onNodesChange={s.doiNut} onEdgesChange={s.doiDay}
        onNodeDragStart={s.ghiNho}
        onConnect={(c) => c.sourceHandle && c.targetHandle && s.noi({ lk: c.source, chan: c.sourceHandle }, { lk: c.target, chan: c.targetHandle })}
        connectionMode={ConnectionMode.Loose} connectOnClick={false} connectionRadius={14}
        deleteKeyCode={null} minZoom={0.2} maxZoom={4} snapToGrid snapGrid={[10, 10]}
        zoomOnDoubleClick={false} ariaLabelConfig={NHAN}
        forceColorMode="light"
        connectionLineStyle={{ stroke: '#d98a00', strokeWidth: 3.5 }}
      >
        <Background variant={BackgroundVariant.Lines} gap={50} color="var(--ke)" />
      </ReactFlow>

      {!s.nut.length && s.sanSang && (
        <div className="trong"><b>Bàn thiết kế đang trống</b><span>Mở “Linh kiện” rồi bấm vào một món để đặt lên bàn.</span></div>
      )}
      {chan && (
        <div className="dang-noi-bao" role="status">
          <span>Đang nối từ <b>{n!.data.ten}: {chan.ten}</b>. Bấm chân thứ hai.</span>
          <button onClick={s.huyNoi}>Hủy</button>
        </div>
      )}
      <div className="thanh-cong-cu" role="toolbar" aria-label="Công cụ bàn thiết kế">
        <button onClick={s.hoanTac} disabled={!s.truoc.length} aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)"><BieuTuong ten="hoan-tac" /></button>
        <button onClick={s.lamLai} disabled={!s.sau.length} aria-label="Làm lại" title="Làm lại (Ctrl+Y)"><BieuTuong ten="lam-lai" /></button>
        <i />
        <button onClick={s.xoayChon} disabled={!coChon} aria-label="Xoay" title="Xoay 90° (R)"><BieuTuong ten="xoay" /></button>
        <button onClick={s.nhanDoi} disabled={!coChon} aria-label="Nhân đôi" title="Nhân đôi (Ctrl+D)"><BieuTuong ten="nhan-doi" /></button>
        <button onClick={s.xoaChon} disabled={!coChon && !coChonDay} aria-label="Xóa" title="Xóa (Delete)"><BieuTuong ten="xoa" /></button>
      </div>
      <div className="thu-phong" role="toolbar" aria-label="Thu phóng">
        <button onClick={() => void rf.zoomIn({ duration: 150 })} aria-label="Phóng to" title="Phóng to"><BieuTuong ten="cong" /></button>
        <button onClick={() => void rf.zoomOut({ duration: 150 })} aria-label="Thu nhỏ" title="Thu nhỏ"><BieuTuong ten="tru" /></button>
        <button onClick={vua} aria-label="Xem toàn bộ" title="Xem toàn bộ"><BieuTuong ten="vua" /></button>
      </div>
    </div>
  );
}
