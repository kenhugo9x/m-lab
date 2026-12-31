import { Background, BackgroundVariant, ConnectionMode, ReactFlow, useReactFlow, type AriaLabelConfig, type Viewport } from '@xyflow/react';
import { useEffect, useRef, useState, type MouseEvent as ME } from 'react';
import { timLinhKien } from '../linh-kien/danh-muc';
import { ThanhCamBien } from '../giao-dien/ThanhCamBien';
import { bamChan, chay, dung, dungMay, tamDung, tiepTuc } from '../mo-phong';
import { dungKho } from '../trang-thai';
import { BieuTuong } from '../giao-dien/BieuTuong';
import { ChonChan, chanGan, type ChanGan } from './ChonChan';
import { DayDien } from './DayDien';
import { ThanhDay } from './ThanhDay';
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

export function BanThietKe({ moKetQua, bangMo }: { moKetQua(): void; bangMo: boolean }) {
  const s = dungKho();
  const { trangThai, bao, loi } = dungMay();
  const dangChay = trangThai !== 'dung';
  const rf = useReactFlow();
  const khung = useRef<HTMLDivElement>(null);
  const coChon = s.nut.some((n) => n.selected);
  const coChonDay = s.day.some((d) => d.selected);
  const [ganNhau, datGanNhau] = useState<ChanGan[]>([]);
  /** Ngón tay to hơn chân linh kiện: chạm gần chân nào thì nhận chân đó, nhiều chân sát nhau thì hỏi lại. */
  const chamGan = (e: ME) => {
    if ((e.nativeEvent as PointerEvent).pointerType !== 'touch' || !(e.target as Element).closest('.react-flow')) return;
    const kho = dungKho.getState(), trung = !!(e.target as Element).closest('.chan');
    if (kho.khoa && !trung) return;
    const ds = chanGan(kho.nut, rf.flowToScreenPosition, e.clientX, e.clientY, trung || kho.dangNoi ? 24 : 12);
    const cu = kho.dangNoi, khac = cu ? ds.filter((c) => c.lk !== cu.lk || c.chan !== cu.chan) : ds;
    const chon = khac.length ? khac : ds;
    if (!chon.length) return;
    e.stopPropagation(); e.preventDefault();
    const sat = chon.filter((c) => c.xa - chon[0].xa < 12);
    if (sat.length > 1) datGanNhau(sat.slice(0, 6)); else bamChan(chon[0]);
  };
  useEffect(() => datGanNhau([]), [s.dangNoi, s.nut, s.khoa]);
  const vua = () => void rf.fitView({ padding: LE, maxZoom: 1.4, duration: 250 });

  useEffect(() => { if (!dungKho.getState().nut.length) return; const t = setTimeout(() => void rf.fitView({ padding: LE, maxZoom: 1.2 }), 80); return () => clearTimeout(t); }, [s.id, rf]);

  useEffect(() => () => dung(), []);
  // Trên máy tính, bảng Kết quả cao lên khi chạy và che bớt bàn, nên thu mạch vừa lại
  useEffect(() => { if (trangThai !== 'chay' || innerWidth < 900) return; const t = setTimeout(vua, 60); return () => clearTimeout(t); }, [trangThai]);

  // Trên điện thoại, bảng mở ra thì bàn thu lại phía trên: thu mạch cho vừa, đóng bảng thì trả về góc nhìn cũ
  const gocNhin = useRef<{ cu: Viewport; moi?: Viewport } | null>(null);
  useEffect(() => {
    if (innerWidth >= 900) return;
    const g = gocNhin.current;
    if (!bangMo) {
      // Đang chờ chân thứ hai thì cần thấy mọi chân, không trả về góc nhìn cũ
      if (g && dungKho.getState().dangNoi) { gocNhin.current = null; const t = setTimeout(vua, 30); return () => clearTimeout(t); }
      const v = rf.getViewport();
      if (g?.moi && Math.abs(g.moi.x - v.x) + Math.abs(g.moi.y - v.y) < 2 && Math.abs(g.moi.zoom - v.zoom) < 0.01) void rf.setViewport(g.cu);
      gocNhin.current = null;
      return;
    }
    if (!dungKho.getState().nut.length) return;
    const nay: { cu: Viewport; moi?: Viewport } = (gocNhin.current = { cu: rf.getViewport() });
    const t = setTimeout(() => void rf.fitView({ padding: { ...LE, bottom: '64px' }, maxZoom: 1.2 }).then(() => {
      // Đóng bảng ngay lúc bàn đang thu thì vẫn phải trả về góc nhìn cũ
      if (gocNhin.current === nay) nay.moi = rf.getViewport(); else if (!dungKho.getState().dangNoi) void rf.setViewport(nay.cu);
    }), 60);
    return () => clearTimeout(t);
  }, [bangMo, rf]);

  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea,dialog,.soan-khoi')) return;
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

  const dem = (m: string) => bao.filter((b) => b.muc === m).length;
  const [nLoi, nCanh] = [dem('loi'), dem('canh-bao')];
  const tom = loi ? 'Chưa chạy được, bấm để xem' : trangThai !== 'chay' ? '' : nLoi || nCanh ? [nLoi && `${nLoi} lỗi`, nCanh && `${nCanh} cảnh báo`].filter(Boolean).join(', ') : bao[0]?.tieuDe ?? 'Mạch chạy bình thường';

  return (
    <div onClickCapture={chamGan} className={`ban${dangChay ? ' dang-chay' : ''}${s.dangNoi ? ' cho-noi' : ''}`} ref={khung} data-vung="ban">
      <ReactFlow
        nodes={s.nut} edges={s.day} nodeTypes={LOAI_NUT} edgeTypes={LOAI_DAY}
        onNodesChange={s.doiNut} onEdgesChange={s.doiDay}
        onNodeDragStart={s.ghiNho} onNodeDragStop={(_, n, ds) => s.thaNut([n.id, ...ds.map((x) => x.id)])}
        onConnect={(c) => c.sourceHandle && c.targetHandle && s.noi({ lk: c.source, chan: c.sourceHandle }, { lk: c.target, chan: c.targetHandle })}
        nodesDraggable={!dangChay} nodesConnectable={!dangChay}
        elevateEdgesOnSelect={false} elevateNodesOnSelect={false} connectionMode={ConnectionMode.Loose} connectOnClick={false} connectionRadius={24}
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
          <span>{s.dangNoi?.thayDay ? <>Giữ đầu <b>{n!.data.ten}: {chan.ten}</b>. Bấm chân mới cho đầu kia.</> : <>Đang nối từ <b>{n!.data.ten}: {chan.ten}</b>. Bấm chân thứ hai.</>}</span>
          <button onClick={s.huyNoi}>Hủy</button>
        </div>
      )}
      <div className="thanh-cong-cu" role="toolbar" aria-label="Công cụ bàn thiết kế">
        <button onClick={s.hoanTac} disabled={!s.truoc.length || dangChay} aria-label="Hoàn tác" title="Hoàn tác (Ctrl+Z)"><BieuTuong ten="hoan-tac" /></button>
        <button onClick={s.lamLai} disabled={!s.sau.length || dangChay} aria-label="Làm lại" title="Làm lại (Ctrl+Y)"><BieuTuong ten="lam-lai" /></button>
        <i />
        <button onClick={s.xoayChon} disabled={!coChon || dangChay} aria-label="Xoay" title="Xoay 90° (R)"><BieuTuong ten="xoay" /></button>
        <button onClick={s.nhanDoi} disabled={!coChon || dangChay} aria-label="Nhân đôi" title="Nhân đôi (Ctrl+D)"><BieuTuong ten="nhan-doi" /></button>
        <button onClick={s.xoaChon} disabled={(!coChon && !coChonDay) || dangChay} aria-label="Xóa" title="Xóa (Delete)"><BieuTuong ten="xoa" /></button>
      </div>
      <button className={`nut-chay${dangChay ? ' dung' : ''}`} disabled={!s.nut.length} onClick={() => (dangChay ? dung() : void chay())}><BieuTuong ten={dangChay ? 'dung' : 'chay'} />{trangThai === 'nap' ? 'Đang mở…' : dangChay ? 'Dừng' : 'Chạy'}</button>
      {(trangThai === 'chay' || trangThai === 'tam-dung') && <button className="nut-tam" aria-label={trangThai === 'chay' ? 'Tạm dừng' : 'Tiếp tục'} title={trangThai === 'chay' ? 'Tạm dừng' : 'Tiếp tục'} onClick={trangThai === 'chay' ? tamDung : tiepTuc}><BieuTuong ten={trangThai === 'chay' ? 'tam-dung' : 'chay'} /></button>}
      {tom && <button className={`tom-tat ${loi || nLoi ? 'loi' : nCanh ? 'canh-bao' : bao.length ? 'goi-y' : 'tot'}`} onClick={moKetQua} aria-live="polite">{tom}</button>}
      <ThanhCamBien />
      {!dangChay && !s.dangNoi && <ThanhDay />}
      {ganNhau.length > 0 && <ChonChan ds={ganNhau} chon={(c) => { datGanNhau([]); bamChan(c); }} dong={() => datGanNhau([])} />}
      <div className="thu-phong" role="toolbar" aria-label="Thu phóng">
        <button onClick={() => void rf.zoomIn({ duration: 150 })} aria-label="Phóng to" title="Phóng to"><BieuTuong ten="cong" /></button>
        <button onClick={() => void rf.zoomOut({ duration: 150 })} aria-label="Thu nhỏ" title="Thu nhỏ"><BieuTuong ten="tru" /></button>
        <button onClick={vua} aria-label="Xem toàn bộ" title="Xem toàn bộ"><BieuTuong ten="vua" /></button>
      </div>
    </div>
  );
}
