import { useEffect, useMemo, useRef, useState } from 'react';
import { dungKho } from '../trang-thai';
import { bienDich } from './cpp/chay-ma';
import { maArduino } from './ma-arduino';
import { mauMa } from './mau-ma';
import { thanChuongTrinh } from './thong-dich';

const PHIM = ['{', '}', '(', ')', ';', '=', '"', '<', '>', ',', '.', '_', '+', '-', '*', '/', '&', '|', '!', '[', ']', '#'];

/** Ô viết mã C++ cho bo mạch. Mã được soát lại sau mỗi lần ngừng gõ. */
export default function SoanMa({ id, dong }: { id: string; dong(): void }) {
  const [nut] = useState(() => dungKho.getState().nut.find((n) => n.id === id)!);
  const bo = nut.data.loai, mau = useMemo(() => mauMa(bo), [bo]);
  const than = thanChuongTrinh(nut.data.chuongTrinh), coKhoi = !!(than?.inputs?.DAU?.block || than?.inputs?.LAP?.block);
  const [ma, datMa] = useState(() => nut.data.chuongTrinh?.ma ?? (coKhoi ? maArduino(nut.data.chuongTrinh, bo) : mau[0][1]));
  const [soat, datSoat] = useState(ma);
  const kq = useMemo(() => bienDich(soat, bo), [soat, bo]);
  const o = useRef<HTMLTextAreaElement>(null), le = useRef<HTMLPreElement>(null), daGhi = useRef(false);
  const tep = useRef<HTMLInputElement>(null);

  const luu = (chu: string) => {
    if (!daGhi.current) { dungKho.getState().ghiNho(); daGhi.current = true; }
    dungKho.getState().luuKhoi(id, { ...dungKho.getState().nut.find((n) => n.id === id)?.data.chuongTrinh, ma: chu, dung: 'ma' });
  };
  const doi = (chu: string) => { datMa(chu); luu(chu); };
  useEffect(() => { const h = setTimeout(() => datSoat(ma), 500); return () => clearTimeout(h); }, [ma]);
  // Chèn bằng lệnh của trình duyệt để nút hoàn tác của bàn phím vẫn dùng được
  const chen = (chu: string) => {
    const e = o.current!; e.focus();
    if (!document.execCommand('insertText', false, chu)) { e.setRangeText(chu, e.selectionStart, e.selectionEnd, 'end'); doi(e.value); }
  };
  const thayHet = (chu: string) => { if (chu === ma) return; const e = o.current!; e.focus(); e.select(); chen(chu); e.setSelectionRange(0, 0); e.scrollTop = 0; };
  const toiDong = (d: number) => {
    const e = o.current!, ds = ma.split('\n'), dau = ds.slice(0, d - 1).join('\n').length + (d > 1 ? 1 : 0);
    e.focus(); e.setSelectionRange(dau, dau + (ds[d - 1]?.length ?? 0)); e.scrollTop = Math.max(0, (d - 4) * 21);
  };
  const phim = (e: React.KeyboardEvent) => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); chen('  '); }
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      const t = o.current!, dongNay = t.value.slice(t.value.lastIndexOf('\n', t.selectionStart - 1) + 1, t.selectionStart), thut = /^ */.exec(dongNay)![0];
      e.preventDefault(); chen(`\n${thut}${/\{\s*$/.test(dongNay) ? '  ' : ''}`);
    }
  };
  const tai = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ma], { type: 'text/plain' })); a.download = 'm_lab.ino'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000); };
  const bao = dungKho.getState().bao;
  const xong = () => { if (ma !== nut.data.chuongTrinh?.ma || nut.data.chuongTrinh?.dung !== 'ma') luu(ma); dong(); };
  const soDong = ma.split('\n').length, dongLoi = new Set(kq.loi.map((l) => l.dong)), dongNhac = new Set(kq.nhac.map((l) => l.dong));

  return (
    <div className="soan-khoi soan-ma" role="dialog" aria-label={`Viết mã C++ cho ${nut.data.ten}`}>
      <div className="dau-soan"><h2>Mã C++ của {nut.data.ten}</h2><button className="chinh" onClick={xong}>Xong</button></div>
      <div className="thanh-ma">
        <select aria-label="Chọn mã mẫu" value="" onChange={(e) => { const v = e.target.value; thayHet(v === 'khoi' ? maArduino(dungKho.getState().nut.find((n) => n.id === id)?.data.chuongTrinh, bo) : mau[Number(v)][1]); }}>
          <option value="" disabled>Lấy mã từ…</option>
          {coKhoi && <option value="khoi">Khối lệnh của bo này</option>}
          {mau.map(([t], i) => <option key={t} value={i}>Mẫu: {t}</option>)}
        </select>
        <button onClick={() => void navigator.clipboard.writeText(ma).then(() => bao('Đã chép mã.'), () => bao('Máy không cho chép. Hãy bấm “Tải .ino”.'))}>Chép mã</button>
        <button onClick={tai}>Tải .ino</button>
        <button onClick={() => tep.current!.click()}>Mở .ino</button>
        <input ref={tep} type="file" hidden accept=".ino,.cpp,.txt,text/plain" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; if (f.size > 200_000) bao('Tệp này lớn quá, không phải mã Arduino.'); else thayHet((await f.text()).replace(/\r\n?/g, '\n')); }} />
      </div>
      <div className="vung-ma">
        <pre ref={le} aria-hidden="true">{Array.from({ length: soDong }, (_, i) => <span key={i} className={dongLoi.has(i + 1) ? 'loi' : dongNhac.has(i + 1) ? 'nhac' : undefined}>{i + 1}</span>)}</pre>
        <textarea ref={o} aria-label="Mã C++" value={ma} onChange={(e) => doi(e.target.value)} onKeyDown={phim} onScroll={(e) => { le.current!.scrollTop = e.currentTarget.scrollTop; }} spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" wrap="off" />
      </div>
      <div className="phim-ma">{PHIM.map((k) => <button key={k} aria-label={`Chèn ${k}`} onPointerDown={(e) => e.preventDefault()} onClick={() => chen(k)}>{k}</button>)}</div>
      <div className="soat-ma" role="status">
        {soat !== ma ? <p className="mo">Đang kiểm tra…</p> : !kq.loi.length && <p className="tin tot">Mã đọc được, bấm Xong rồi bấm Chạy để thử.</p>}
        {kq.loi.map((l, i) => <button key={i} className="tin loi" onClick={() => toiDong(l.dong)}><b>Dòng {l.dong}</b><span>{l.chu}</span></button>)}
        {kq.nhac.map((l, i) => <button key={`n${i}`} className="tin canh-bao" onClick={() => toiDong(l.dong)}><b>Nhắc, dòng {l.dong}</b><span>{l.chu}</span></button>)}
        <p className="mo">M-Lab tự đọc và chạy mã ngay trong ứng dụng, không cần mạng. Lệnh và thư viện chưa hỗ trợ sẽ được báo ở đúng dòng.</p>
      </div>
    </div>
  );
}
