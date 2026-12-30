import * as Blockly from 'blockly/core';
import { useEffect, useRef, useState } from 'react';
import type { ChuongTrinh } from '../kieu';
import { dungKho } from '../trang-thai';
import { datBo, hopKhoi } from './dinh-nghia';
import { maArduino } from './ma-arduino';

const TRONG: ChuongTrinh = { blocks: { languageVersion: 0, blocks: [{ type: 'ml_chinh', x: 20, y: 20 }] } };

export default function SoanKhoi({ id, dong }: { id: string; dong(): void }) {
  const cho = useRef<HTMLDivElement>(null);
  const hopMa = useRef<HTMLDialogElement>(null);
  const hopTen = useRef<HTMLDialogElement>(null);
  const [ma, datMa] = useState('');
  const [hoi, datHoi] = useState<{ chu: string; tri: string; tra(v: string | null): void } | null>(null);
  const [nut] = useState(() => dungKho.getState().nut.find((n) => n.id === id)!);
  const bo = nut.data.loai;

  useEffect(() => {
    datBo(bo);
    Blockly.dialog.setPrompt((chu, tri, tra) => datHoi({ chu, tri, tra: (v) => {
      tra(v);
      // Hộp khối tự đóng khi hiện hộp hỏi tên, nên mở lại nhóm Biến để thấy khối mới
      if (v) setTimeout(() => (w.getToolbox() as Blockly.Toolbox | null)?.selectItemByPosition(hopKhoi(bo).contents.length - 1), 50);
    } }));
    const nho = innerWidth < 700;
    const w = Blockly.inject(cho.current!, {
      toolbox: hopKhoi(bo), media: `${import.meta.env.BASE_URL}blockly/`, sounds: false, renderer: 'zelos', trashcan: true, maxInstances: { ml_chinh: 1 },
      zoom: { controls: true, pinch: true, wheel: false, startScale: nho ? 0.65 : 0.8, minScale: 0.3, maxScale: 1.6 }, move: { scrollbars: true, drag: true, wheel: true }, grid: { spacing: 30, length: 2, colour: '#d5ddd7' },
    });
    let hong = false;
    Blockly.Events.disable();
    try { Blockly.serialization.workspaces.load((nut.data.chuongTrinh?.blocks?.blocks?.some((k) => k.type === 'ml_chinh') ? nut.data.chuongTrinh : TRONG) as object, w); } catch { hong = true; }
    Blockly.Events.enable();
    if (hong) { dungKho.getState().bao('Chương trình cũ có khối mà bản này không hiểu, nên chưa mở được. Dữ liệu cũ vẫn được giữ nguyên.'); dong(); }
    let daGhi = false;
    w.addChangeListener((e) => {
      if (hong || e.isUiEvent) return;
      Blockly.Events.disableOrphans(e);
      if (w.isDragging()) return;
      if (e.type === Blockly.Events.FINISHED_LOADING) return;
      if (!daGhi) { dungKho.getState().ghiNho(); daGhi = true; }
      const ma = dungKho.getState().nut.find((n) => n.id === id)?.data.chuongTrinh?.ma; // giữ nguyên mã C++ đã viết
      dungKho.getState().luuKhoi(id, { ...(Blockly.serialization.workspaces.save(w) as ChuongTrinh), ...(ma !== undefined && { ma, dung: 'khoi' as const }) });
    });
    const co = new ResizeObserver(() => Blockly.svgResize(w));
    co.observe(cho.current!);
    return () => { co.disconnect(); w.dispose(); };
  }, []);

  useEffect(() => { if (hoi) hopTen.current!.showModal(); }, [hoi]);
  const traLoi = (v: string | null) => { hoi?.tra(v); datHoi(null); hopTen.current!.close(); };
  const xemMa = () => { datMa(maArduino(dungKho.getState().nut.find((n) => n.id === id)?.data.chuongTrinh, bo)); hopMa.current!.showModal(); };
  const taiMa = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ma], { type: 'text/plain' })); a.download = 'm_lab.ino'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  };

  return (
    <div className="soan-khoi" role="dialog" aria-label={`Lập trình ${nut.data.ten}`}>
      <div className="dau-soan"><h2>Lập trình {nut.data.ten}</h2><button onClick={xemMa}>Mã Arduino</button><button className="chinh" onClick={() => { Blockly.hideChaff(); dong(); }}>Xong</button></div>
      <div className="vung-khoi" ref={cho} />
      <dialog className="hop" ref={hopMa} aria-label="Mã Arduino"><div>
        <h2>Mã Arduino</h2>
        <p className="mo">Chép mã này vào phần mềm Arduino IDE trên máy tính để nạp vào bo {bo === 'esp32' ? 'ESP32' : 'Arduino Uno'} thật.</p>
        <pre>{ma}</pre>
        <div className="hang-nut"><button className="chinh" onClick={() => void navigator.clipboard.writeText(ma).then(() => dungKho.getState().bao('Đã chép mã.'), () => dungKho.getState().bao('Máy không cho chép. Hãy bấm “Tải tệp .ino”.'))}>Chép mã</button><button onClick={taiMa}>Tải tệp .ino</button><button onClick={() => hopMa.current!.close()}>Đóng</button></div>
      </div></dialog>
      <dialog className="hop" ref={hopTen} aria-label="Đặt tên" onCancel={(e) => { e.preventDefault(); traLoi(null); }}>
        {hoi && <form onSubmit={(e) => { e.preventDefault(); traLoi(String(new FormData(e.currentTarget).get('ten')).trim() || null); }}>
          <label className="o"><span>{hoi.chu}</span><input name="ten" defaultValue={hoi.tri} maxLength={30} autoFocus autoComplete="off" /></label>
          <div className="hang-nut"><button className="chinh">Đồng ý</button><button type="button" onClick={() => traLoi(null)}>Hủy</button></div>
        </form>}
      </dialog>
    </div>
  );
}
