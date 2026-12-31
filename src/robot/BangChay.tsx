import { useEffect, useMemo, useState } from 'react';
import { BieuTuong } from '../giao-dien/BieuTuong';
import { docSo, vietSo } from '../giao-dien/chu';
import { dsBai as dsBaiMach, type BaiLam } from '../luu-tru/csdl';
import { nangCap } from '../luu-tru/tep';
import { GiuGoc } from './BangTuThe';
import { chayChuoi, chayChuongTrinh, dungKhan, quayThu, tamDung, tiepTuc, traHop, datXeVe } from './dieu-hanh';
import { dsKhop, giayNhoNhat, dichTuThe, xetChuoi, type KhopDong } from './dieu-khien';
import { giayThang } from './doan';
import { XetDong } from './xet-dong';
import { khopCanGhep, lkGhepDuoc, loaiCan, tenLk, xetGhep } from './ghep';
import { OSo } from './BangRobot';
import { bao, dungRobot } from './kho';
import type { Buoc, Ghep } from './kieu';
import { dungDiem, datDeGap } from './diem';
import { khoiLuong } from './khoi-luong';
import { dungThu, dungXem } from './thu';
import { goiY } from './suc-nang';
import { benBanh, doiTiSo, huongXe, MEP, tinhXe } from './xe';

const CHE = { '': '', 'tu-the': 'Chạy thử động tác', chuoi: 'Chạy thử động tác', diem: 'Đi tới điểm', 'dong-co': 'Chạy thử động cơ', 'chuong-trinh': 'Chạy chương trình' } as const;
/** Bốn nút dùng chung: Tạm dừng, Tiếp tục, Dừng khẩn cấp. */
function NutDangChay() {
  const viec = dungThu((s) => s.viec); if (viec === 'nghi') return null;
  return <div className="hang-nut">{viec === 'chay' && <button onClick={tamDung}><BieuTuong ten="tam-dung" />Tạm dừng</button>}{viec === 'tam-dung' && <button className="chinh" onClick={tiepTuc}><BieuTuong ten="chay" />Tiếp tục</button>}<button className="khan" onClick={dungKhan}><BieuTuong ten="dung" />Dừng khẩn cấp</button></div>;
}
const Rpm = () => { const rpm = dungThu((s) => s.rpm), { mon, dk } = dungRobot(), ds = dsKhop(mon, dk.tenKhop).filter((k) => k.kieu === 'quay'); if (!Object.values(rpm).some((v) => v)) return null; const x = huongXe(mon, rpm); return <small>{x && <b>{x}. </b>}{ds.map((k) => `${k.dongCo!.ten}: ${rpm[k.id] ? `${Math.round(Math.abs(rpm[k.id]))} vòng/phút${rpm[k.id] < 0 ? ', quay ngược' : ''}` : 'đứng yên'}`).join('; ')}</small>; };
/** Dòng trạng thái trên bàn, để dừng được cả khi bảng đang đóng. */
export function ThanhChay({ moChay }: { moChay(): void }) {
  const { viec, che, tenBuoc, buoc, chamLai, loi, tin, chamDong, tai, vat } = dungThu(), tong = dungRobot((s) => s.dk.chuoi.length), xoa = () => dungThu.setState({ loi: '', tin: '', chamDong: [], tai: null });
  const chiDiem = dungDiem((s) => s.mo);
  return (
    <>
      {!chiDiem && <GiuGoc />}
      {(viec !== 'nghi' || loi || (tin && !(chiDiem && che === 'diem'))) && (
        <div className={`thanh-chay${loi ? ' loi' : ''}`} role="status">
          {viec !== 'nghi' && <span><b>{CHE[che]}{viec === 'tam-dung' ? ', đang tạm dừng' : viec === 'nap' ? ', đang kiểm tra…' : ''}</b>{che === 'chuoi' && ` Bước ${buoc + 1} trên ${tong}: ${tenBuoc}`}{che === 'tu-the' && ` Tới “${tenBuoc}”`}{chamLai && ' Sắp vướng, đang chạy chậm lại.'}</span>}
          <Rpm />
          {(loi || tin) && <span>{loi || tin}</span>}{tai && viec === 'nghi' && <ul className="goi-y-tai">{goiY(tai, Object.keys(vat.kep).length > 0).slice(0, 3).map((g) => <li key={g}>{g}</li>)}</ul>}
          {viec !== 'nghi' ? <NutDangChay /> : <div className="hang-nut">{tai && <button onClick={() => dungRobot.setState({ chon: [tai.servo.id], lap: null })}>Chọn servo quá tải</button>}{chamDong.length > 0 && <button onClick={() => dungRobot.setState({ chon: chamDong.flatMap((c) => [c.a, c.b]).filter((id) => id !== 'mat-ban'), lap: null })}>Chọn món vướng</button>}{loi && (che === 'chuong-trinh' || che === 'chuoi') && !chamDong.length && !tai && <button onClick={moChay}>Xem lỗi</button>}<button onClick={xoa}>Đóng</button></div>}
        </div>
      )}
    </>
  );
}

/* ---------- Chuỗi động tác ---------- */
function OGiay({ v, i, doi }: { v: number; i: number; doi(v: number): void }) {
  const [chu, datChu] = useState(vietSo(v)); useEffect(() => datChu(vietSo(v)), [v]);
  const so = docSo(chu), sai = so === null || so < 0.1 || so > 60;
  return <label className="giay"><input inputMode="decimal" aria-label={`Thời gian bước ${i + 1}, giây`} value={chu} aria-invalid={sai} onChange={(e) => datChu(e.target.value)} onBlur={() => (sai ? datChu(vietSo(v)) : so !== v && doi(so!))} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /> giây</label>;
}
function ChuoiDongTac({ dong }: { dong(): void }) {
  const { mon, dk, datDk } = dungRobot(), { viec, che, buoc } = dungThu(), chay = viec !== 'nghi', ds = dsKhop(mon, dk.tenKhop), xet = useMemo(() => xetChuoi(ds, dk.tuThe, dk.chuoi, dk.lap, dk.chuoi.some((b) => b.thang) ? giayThang(new XetDong(mon)) : undefined), [mon, dk]), [them, datThem] = useState(''), [keo, datKeo] = useState(-1), [tren, datTren] = useState(-1);
  const dat = (chuoi: Buoc[]) => datDk({ chuoi }), sua = (i: number, d: Partial<Buoc>) => dat(dk.chuoi.map((b, j) => (j === i ? { ...b, ...d } : b)));
  const doiCho = (tu: number, den: number) => { if (den < 0 || den >= dk.chuoi.length || tu === den) return; const c = [...dk.chuoi]; c.splice(den, 0, ...c.splice(tu, 1)); dat(c); };
  const chon = dk.tuThe.some((t) => t.id === them) ? them : dk.tuThe[0]?.id ?? '';
  const coThang = mon.some((m) => m.loai === 'tay-gap') && ds.some((k) => k.kieu === 'xoay');
  const themBuoc = () => { const t = dk.tuThe.find((x) => x.id === chon)!, cuoi = dk.tuThe.find((x) => x.id === dk.chuoi[dk.chuoi.length - 1]?.tuThe); dat([...dk.chuoi, { tuThe: t.id, giay: Math.max(1, cuoi ? giayNhoNhat(ds, dichTuThe(ds, cuoi), dichTuThe(ds, t)).giay : 1) }]); };
  if (!dk.tuThe.length) return <><h3>Chuỗi động tác</h3><p className="mo">Chuỗi động tác là nhiều tư thế nối nhau. Hãy mở bảng Khớp và lưu ít nhất một tư thế trước.</p></>;
  return (
    <section aria-label="Chuỗi động tác" className="chuoi">
      <h3>Chuỗi động tác</h3>
      <ol>{dk.chuoi.map((b, i) => (
        <li key={i} draggable={!chay} className={`${che === 'chuoi' && buoc === i && (chay || xet[i].loi) ? 'dang' : ''}${tren === i && keo >= 0 ? ' tha' : ''}`} onDragStart={(e) => { datKeo(i); e.dataTransfer.effectAllowed = 'move'; }} onDragOver={(e) => { if (keo >= 0) { e.preventDefault(); datTren(i); } }} onDrop={(e) => { e.preventDefault(); doiCho(keo, i); datKeo(-1); datTren(-1); }} onDragEnd={() => { datKeo(-1); datTren(-1); }}>
          <div className="hang"><span className="so-buoc" title="Kéo để đổi thứ tự">{i + 1}</span>
            <select aria-label={`Tư thế bước ${i + 1}`} value={dk.tuThe.some((t) => t.id === b.tuThe) ? b.tuThe : ''} disabled={chay} onChange={(e) => sua(i, { tuThe: e.target.value })}>{!dk.tuThe.some((t) => t.id === b.tuThe) && <option value="">Tư thế đã xóa</option>}{dk.tuThe.map((t) => <option key={t.id} value={t.id}>{t.ten}</option>)}</select>
            <OGiay v={b.giay} i={i} doi={(giay) => sua(i, { giay })} /></div>
          <div className="hang-nut"><button disabled={chay || i === 0} aria-label={`Đưa bước ${i + 1} lên`} onClick={() => doiCho(i, i - 1)}><BieuTuong ten="len" /></button><button disabled={chay || i === dk.chuoi.length - 1} aria-label={`Đưa bước ${i + 1} xuống`} onClick={() => doiCho(i, i + 1)}><BieuTuong ten="xuong" /></button><button disabled={chay} aria-label={`Bỏ bước ${i + 1}`} onClick={() => dat(dk.chuoi.filter((_, j) => j !== i))}><BieuTuong ten="xoa" /></button>
            {coThang && <button aria-pressed={!!b.thang} aria-label={`Bước ${i + 1} đi thẳng`} title="Tay gắp đi theo đường thẳng tới tư thế này" disabled={chay} onClick={() => dat(dk.chuoi.map(({ thang, ...x }, j) => ({ ...x, ...((j === i ? !thang : thang) && { thang: true as const }) })))}>Đi thẳng</button>}
            {xet[i].can && <button onClick={() => sua(i, { giay: xet[i].can! })}>Đặt {vietSo(xet[i].can!)} giây</button>}</div>
          {xet[i].loi && <small className="loi">{xet[i].loi}</small>}
        </li>))}</ol>
      <div className="so"><select aria-label="Tư thế muốn thêm" value={chon} onChange={(e) => datThem(e.target.value)}>{dk.tuThe.map((t) => <option key={t.id} value={t.id}>{t.ten}</option>)}</select><button disabled={chay} onClick={themBuoc}>Thêm bước</button></div>
      <label className="lap-lai"><input type="checkbox" checked={dk.lap} disabled={chay} onChange={(e) => datDk({ lap: e.target.checked })} /> Lặp lại từ đầu khi chạy hết</label>
      {!chay && <button className="chinh" disabled={!dk.chuoi.length} onClick={() => { chayChuoi(); dong(); }}><BieuTuong ten="chay" />Chạy thử chuỗi</button>}
      {(che === 'chuoi' || che === 'tu-the') && <NutDangChay />}
    </section>
  );
}
function DongCoThu({ ds }: { ds: KhopDong[] }) {
  const { mon } = dungRobot(), { muc, che, viec, rpm } = dungThu(), [toc, datToc] = useState(100), khoa = viec !== 'nghi' && che !== 'dong-co';
  // Chiều quay của từng động cơ để cả xe đi tới: thử quay thuận từng cái xem bánh đẩy xe về đâu
  const thuan = (kieu: 'toi' | 'lui' | 'xoay' | 'trai' | 'phai') => { const d: Record<string, number> = {}; ds.forEach((k, i) => { const v = huongXe(mon, { [k.id]: 100 }, true); const c = v === 'Tiến' ? 1 : -1; const ben = benBanh(mon, k); d[k.id] = kieu === 'trai' || kieu === 'phai' ? toc * c * (ben === kieu ? 0.4 : 1) : toc * (kieu === 'toi' ? c : kieu === 'lui' ? -c : i % 2 ? c : -c); }); quayThu(d); };
  return (
    <section aria-label="Động cơ quay liên tục" className="dong-co-thu">
      <h3>Động cơ quay liên tục</h3>
      <label className="khop"><span><b>Mức điện</b><em>{toc}%</em></span><input type="range" min={10} max={100} step={5} value={toc} aria-label="Mức điện" onChange={(e) => { const t = Number(e.target.value); datToc(t); if (che === 'dong-co' && viec === 'chay') quayThu(Object.fromEntries(Object.entries(dungThu.getState().muc).map(([k, v]) => [k, Math.sign(v) * t]))); }} /></label>
      {ds.length > 1 && huongXe(mon, { [ds[0].id]: 100 }, true) && <div className="hang-nut" role="group" aria-label="Cả xe"><button disabled={khoa} onClick={() => thuan('toi')}>Tiến</button><button disabled={khoa} onClick={() => thuan('lui')}>Lùi</button><button disabled={khoa} onClick={() => thuan('trai')}>Rẽ trái</button><button disabled={khoa} onClick={() => thuan('phai')}>Rẽ phải</button><button disabled={khoa} onClick={() => thuan('xoay')}>Quay tại chỗ</button><button disabled={khoa} onClick={() => quayThu(Object.fromEntries(ds.map((k) => [k.id, 0])))}>Dừng xe</button></div>}
      {ds.map((k) => <div key={k.id} className="mot-khop"><b>{k.ten}</b> <small className="mo">{rpm[k.id] ? `${Math.round(Math.abs(rpm[k.id]))} vòng/phút${rpm[k.id] < 0 ? ', quay ngược' : ''}` : 'đứng yên'}</small><div className="hang-nut">{([['Quay thuận', 1], ['Quay ngược', -1], ['Dừng', 0]] as const).map(([t, c]) => <button key={t} disabled={khoa} aria-label={`${t} ${k.dongCo!.ten}`} aria-pressed={Math.sign(muc[k.id] ?? 0) === c} onClick={() => quayThu({ [k.id]: c * toc })}>{t}</button>)}</div><label className="khop"><span><b>Mức điện riêng</b><em>{Math.round(muc[k.id] ?? 0)}%</em></span><input type="range" min={-100} max={100} step={5} value={muc[k.id] ?? 0} disabled={khoa} aria-label={`Mức điện riêng của ${k.dongCo!.ten}`} onChange={(e) => quayThu({ [k.id]: Number(e.target.value) })} /></label></div>)}
      {che === 'dong-co' && <NutDangChay />}
      <XeDi ds={ds} />
      <p className="mo">Số vòng tính theo tốc độ không tải ghi trên động cơ, tỉ lệ với mức điện. Khi kéo xe, động cơ thật quay chậm hơn.</p>
    </section>
  );
}

/* ---------- Ghép với mạch và chạy chương trình ---------- */
const VIEC = ['Bài robot', 'Danh sách khớp', 'Bảng ghép', 'Chương trình', 'Giới hạn góc và tốc độ', 'Kết nối mạch'];
function GhepMach({ dong }: { dong(): void }) {
  const { mon, dk, datDk, chon, chonMot } = dungRobot(), { viec, che, soat, daQua, loi } = dungThu(), chay = viec !== 'nghi', [bai, datBai] = useState<BaiLam[] | null>(null), g = dk.ghep, khop = khopCanGhep(mon, dk.tenKhop);
  useEffect(() => { void dsBaiMach().then(datBai, () => datBai([])); }, []);
  if (!khop.length) return <p className="mo">Robot chưa có khớp nào do servo hoặc động cơ DC quay, nên chưa có gì để ghép.</p>;
  if (!bai) return <p className="mo">Đang đọc các bài mạch…</p>;
  const b = bai.find((x) => x.id === g?.bai), ban = b ? nangCap(b.ban) : null, ds = chay || (che === 'chuong-trinh' && loi) ? soat : g ? xetGhep(mon, dk, ban) : [];
  const chonBai = (id: string) => { const m = bai.find((x) => x.id === id); datDk({ ghep: m ? { bai: id, tenBai: m.ten, noi: {} } : undefined }); }, xoaBao = () => dungThu.setState({ soat: [], loi: '', daQua: [] });
  const ghep = (k: KhopDong, id: string) => { xoaBao(); const { [k.id]: _, ...noi }: Ghep['noi'] = g!.noi, l = ban!.linhKien.find((x) => x.id === id); datDk({ ghep: { ...g!, noi: l ? { ...noi, [k.id]: { lk: l.id, ten: l.ten, loai: l.loai } } : noi } }); };
  return (
    <>
      <label className="o"><span>Bài mạch điện</span><select value={b ? b.id : ''} disabled={chay} onChange={(e) => { xoaBao(); chonBai(e.target.value); }}><option value="">{g && !b ? `Mất kết nối: ${g.tenBai}` : 'Chưa chọn'}</option>{bai.map((x) => <option key={x.id} value={x.id}>{x.ten}</option>)}</select><small>Bảng ghép lưu trong bài robot. Bài mạch không bị sửa.</small></label>
      {ban && (
        <table className="bang-ghep"><thead><tr><th>Trên robot</th><th>Trong mạch</th></tr></thead><tbody>{khop.map((k) => {
          const c = g!.noi[k.id], lua = lkGhepDuoc(ban, k), mat = c && !ban.linhKien.some((l) => l.id === c.lk);
          return <tr key={k.id} className={chon.includes(k.dongCo!.id) ? 'dang' : ''} onClick={() => chonMot(k.dongCo!.id, false)}><td><button className="ten-khop" aria-label={`Làm nổi bật ${k.dongCo!.ten} trên bàn`}><b>{k.dongCo!.ten}</b><small>{k.ten}</small></button></td><td><select aria-label={`Ghép ${k.dongCo!.ten} với`} value={c?.lk ?? ''} disabled={chay} className={c && !mat ? '' : 'chua'} onChange={(e) => ghep(k, e.target.value)}><option value="">Chưa ghép</option>{mat && <option value={c.lk}>{c.ten} (đã bị xóa)</option>}{lua.map((l) => <option key={l.id} value={l.id}>{tenLk(l)}</option>)}</select>{!lua.length && <small className="mo">Mạch này chưa có {loaiCan(k) === 'servo' ? 'servo' : 'động cơ DC'} nào.</small>}</td></tr>;
        })}</tbody></table>
      )}
      {!chay && <button className="chinh" onClick={() => { void chayChuongTrinh(); dong(); }}><BieuTuong ten="chay" />Chạy chương trình</button>}
      {che === 'chuong-trinh' && <NutDangChay />}
      {che === 'chuong-trinh' && daQua.length > 0 && <p className="mo da-qua">{VIEC.map((v) => <span key={v}>{daQua.includes(v) ? '✓' : '○'} {v}</span>)}</p>}
      {ds.length > 0 && <ul className="ds-soat" aria-label="Kết quả kiểm tra">{ds.map((s, i) => <li key={i}><button className={`tin ${s.muc}`} onClick={() => { const k = khop.find((x) => x.id === s.khop); if (k) chonMot(k.dongCo!.id, false); }}><b>{s.muc === 'loi' ? 'Lỗi' : 'Chú ý'}</b><span>{s.chu}</span></button></li>)}</ul>}
      {ban && !ds.some((s) => s.muc === 'loi') && !chay && <p className="tin tot">Bảng ghép dùng được. M-Lab sẽ xét thêm điện áp và dây lệnh khi chạy.</p>}
    </>
  );
}
/** Xe đã đi tới đâu so với chỗ đậu ghi trong bài. */
function XeDi({ ds }: { ds: KhopDong[] }) {
  const xe = dungThu((s) => s.xe), goc = dungThu((s) => s.goc), vat = dungThu((s) => s.vat), rpm = dungThu((s) => s.rpm), mon = dungRobot((s) => s.mon), suaKt = dungRobot((s) => s.suaKt), t = useMemo(() => tinhXe(mon, goc, vat, rpm), [mon, goc, vat, rpm]), chay = dungThu((s) => s.viec !== 'nghi'), theo = dungXem((s) => s.theoXe);
  return (
    <>
      <p role="status" data-xe={Math.round(xe.quang)}>Đã đi {vietSo(Math.round(xe.quang / 10))} cm, quay {vietSo(Math.round(Math.abs(xe.goc)))} độ{Math.abs(xe.goc) >= 0.5 ? (xe.goc > 0 ? ' sang trái' : ' sang phải') : ''}.</p>
      {t ? <ul className="so-xe" aria-label="Số liệu xe"><li><span>Tốc độ lý thuyết</span><b>{vietSo(Math.round(t.toc) / 1000)} m/s</b></li><li><span>Tốc độ quay</span><b>{vietSo(Math.round(t.quay))} độ/s</b></li><li><span>Vị trí hiện tại</span><b>X {vietSo(Math.round(t.x))}, Y {vietSo(Math.round(t.y))} mm</b></li><li><span>Khoảng cách hai bánh</span><b>{vietSo(Math.round(t.rong * 10) / 10)} mm</b></li></ul> : <p className="luu-y">Xe chưa tự đi được: cần ít nhất hai bánh có động cơ cùng chạm mặt bàn. Bánh vẫn quay tại chỗ.</p>}
      <div className="hang-nut"><button disabled={chay || !xe.vet.length} onClick={datXeVe}>Đặt xe về chỗ cũ</button></div>
      <label className="lap-lai"><input type="checkbox" checked={theo} onChange={(e) => dungXem.setState({ theoXe: e.target.checked })} /> Góc nhìn đi theo xe</label>
      <details><summary>Chỉnh bánh và động cơ</summary>{ds.map((k) => { const b = mon.find((m) => m.id === k.con), dc = k.dongCo!; return <div key={k.id} className="chinh-banh"><b>{k.ten}</b><div className="ba-o hai"><OSo ten="Số vòng không tải" v={Number(dc.kt.rpm)} min={1} max={30000} donVi="v/phút" doi={(v) => suaKt(dc.id, { rpm: v })} /><OSo ten="Tỉ số hộp số" v={Number(dc.kt.tiSo)} min={5} max={1000} donVi=": 1" doi={(v) => suaKt(dc.id, doiTiSo(dc.kt, v))} />{b?.loai.startsWith('banh-xe') && <OSo ten="Đường kính bánh" v={Number(b.kt.dk)} min={15} max={200} doi={(v) => suaKt(b.id, { dk: v })} />}{b?.gan && <OSo ten="Trục cắm sâu vào bánh" v={b.gan.sau} min={0} max={7} doi={(v) => dungRobot.getState().suaGan(b.id, { sau: v })} />}</div></div>; })}<p className="mo">Khoảng cách hai bánh theo đúng chỗ lắp trên robot. Muốn đổi thì chỉnh độ cắm sâu của trục, hoặc lắp giá động cơ sang hàng lỗ khác. Đổi cỡ bánh thì nhớ chỉnh lại chiều cao bánh bi.</p></details>
      <p className="mo">Quãng đường tính theo số vòng bánh quay × chu vi bánh, coi như bánh không trượt. Xe thật đi ít hơn. Mặt bàn rộng {vietSo((MEP * 2) / 1000)} × {vietSo((MEP * 2) / 1000)} m do M-Lab tự chọn. Gặp hộp hoặc mép bàn thì xe dừng. Chỗ đậu xe trong bài không đổi.</p>
    </>
  );
}
const HOP_MAU = [20, 50, 100];
function VatGap() {
  const { mon, them, suaNang, chonMot } = dungRobot(), { vat, viec } = dungThu(), hop = mon.filter((m) => m.loai === 'hop-gap'), kep = Object.values(vat.kep)[0];
  if (!mon.some((m) => m.loai === 'tay-gap')) return null;
  return (
    <section aria-label="Hộp để gắp">
      <h3>Hộp để gắp</h3>
      <p className="luu-y">Hộp nặng thêm vào servo khi tay cầm, và rơi thẳng xuống khi thả. Chưa tính ma sát, lực kẹp, nghiêng, lăn và nảy.</p>
      <p role="status">{!hop.length ? 'Chưa có hộp nào trên bàn.' : kep ? `Tay gắp ${mon.find((m) => m.id === kep.tay)?.ten} đang giữ ${mon.find((m) => vat.kep[m.id])?.ten}.` : 'Chưa giữ hộp nào.'}</p>
      {hop.length > 0 && <ul className="ds-hop">{hop.map((h) => <li key={h.id}><button className="ten-khop" onClick={() => chonMot(h.id, false)}><b>{h.ten}</b><small>{vietSo(Number(h.kt.dai))} × {vietSo(Number(h.kt.rong))} × {vietSo(Number(h.kt.cao))} mm</small></button><OSo ten={`Khối lượng ${h.ten}`} v={khoiLuong(h).g} min={0} max={20000} donVi="g" doi={(g) => suaNang(h.id, { nang: g })} /></li>)}</ul>}
      <div className="hang-nut" role="group" aria-label="Thêm hộp mẫu">{HOP_MAU.map((g) => <button key={g} disabled={viec !== 'nghi'} onClick={() => { them('hop-gap'); suaNang(dungRobot.getState().chon[0], { nang: g }); datDeGap(dungRobot.getState().chon[0]); bao(`Đã đặt hộp ${g} g lên bàn. Muốn chồng lên hộp khác thì sửa vị trí X, Y, Z trong Thông số.`); }}>Hộp {g} g</button>)}</div>
      <div className="hang-nut">{hop.length > 0 ? <button disabled={viec !== 'nghi' || !Object.keys(vat.cho).length} onClick={traHop}>Đặt hộp về chỗ cũ</button> : <button disabled={viec !== 'nghi'} onClick={() => { them('hop-gap'); datDeGap(dungRobot.getState().chon[0]); bao('Đã đặt hộp lên bàn. Kéo hộp vào tầm với của tay gắp.'); }}>Đặt hộp lên bàn</button>}</div>
    </section>
  );
}
/** `dong` đóng bảng trên điện thoại khi bấm chạy, để thấy trọn robot. */
export function BangChay({ dong }: { dong(): void }) {
  const { mon, dk } = dungRobot(), ds = dsKhop(mon, dk.tenKhop), quay = ds.filter((k) => k.kieu === 'quay');
  if (!ds.length) return <div className="noi-dung"><h2>Chạy robot</h2><p>Robot chưa có khớp nào để chạy. Hãy lắp một khớp servo hoặc bánh xe, hoặc mở robot mẫu trong Hướng dẫn.</p></div>;
  return (
    <div className="noi-dung bang-chay">
      <h2>A. Chạy thử động tác</h2>
      <p className="mo">Không cần mạch điện. Phần này chỉ để xem robot cử động ra sao, không phải là đã chạy chương trình.</p>
      {quay.length > 0 && <DongCoThu ds={quay} />}
      {quay.length < ds.length && <ChuoiDongTac dong={dong} />}
      <VatGap />
      <hr />
      <h2>B. Chạy chương trình</h2>
      <p className="mo">Chương trình trong Arduino hoặc ESP32 ảo điều khiển robot qua bài mạch bạn đã ghép. Mạch sai thì robot đứng yên và báo lỗi. Đây vẫn là mô phỏng, không phải robot thật.</p>
      <GhepMach dong={dong} />
    </div>
  );
}
