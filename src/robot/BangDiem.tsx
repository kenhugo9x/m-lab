import { useMemo, useState } from 'react';
import { BieuTuong } from '../giao-dien/BieuTuong';
import { vietSo } from '../giao-dien/chu';
import { OSo } from './BangRobot';
import { CAO_BAN, chanDi, datDiem, datHuong, datKieu, diToiDiem, dongDiem, dungDiem, HAN, luuDiem, moDiem } from './diem';
import { dangChay } from './dieu-hanh';
import { dsKhop } from './dieu-khien';
import { TEN_HUONG, type LoiDiem } from './giai-diem';
import { dungRobot } from './kho';
import type { HuongTay } from './kieu';
import { mucTai } from './suc-nang';
import { dungThu } from './thu';

const tron = (x: number) => vietSo(Math.round(x));
const TOT = 'Tới được. Không vướng, servo đủ sức.', NHAC = ' Tay sẽ nhấc lên cao trước để tránh chỗ vướng.';
function LoiCua({ loi, gan }: { loi: LoiDiem; gan?: [number, number, number] }) {
  return <><b className="loi-diem">{loi.chu}</b>{loi.goiY && <small>{loi.goiY}</small>}{gan && <NutDoi gan={gan} />}</>;
}
const NutDoi = ({ gan }: { gan: [number, number, number] }) => <button onClick={() => datDiem(gan)}>Dời về chỗ gần nhất</button>;
const NutDi = () => { const s = dungDiem(), chay = dungThu(dangChay); return <button className="chinh" disabled={chay || !!chanDi(s) || (s.kq?.cach?.quay ?? 0) < 0.05} onClick={diToiDiem}><BieuTuong ten="chay" />Đi tới</button>; };
/** Dải nhỏ trên bàn 3D, để chỉ điểm và cho robot đi khi bảng đang đóng. */
export function ThanhDiem({ moKhop }: { moKhop(): void }) {
  const { p, kq, tinh, keo } = dungDiem(), chay = dungThu(dangChay); if (!p) return null;
  return (
    <div className={`thanh-diem${kq?.loi && !keo ? ' loi' : ''}`} role="group" aria-label="Đi tới điểm">
      <span className="so-diem">X {tron(p[0])}, Y {tron(p[1])}, cao {tron(p[2])} mm</span>
      {!chay && <div className="ket-diem" role="status">{keo || tinh || !kq ? <span>{tinh ? 'Đang tính…' : 'Thả tay để xem có tới được không.'}</span> : kq.loi ? <LoiCua loi={kq.loi} /> : <span>{kq.cach!.quay < 0.05 ? 'Tay gắp đang ở đúng điểm này. Chạm chỗ khác trên bàn để đổi điểm.' : TOT + (kq.nhac ? NHAC : '')}</span>}</div>}
      <label className="cao-diem"><span>Độ cao</span><input type="range" aria-label="Độ cao của điểm" min={0} max={400} step={1} value={Math.min(400, p[2])} disabled={chay} onChange={(e) => datDiem([p[0], p[1], Number(e.target.value)])} /></label>
      <div className="hang-nut">{kq?.gan && !chay && !keo ? <NutDoi gan={kq.gan} /> : <NutDi />}<button className="chi-dien-thoai" onClick={moKhop}>Chi tiết</button><button onClick={dongDiem}>Xong</button></div>
    </div>
  );
}
/** Mục Đi tới điểm trong bảng Khớp. */
export function BangDiem({ dong }: { dong(): void }) {
  const s = dungDiem(), { mon, dk } = dungRobot(), chay = dungThu(dangChay), goc = dungThu((t) => t.goc), ds = useMemo(() => dsKhop(mon, dk.tenKhop), [mon, dk.tenKhop]);
  const [ten, datTen] = useState(''), dangSua = dk.tuThe.find((t) => t.id === s.sua), luu = (chuoi: boolean) => { luuDiem(ten, chuoi); datTen(''); };
  if (!mon.some((m) => m.loai === 'tay-gap') || !ds.some((k) => k.kieu !== 'gap')) return null;
  const { p, kq, huong, kieu } = s, c = kq?.cach, v = c?.vung;
  return (
    <section className="di-diem" aria-label="Đi tới điểm">
      <h3>Đi tới điểm</h3>
      {!s.mo || !p ? <><p className="mo">Chỉ một điểm, M-Lab tự tính góc từng khớp để đưa chỗ giữa hai ngón tay gắp tới đó.</p><button className="chinh" disabled={chay} onClick={() => { moDiem(); dong(); }}>Chỉ điểm trên bàn</button></> : <>
        <p className="mo">Chạm vào bàn, vào hộp hoặc vào một món. Chạm mặt bàn thì điểm nằm cao {CAO_BAN} mm để tay gắp không chạm bàn. Kéo mũi tên để chỉnh.</p>
        <div className="ba-o">{(['X', 'Y', 'Cao'] as const).map((t, i) => <OSo key={t} ten={t} v={p[i]} min={i === 2 ? 0 : -HAN} max={HAN} doi={(x) => datDiem(p.map((a, j) => (j === i ? x : a)) as [number, number, number])} />)}</div>
        <div><span className="nhan">Hướng tay gắp</span><div className="chon-so" role="group" aria-label="Hướng tay gắp">{(Object.keys(TEN_HUONG) as HuongTay[]).map((h) => <button key={h} aria-pressed={huong === h} disabled={chay} onClick={() => datHuong(h)}>{TEN_HUONG[h]}</button>)}</div></div>
        <div><span className="nhan">Kiểu đi</span><div className="chon-so" role="group" aria-label="Kiểu đi">{([['khop', 'Quay khớp'], ['thang', 'Đi thẳng']] as const).map(([k, t]) => <button key={k} aria-pressed={kieu === k} disabled={chay} onClick={() => datKieu(k)}>{t}</button>)}</div><small className="mo">{kieu === 'khop' ? 'Mọi khớp quay đều, đường đi của tay gắp hơi cong.' : 'Tay gắp đi theo đường thẳng. Nhiều điểm sẽ không đi thẳng tới được.'}</small></div>
        {!chay && <div className={`ket-diem hop${kq?.loi ? ' loi' : ''}`}>{s.keo || s.tinh || !kq ? <span>Đang tính…</span> : kq.loi ? <LoiCua loi={kq.loi} gan={kq.gan} /> : <b>{TOT}{kq.nhac && NHAC}</b>}{!s.tinh && kq && kq.so > 1 && <small>Có {kq.so} tư thế tới được điểm này, {kq.an} tư thế an toàn. Đang chọn tư thế {kq.loi ? 'gần đạt nhất' : 'ít phải quay khớp'}.</small>}</div>}
        {!chay && c && <><table className="bang-goc"><thead><tr><th>Khớp</th><th>Đang ở</th><th>Sẽ tới</th><th>Tải servo</th></tr></thead><tbody>{ds.filter((k) => k.kieu === 'xoay').map((k) => { const t = c.tai.find((x) => x.id === k.id); return <tr key={k.id}><td>{k.ten}</td><td>{tron(goc[k.id] ?? k.gt)}°</td><td><b>{tron(c.goc[k.id] ?? k.gt)}°</b></td><td className={`tai ${mucTai(t?.pct ?? null)}`}>{!t || t.pct === null ? 'thiếu số' : `${Math.round(t.pct)}%`}</td></tr>; })}</tbody></table>
          {v && <p className="mo">{dk.batChat ? 'Đế đang bắt chặt vào bàn nên không xét đổ.' : v.viec === 'lung' ? 'Robot đang lơ lửng, chưa xét được nguy cơ đổ.' : v.cach < 0 ? `Trọng tâm ra ngoài chân đế ${tron(-v.cach)} mm.` : `Trọng tâm còn cách mép chân đế ${tron(v.cach)} mm.`}</p>}</>}
        <div className="hang-nut"><NutDi /><button onClick={dongDiem}>Đóng mục này</button></div>
        {!chay && <div className="luu-diem">{dangSua && <button className="chinh" disabled={!!chanDi(s)} onClick={() => luu(false)}>Ghi vào tư thế “{dangSua.ten}”</button>}
          {!dangSua && <div className="so"><input aria-label="Tên của điểm" placeholder="Ví dụ: Trên hộp" value={ten} maxLength={30} onChange={(e) => datTen(e.target.value)} /></div>}
          <div className="hang-nut">{!dangSua && <button disabled={!!chanDi(s)} onClick={() => luu(false)}>Lưu thành tư thế</button>}<button disabled={!!chanDi(s)} onClick={() => luu(true)}>Thêm vào chuỗi</button></div>
          <small className="mo">Tư thế lưu cả điểm và góc khớp đã tính, cùng độ mở hiện tại của tay gắp. Khi chạy lại, robot dùng đúng các góc này.</small></div>}
      </>}
    </section>
  );
}
