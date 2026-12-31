import { useMemo, useState } from 'react';
import { BieuTuong } from '../giao-dien/BieuTuong';
import { vietSo } from '../giao-dien/chu';
import { OSo } from './BangRobot';
import { CAO_BAN, chanDi, datDiem, datHuong, datKieu, diToiDiem, doiHop, dongDiem, dungDiem, HAN, kepNay, kepTha, luuDiem, moDiem, xoayHop } from './diem';
import { dangChay } from './dieu-hanh';
import { dsKhop } from './dieu-khien';
import { TEN_HUONG, type LoiDiem } from './giai-diem';
import { dungRobot } from './kho';
import type { HuongTay } from './kieu';
import { mucTai } from './suc-nang';
import { dungThu } from './thu';

const tron = (x: number) => vietSo(Math.round(x));
const TOT = 'Tới được. Không vướng, servo đủ sức.', NHAC = ' Tay sẽ nhấc lên cao trước để tránh chỗ vướng.';
/** Hộp đang nằm chỗ không gắp được thì cho dời tới chỗ gần nhất gắp được. */
const NutDoiHop = () => { const { hop, tim } = dungDiem(), h = dungRobot((s) => s.mon.find((m) => m.id === hop)); return h && <button className="chinh" disabled={tim} onClick={() => doiHop(h.id)}>{tim ? 'Đang tìm chỗ…' : `Dời ${h.ten} tới chỗ gắp được`}</button>; };
function LoiCua({ loi, gan }: { loi: LoiDiem; gan?: [number, number, number] }) {
  return <><b className="loi-diem">{loi.chu}</b>{loi.goiY && <small>{loi.goiY}</small>}{loi.xoay && <button onClick={() => xoayHop(loi.xoay!.id, loi.xoay!.goc)}>Xoay hộp cho vừa tay</button>}{!loi.xoay && loi.loai !== 'chua-ho-tro' && <NutDoiHop />}{gan && <NutDoi gan={gan} />}</>;
}
const NutDoi = ({ gan }: { gan: [number, number, number] }) => <button onClick={() => datDiem(gan)}>Dời về chỗ gần nhất</button>;
const NutDi = () => { const s = dungDiem(), chay = dungThu(dangChay); return <button className="chinh" disabled={chay || !!chanDi(s) || (s.kq?.cach?.quay ?? 0) < 0.05} onClick={diToiDiem}><BieuTuong ten="chay" />Đi tới</button>; };
/** Hộp ở giữa hai ngón hoặc đang được cầm, tính lại khi robot đổi góc. */
const useKep = () => { const { mon, dk } = dungRobot(), goc = dungThu((s) => s.goc), vat = dungThu((s) => s.vat); return useMemo(kepNay, [mon, dk, goc, vat]); };
const NutKep = () => { const k = useKep(), chay = dungThu(dangChay); return k && <button className={k.cam ? '' : 'chinh'} disabled={chay} onClick={kepTha}>{k.cam ? 'Thả' : 'Kẹp'} {k.hop.ten}</button>; };
const taTot = (nhac: boolean, hop?: string) => (hop ? `Gắp được ${hop}. Tay sẽ mở ra rồi tiến vào hai bên hộp.` : TOT + (nhac ? NHAC : ''));
/** Dải nhỏ trên bàn 3D, để chỉ điểm và cho robot đi khi bảng đang đóng. */
export function ThanhDiem({ moKhop }: { moKhop(): void }) {
  const { p, kq, tinh, keo, hop } = dungDiem(), chay = dungThu(dangChay), kep = useKep(), tenHop = dungRobot((s) => s.mon.find((m) => m.id === hop)?.ten); if (!p) return null;
  return (
    <div className={`thanh-diem${kq?.loi && !keo ? ' loi' : ''}`} role="group" aria-label="Đi tới điểm">
      <span className="so-diem">X {tron(p[0])}, Y {tron(p[1])}, cao {tron(p[2])} mm</span>
      {!chay && <div className="ket-diem" role="status">{keo || tinh || !kq ? <span>{tinh ? 'Đang tính…' : 'Thả tay để xem có tới được không.'}</span> : kq.loi ? <LoiCua loi={kq.loi} /> : <span>{kq.cach!.quay < 0.05 ? kep?.cam ? `Đang cầm ${kep.hop.ten}. Chạm chỗ muốn đặt, hoặc bấm Thả.` : kep ? `Hai ngón đang ở hai bên ${kep.hop.ten}. Bấm Kẹp.` : 'Tay gắp đang ở đúng điểm này. Chạm chỗ khác trên bàn để đổi điểm.' : taTot(kq.nhac, kep?.hop.id === hop ? undefined : tenHop)}</span>}</div>}
      <label className="cao-diem"><span>Độ cao</span><input type="range" aria-label="Độ cao của điểm" min={0} max={400} step={1} value={Math.min(400, p[2])} disabled={chay} onChange={(e) => datDiem([p[0], p[1], Number(e.target.value)])} /></label>
      <div className="hang-nut">{kq?.gan && !hop && !chay && !keo ? <NutDoi gan={kq.gan} /> : <NutDi />}<NutKep /><button className="chi-dien-thoai" onClick={moKhop}>Chi tiết</button><button onClick={dongDiem}>Xong</button></div>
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
        <p className="mo">Chạm vào bàn, vào hộp hoặc vào một món. Chạm vào hộp để gắp hộp đó: bấm “Đi tới” rồi “Kẹp”. Chạm mặt bàn thì điểm nằm cao {CAO_BAN} mm để tay gắp không chạm bàn. Kéo mũi tên để chỉnh.</p>
        <div className="ba-o">{(['X', 'Y', 'Cao'] as const).map((t, i) => <OSo key={t} ten={t} v={p[i]} min={i === 2 ? 0 : -HAN} max={HAN} doi={(x) => datDiem(p.map((a, j) => (j === i ? x : a)) as [number, number, number])} />)}</div>
        <div><span className="nhan">Hướng tay gắp</span><div className="chon-so" role="group" aria-label="Hướng tay gắp">{(Object.keys(TEN_HUONG) as HuongTay[]).map((h) => <button key={h} aria-pressed={huong === h} disabled={chay} onClick={() => datHuong(h)}>{TEN_HUONG[h]}</button>)}</div></div>
        <div><span className="nhan">Kiểu đi</span><div className="chon-so" role="group" aria-label="Kiểu đi">{([['khop', 'Quay khớp'], ['thang', 'Đi thẳng']] as const).map(([k, t]) => <button key={k} aria-pressed={kieu === k} disabled={chay} onClick={() => datKieu(k)}>{t}</button>)}</div><small className="mo">{kieu === 'khop' ? 'Mọi khớp quay đều, đường đi của tay gắp hơi cong.' : 'Tay gắp đi theo đường thẳng. Nhiều điểm sẽ không đi thẳng tới được.'}</small></div>
        {!chay && <div className={`ket-diem hop${kq?.loi ? ' loi' : ''}`}>{s.keo || s.tinh || !kq ? <span>Đang tính…</span> : kq.loi ? <LoiCua loi={kq.loi} gan={s.hop ? undefined : kq.gan} /> : <b>{taTot(kq.nhac, mon.find((m) => m.id === s.hop)?.ten)}</b>}{!s.tinh && kq && kq.so > 1 && <small>Có {kq.so} tư thế tới được điểm này, {kq.an} tư thế an toàn. Đang chọn tư thế {kq.loi ? 'gần đạt nhất' : 'ít phải quay khớp'}.</small>}</div>}
        {!chay && c && <><table className="bang-goc"><thead><tr><th>Khớp</th><th>Đang ở</th><th>Sẽ tới</th><th>Tải servo</th></tr></thead><tbody>{ds.filter((k) => k.kieu === 'xoay').map((k) => { const t = c.tai.find((x) => x.id === k.id); return <tr key={k.id}><td>{k.ten}</td><td>{tron(goc[k.id] ?? k.gt)}°</td><td><b>{tron(c.goc[k.id] ?? k.gt)}°</b></td><td className={`tai ${mucTai(t?.pct ?? null)}`}>{!t || t.pct === null ? 'thiếu số' : `${Math.round(t.pct)}%`}</td></tr>; })}</tbody></table>
          {v && <p className="mo">{dk.batChat ? 'Đế đang bắt chặt vào bàn nên không xét đổ.' : v.viec === 'lung' ? 'Robot đang lơ lửng, chưa xét được nguy cơ đổ.' : v.cach < 0 ? `Trọng tâm ra ngoài chân đế ${tron(-v.cach)} mm.` : `Trọng tâm còn cách mép chân đế ${tron(v.cach)} mm.`}</p>}</>}
        <div className="hang-nut"><NutDi /><NutKep /><button onClick={dongDiem}>Đóng mục này</button></div>
        {!chay && <div className="luu-diem">{dangSua && <button className="chinh" disabled={!!chanDi(s)} onClick={() => luu(false)}>Ghi vào tư thế “{dangSua.ten}”</button>}
          {!dangSua && <div className="so"><input aria-label="Tên của điểm" placeholder="Ví dụ: Trên hộp" value={ten} maxLength={30} onChange={(e) => datTen(e.target.value)} /></div>}
          <div className="hang-nut">{!dangSua && <button disabled={!!chanDi(s)} onClick={() => luu(false)}>Lưu thành tư thế</button>}<button disabled={!!chanDi(s)} onClick={() => luu(true)}>Thêm vào chuỗi</button></div>
          <small className="mo">Tư thế lưu cả điểm và góc khớp đã tính, cùng độ mở hiện tại của tay gắp. Khi chạy lại, robot dùng đúng các góc này.</small></div>}
      </>}
    </section>
  );
}
