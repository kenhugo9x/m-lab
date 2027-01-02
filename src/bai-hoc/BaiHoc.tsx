import { useEffect, useRef, type ReactNode } from 'react';
import type { BaiHoc, BuocHoc } from './kieu';
import { dungNho, hocXong, moBai, toiBuoc, type Phong } from './nho';
import './bai-hoc.css';

const HINH = import.meta.glob<string>('./hinh/*.webp', { eager: true, query: '?url', import: 'default' });
/** Chữ giữa hai dấu ** in đậm. */
const dam = (t: string): ReactNode => t.split('**').map((c, i) => (i % 2 ? <b key={i}>{c}</b> : c));

/** Phần “Bài học từng bước” ở đầu bảng Hướng dẫn và bảng Trợ lý. */
export function BaiHocTungBuoc({ phong, ds, cuoi }: { phong: Phong; ds: BaiHoc[]; cuoi?: string }) {
  const mo = dungNho((s) => s.mo[phong]), buoc = dungNho((s) => s.buoc), xong = dungNho((s) => s.xong), bai = ds.find((b) => b.id === mo);
  if (bai) return <DangHoc key={bai.id} phong={phong} bai={bai} ke={ds[ds.indexOf(bai) + 1]} />;
  return (
    <section className="bai-hoc" aria-label="Bài học từng bước">
      <h2>Bài học từng bước</h2>
      <p>Mới bắt đầu thì học lần lượt từ bài 1. Mỗi bước chỉ có một việc, kèm hình chỉ chỗ cần bấm.</p>
      <p className="mo">Đọc xong một bước, bạn đóng bảng để làm. Mở lại bảng này sẽ thấy đúng bước đang học.</p>
      <ol className="ds-bai-hoc">{ds.map((b, i) => <li key={b.id}><button aria-label={`Học bài ${i + 1}: ${b.ten}`} onClick={() => moBai(phong, b.id)}><i className={xong.includes(b.id) ? 'xong' : ''} aria-hidden="true">{xong.includes(b.id) ? '✓' : i + 1}</i><span><b>{b.ten}</b><small>{b.moTa}</small><em>{buoc[b.id] ? `Đang học bước ${buoc[b.id] + 1} trên ${b.buoc.length}` : `${b.buoc.length} bước${xong.includes(b.id) ? ', đã học xong' : ''}`}</em></span></button></li>)}</ol>
      {cuoi && <p className="mo">{cuoi}</p>}
    </section>
  );
}
function DangHoc({ phong, bai, ke }: { phong: Phong; bai: BaiHoc; ke?: BaiHoc }) {
  const tong = bai.buoc.length, n = Math.min(tong - 1, Math.max(0, dungNho((s) => s.buoc[bai.id]) ?? 0)), dau = useRef<HTMLElement>(null), truoc = useRef(n), cuoi = n === tong - 1;
  // Chỉ cuộn khung chữ của bảng. Dùng scrollIntoView thì cả trang bị kéo theo.
  const len = () => { const c = dau.current?.closest('.cuon'); if (c) c.scrollTop = 0; };
  useEffect(() => { if (truoc.current !== n) { truoc.current = n; len(); } }, [n]);
  // Mở lại bảng thì về đầu bước đang học
  useEffect(() => { const c = dau.current?.closest('.cuon'); if (!c) return; let an = false; const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) an = true; else if (an) { an = false; len(); } }); o.observe(c); return () => o.disconnect(); }, []);
  return (
    <section className="bai-hoc dang-hoc" aria-label={`Bài học: ${bai.ten}`} ref={dau}>
      <button className="ve-ds" onClick={() => moBai(phong)}>Xem tất cả bài học</button>
      <div><small className="ten-bai-hoc">{bai.ten}</small><div className="tien-do" role="progressbar" aria-label="Đã học tới" aria-valuemin={1} aria-valuemax={tong} aria-valuenow={n + 1}><i style={{ width: `${((n + 1) / tong) * 100}%` }} /></div></div>
      <MotBuoc b={bai.buoc[n]} so={`Bước ${n + 1} trên ${tong}`} />
      <div className="hang-nut chuyen-buoc"><button disabled={!n} onClick={() => toiBuoc(bai.id, n - 1)}>Bước trước</button>{cuoi
        ? <button className="chinh" onClick={() => { hocXong(phong, bai.id); if (ke) moBai(phong, ke.id); }}>{ke ? 'Xong, sang bài sau' : 'Xong bài này'}</button>
        : <button className="chinh" onClick={() => toiBuoc(bai.id, n + 1)}>Bước sau</button>}</div>
      {cuoi && ke && <p className="mo">Bài sau: {ke.ten}</p>}
    </section>
  );
}
function MotBuoc({ b, so }: { b: BuocHoc; so: string }) {
  const url = b.hinh && HINH[`./hinh/${b.hinh}.webp`];
  return (
    <>
      <h2><small>{so}</small>{b.ten}</h2>
      {b.doc?.map((t) => <p key={t}>{dam(t)}</p>)}
      {b.lam && <div className="viec-lam"><b>Bạn làm</b>{b.lam.length > 1 ? <ol>{b.lam.map((t) => <li key={t}>{dam(t)}</li>)}</ol> : <p>{dam(b.lam[0])}</p>}</div>}
      {b.may && <p className="mo"><b>Trên máy tính:</b> {dam(b.may)}</p>}
      {url && <img src={url} alt={b.ta ?? b.ten} decoding="async" />}
      {b.dung && <p className="lam-dung"><b>Làm đúng thì thấy</b>{dam(b.dung)}</p>}
      {b.sai && <div className="lam-sai"><b>Nếu chưa được</b><ul>{b.sai.map(([t, s]) => <li key={t}><b>{dam(t)}</b><span>{dam(s)}</span></li>)}</ul></div>}
    </>
  );
}
