import { useEffect, useRef, useState, type ReactNode } from 'react';
import { docSo, khongDau, vietSo } from '../giao-dien/chu';
import { DANH_MUC, timLoai } from './danh-muc';
import { NangMon, ThanhTai, ThuSuc } from './BangSuc';
import { DsTuThe, GiuGoc } from './BangTuThe';
import { dsKhop, type KhopDong } from './dieu-khien';
import { datTenKhop, keoKhop, moMauDu } from './dieu-hanh';
import { bao, coTrong, dungRobot, hai } from './kho';
import { BangDiem } from './BangDiem';
import { dungThu } from './thu';
import type { KichThuoc, KieuKhop, LoaiDiem, Mon, Nguon } from './kieu';
import { TEN_NGUON } from './kieu';
import { doiTiSo } from './xe';
import { bienKhop, canhNham, canhRoi, cum, diemCua, gocCum, khopDuoc, loTrung, nacGoc, sauMax, timDiem } from './lap-rap';
import { docTep, dsBai, xuatTep, type BaiRobot } from './luu';
import { dungCanhTay, MAU } from './mau';
import { MAU_DU } from './mau-day-du';
import { BaiHocTungBuoc } from '../bai-hoc/BaiHoc';
import { BAI_ROBOT } from '../bai-hoc/robot';
import { gocTuMo, moTuGoc, servoKeo } from './va-cham';

const NguonSo = ({ nguon, link }: { nguon: Nguon; link?: string }) => {
  const [ten, y] = TEN_NGUON[nguon];
  return <span className={`nguon ${nguon}`} title={y}>{link ? <a href={link} target="_blank" rel="noreferrer">{ten}</a> : ten}</span>;
};
/** Ô nhập số: chỉ ghi nhận khi bấm Enter hoặc rời ô, và chỉ khi số hợp lệ. */
export function OSo({ ten, v, min, max, donVi = 'mm', doi, duoi }: { ten: string; v: number; min: number; max: number; donVi?: string; doi(v: number): void; duoi?: ReactNode }) {
  const dang = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
  const [chu, datChu] = useState(dang(v));
  useEffect(() => datChu(dang(v)), [v]);
  const so = docSo(chu), loi = so === null ? 'Hãy nhập một con số, ví dụ 4,7.' : so < min - 1e-6 || so > max + 1e-6 ? `Nhập từ ${vietSo(min)} đến ${vietSo(max)} ${donVi}.` : '';
  return (
    <label className="o"><span>{ten}</span>
      <span className="so"><input inputMode="decimal" aria-label={ten} value={chu} aria-invalid={!!loi} onChange={(e) => datChu(e.target.value)} onBlur={() => { if (!loi && chu !== dang(v)) doi(so!); }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /><em>{donVi}</em></span>
      {loi ? <small className="loi">{loi} Đang giữ số cũ: {dang(v)} {donVi}.</small> : duoi}
    </label>
  );
}
const TEN_KHOP: Record<KieuKhop, [string, string]> = { 'co-dinh': ['Cố định', 'Hai món dính chặt vào nhau.'], xoay: ['Xoay', 'Món này quay quanh điểm nối, trong giới hạn góc.'], truot: ['Trượt', 'Món này chạy dọc theo trục hoặc ren, trong giới hạn khoảng cách.'] };
const TEN_DIEM: Record<LoaiDiem, string> = { lo: 'Lỗ bắt vít', 'than-vit': 'Thân vít', 'ren-ngoai': 'Ren', 'ren-trong': 'Ren trong', truc: 'Trục', 'lo-truc': 'Lỗ trục', bich: 'Mặt lắp', hoc: 'Chỗ lắp động cơ' };

/* ---------- Thông số ---------- */
export function ThongSoRobot({ dong }: { dong(): void }) {
  const { mon, chon } = dungRobot();
  if (chon.length > 1) return <div className="noi-dung"><h2>Đang chọn {chon.length} món</h2><p>Kéo một món bất kỳ trong số này để dời tất cả. Bạn cũng có thể xoay, nhân đôi hoặc xóa cùng lúc.</p><Xoay /></div>;
  const m = mon.find((x) => x.id === chon[0]);
  return m ? <MotMon key={m.id} m={m} dong={dong} /> : <div className="noi-dung"><h2>Chưa chọn món nào</h2><p>Bấm vào một món trên bàn để xem kích thước, thông số và các điểm nối của nó.</p></div>;
}
function Xoay() {
  const { xoay, xuongBan } = dungRobot.getState();
  return (
    <>
      <h3>Xoay cả cụm</h3>
      <div className="luoi-xoay">{(['X', 'Y', 'Z'] as const).map((t, i) => <div key={t} role="group" aria-label={`Xoay quanh trục ${t}`}><b className={`truc-${t}`}>{t}</b>{[-90, -15, 15, 90].map((g) => <button key={g} onClick={() => xoay(i as 0 | 1 | 2, g)}>{g > 0 ? '+' : '−'}{Math.abs(g)}°</button>)}</div>)}</div>
      <button onClick={xuongBan}>Đặt xuống mặt bàn</button>
    </>
  );
}
function MotMon({ m, dong }: { m: Mon; dong(): void }) {
  const s = dungRobot(), l = timLoai(m.loai)!, goc = s.mon.find((x) => x.id === gocCum(s.mon, m.id))!, soCum = cum(s.mon, m.id).size;
  const [ten, datTen] = useState(m.ten), [thay, datThay] = useState('');
  useEffect(() => datTen(m.ten), [m.ten]);
  const cung = DANH_MUC.filter((x) => x.nhom === l.nhom && x.loai !== l.loai), ds = diemCua(m), khop = l.kichThuoc.filter((k) => !(k.kieu === 'so' && k.khop));
  const khac = khop.some((k) => m.kt[k.id] !== k.macDinh);
  return (
    <div className="noi-dung">
      <h2>{l.ten}</h2>
      <p>{l.chucNang}</p>
      {l.luuY && <p className="luu-y"><b>Lưu ý:</b> {l.luuY}</p>}
      <label className="o"><span>Tên trên bàn</span><input value={ten} maxLength={40} onChange={(e) => datTen(e.target.value)} onBlur={() => { const t = ten.trim(); if (t && t !== m.ten) s.datTenMon(m.id, t); else datTen(m.ten); }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>

      {m.gan && <ChoGan m={m} />}

      <h3>{soCum > 1 ? `Vị trí cả cụm (${soCum} món)` : 'Vị trí trên bàn'}</h3>
      {soCum > 1 && <p className="mo">Số dưới đây là chỗ đứng của món gốc {goc.ten}. Đổi số thì cả cụm dời theo.</p>}
      <div className="ba-o">{(['X', 'Y', 'Z'] as const).map((t, i) => <OSo key={t} ten={t} v={goc.p[i]} min={-600} max={600} doi={(v) => s.datViTri(m.id, i as 0 | 1 | 2, v)} />)}</div>
      <Xoay />

      <h3>Kích thước</h3>
      {khop.map((k) => <OKichThuoc key={k.id} k={k} m={m} />)}
      {khac && <button onClick={() => s.suaKt(m.id, Object.fromEntries(khop.map((k) => [k.id, k.macDinh])))}>Trả về số ban đầu</button>}
      <p className="mo">Đổi cỡ xong, M-Lab kiểm tra lại mọi chỗ nối. Chỗ nào không còn vừa sẽ được tách ra và báo lý do.</p>

      <NangMon m={m} />

      <h3>Thông số</h3>
      <ul className="ds-so">{l.thongSo.map((t) => <li key={t.ten}><span>{t.ten}</span><b>{t.giaTri}</b><NguonSo nguon={t.nguon} link={t.link} /></li>)}</ul>

      {cung.length > 0 && <><h3>Thay bằng món khác</h3><div className="so"><select aria-label="Thay bằng" value={thay} onChange={(e) => datThay(e.target.value)}><option value="">Chọn món thay thế</option>{cung.map((x) => <option key={x.loai} value={x.loai}>{x.ten}</option>)}</select><button disabled={!thay} onClick={() => { s.thayBang(m.id, thay); datThay(''); }}>Thay</button></div></>}

      {ds.length > 0 && <><h3>Điểm nối ({ds.length})</h3>
      <p className="mo">Bấm “Lắp” để nối điểm này với một món khác.</p></>}
      <ul className="ds-chan">{ds.map((d) => { const trong = coTrong(s.mon, m.id, d.id); return <li key={d.id}><i className={`cham d-${d.loai}`} /><span>{d.ten}<small>{TEN_DIEM[d.loai]} {d.loai === 'truc' || d.loai === 'lo-truc' ? `${vietSo(d.co)} mm` : `M${vietSo(d.co)}`}{trong ? '' : ', đã lắp'}</small></span><button disabled={!trong} aria-label={`Lắp ${d.ten}`} onClick={() => { s.batDauLap(m.id, d.id); dong(); }}>Lắp</button></li>; })}</ul>
    </div>
  );
}
function OKichThuoc({ k, m }: { k: KichThuoc; m: Mon }) {
  const { suaKt } = dungRobot.getState(), v = m.kt[k.id], tuNhap = v !== k.macDinh && k.nguon !== 'tu-chon';
  const nguon = <small className="hang-nguon">{tuNhap ? <span className="nguon nhap">Bạn nhập</span> : <NguonSo nguon={k.nguon} link={k.link} />}{tuNhap && k.kieu === 'so' && <> Số gốc: {vietSo(k.macDinh)} {k.donVi ?? 'mm'}.</>}{k.giaiThich && <> {k.giaiThich}</>}</small>;
  if (k.kieu === 'so') return <OSo ten={k.ten} v={Number(v)} min={k.min} max={k.max} donVi={k.donVi} doi={(x) => suaKt(m.id, k.id === 'tiSo' ? doiTiSo(m.kt, x) : { [k.id]: x })} duoi={nguon} />;
  return <label className="o"><span>{k.ten}</span><select value={v} onChange={(e) => suaKt(m.id, { [k.id]: e.target.value })}>{k.luaChon.map(([g, c]) => <option key={g} value={g}>{c}</option>)}</select>{nguon}</label>;
}
/** Chỗ món này đang gắn: kiểu khớp, giới hạn, góc lắp, độ sâu. */
function ChoGan({ m }: { m: Mon }) {
  const s = dungRobot(), g = m.gan!, cha = s.mon.find((x) => x.id === g.cha)!, [dc, dn] = hai(s.mon, m), kieu = khopDuoc(dc, dn), nac = nacGoc(dc, dn), sm = sauMax(dc, dn), b = bienKhop(g.khop.kieu, dc, dn, g.sau), trung = loTrung(s.mon, m.id), dv = g.khop.kieu === 'truot' ? 'mm' : 'độ', khop = dsKhop(s.mon, s.dk.tenKhop).find((k) => k.con === m.id && k.kieu !== 'gap');
  return (
    <section className="cho-gan" aria-label="Chỗ đang gắn">
      <h3>Đang gắn vào {cha.ten}</h3>
      <p className="mo">{dn.ten} của món này nối với {dc.ten.toLowerCase()} của {cha.ten}.</p>
      {trung > 0 && <p className="mo">{trung === 1 ? 'Mới có 1 lỗ trùng nhau. Ngoài đời một con ốc vẫn làm món này xoay được, hãy chỉnh góc để có 2 lỗ trùng.' : `Có ${trung} lỗ trùng nhau, bắt ốc vào các lỗ này là chắc.`}</p>}
      <label className="o"><span>Kiểu khớp</span><select value={g.khop.kieu} disabled={kieu.length < 2} onChange={(e) => s.suaKhop(m.id, { kieu: e.target.value as KieuKhop })}>{kieu.map((k) => <option key={k} value={k}>{TEN_KHOP[k][0]}</option>)}</select><small>{TEN_KHOP[g.khop.kieu][1]}{kieu.length < 2 && ' Chỗ nối này chỉ có một kiểu khớp hợp lý.'}</small></label>
      {g.khop.kieu !== 'co-dinh' && <>{khop && <ThanhKhop k={khop} />}<div className="ba-o hai"><OSo ten="Nhỏ nhất" v={g.khop.min} min={b.min} max={g.khop.max} donVi={dv} doi={(v) => s.suaKhop(m.id, { min: v })} /><OSo ten="Lớn nhất" v={g.khop.max} min={g.khop.min} max={b.max} donVi={dv} doi={(v) => s.suaKhop(m.id, { max: v })} /></div></>}
      {nac === 1
        ? <OSo ten="Góc lắp" v={g.goc} min={-180} max={180} donVi="độ" doi={(v) => s.suaGan(m.id, { goc: v })} duoi={<small>{g.khop.kieu === 'xoay' ? 'Vị trí của món khi khớp ở 0 độ.' : 'Xoay món này quanh điểm nối.'}</small>} />
        : <button onClick={() => s.suaGan(m.id, { goc: g.goc + nac })}>Xoay chỗ lắp {nac}°</button>}
      {sm > 0 && <OSo ten="Cắm sâu" v={g.sau} min={0} max={sm} doi={(v) => s.suaGan(m.id, { sau: v })} />}
      <button onClick={() => { s.chonMot(m.id, false); dungRobot.getState().thaoChon(); }}>Tháo {m.ten} khỏi {cha.ten}</button>
    </section>
  );
}

/* ---------- Khớp ---------- */
function Keo({ nhan, v, min, max, donVi, khoa, doi }: { nhan: string; v: number; min: number; max: number; donVi: string; khoa?: boolean; doi(v: number): void }) {
  return (
    <label className="khop"><span><b>{nhan}</b><em>{vietSo(Math.round(v * 10) / 10)} {donVi}</em></span>
      <input type="range" min={min} max={max} step={donVi === 'mm' ? 0.5 : 1} value={v} disabled={max <= min || khoa} aria-valuetext={`${vietSo(Math.round(v * 10) / 10)} ${donVi}`} onChange={(e) => doi(Number(e.target.value))} />
      <small><span>{vietSo(min)}</span><span>{vietSo(max)}</span></small></label>
  );
}
/** Thanh kéo của một khớp. Kéo chỉ là thử, bài và tư thế đã lưu giữ nguyên cho tới khi bấm ghi. */
export function ThanhKhop({ k }: { k: KhopDong }) {
  const v = dungThu((s) => s.goc[k.id]) ?? k.gt, chay = dungThu((s) => s.viec !== 'nghi'), servo = k.kieu === 'gap' && !!k.dongCo, d = (x: number) => (servo ? gocTuMo(x) : x), ten = k.ten === k.nhan ? k.nhan : `${k.ten}, ${k.nhan}`;
  return <Keo nhan={ten} v={k.kieu === 'quay' ? (v % 360) : d(v)} min={d(k.min)} max={servo ? Math.min(180, Math.round(d(k.max))) : k.max} donVi={k.kieu === 'truot' || (k.kieu === 'gap' && !servo) ? 'mm' : 'độ'} khoa={chay} doi={(x) => keoKhop(k.id, servo ? moTuGoc(x) : x)} />;
}
function MotKhop({ k }: { k: KhopDong }) {
  const [sua, datSua] = useState(false), [ten, datTen] = useState(''), chon = dungRobot((s) => s.chonMot), mo = dungThu((s) => s.goc[k.id]) ?? k.gt, xong = () => { if (sua) { if (ten.trim() !== (k.ten === k.nhan ? '' : k.ten)) datTenKhop(k.id, ten); datSua(false); } };
  const keo = k.kieu === 'gap' && !k.dongCo ? servoKeo(dungRobot.getState().mon, dungRobot.getState().mon.find((m) => m.id === k.id)!) : null;
  return (
    <div className="mot-khop"><ThanhKhop k={k} /><ThanhTai id={k.id} />
      {k.kieu === 'gap' && <p className="mo">{k.dongCo ? `Servo quay bánh răng, hai ngón mở ${vietSo(Math.round(mo * 10) / 10)} mm.` : keo && 'loi' in keo ? keo.loi : ''}</p>}
      {k.dongCo?.loai === 'dong-co-n20' && <p className="mo">Động cơ này quay liên tục. Muốn cho chạy thử thì mở bảng Chạy.</p>}
      {sua ? <div className="so"><input aria-label={`Tên mới cho ${k.nhan}`} value={ten} maxLength={40} placeholder="Ví dụ: Vai" autoFocus onChange={(e) => datTen(e.target.value)} onBlur={xong} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /><button onClick={xong}>Xong</button></div>
        : <><button className="the" onClick={() => { datTen(k.ten === k.nhan ? '' : k.ten); datSua(true); }}>Đặt tên khớp</button><button className="the" onClick={() => chon(k.con, false)}>Chọn trên bàn</button></>}
    </div>
  );
}
export function BangKhop({ dong }: { dong(): void }) {
  const { mon, dk, ganTruc } = dungRobot(), ds = dsKhop(mon, dk.tenKhop), nham = canhNham(mon), cho = nham ?? (ds.length ? null : canhRoi(mon));
  return (
    <div className="noi-dung">
      <h2>Các khớp cử động</h2>
      {!ds.length
        ? <p>Chưa có khớp nào. Hãy lắp cánh servo vào trục servo, hoặc lắp bánh xe vào trục động cơ, rồi quay lại đây để kéo thử.</p>
        : <p className="mo">Kéo thanh để quay hoặc trượt khớp. Kéo chỉ là thử, bài và tư thế đã lưu không đổi cho tới khi bạn bấm ghi.</p>}
      {cho && <div className="canh-cho"><p>{nham ? `${cho.canh.ten} đang bắt vít vào thân ${cho.servo.ten}, chưa cắm vào trục nên không quay được.` : `${cho.canh.ten} chưa gắn vào trục của ${cho.servo.ten}. Đặt chồng lên nhau thôi thì chưa thành khớp.`}</p><button className="chinh" onClick={() => ganTruc(cho.canh.id, cho.servo.id)}>Gắn {cho.canh.ten} vào trục {cho.servo.ten}</button></div>}
      <BangDiem dong={dong} />
      {ds.map((k) => <MotKhop key={k.id} k={k} />)}
      {ds.length > 0 && <GiuGoc />}
      {ds.some((k) => k.kieu !== 'quay') && <DsTuThe />}
      <ThuSuc />
      <p className="mo">Đây là mô phỏng và tính bằng công thức, không phải robot thật đang chạy.</p>
    </div>
  );
}

/* ---------- Hướng dẫn ---------- */
export function HuongDan({ dong }: { dong(): void }) {
  const [soKhop, datSoKhop] = useState(4), { mon, taoBai } = dungRobot(), thuGoc = dungThu((s) => s.goc), lo = (m?: Mon) => m?.loai, tim = (id?: string) => mon.find((m) => m.id === id);
  const noi = (a: string, b: string) => mon.some((m) => m.gan && ((lo(m)?.startsWith(a) && lo(tim(m.gan.cha))?.startsWith(b)) || (lo(m)?.startsWith(b) && lo(tim(m.gan.cha))?.startsWith(a))));
  const nho = /^servo-(sg90|mg90s)$/, coServo = mon.some((m) => nho.test(m.loai)), canh = mon.find((m) => m.gan && [m.gan.diemCon, m.gan.diemCha].includes('rang') && [m.loai, lo(tim(m.gan.cha))].includes('canh-servo-nho') && [m.loai, lo(tim(m.gan.cha))].some((x) => nho.test(x!)));
  const buoc: [string, boolean][] = [
    ['Mở Linh kiện, đặt “Giá đứng cho servo nhỏ” lên bàn', mon.some((m) => m.loai === 'gia-dung-nho')],
    ['Đặt thêm một Servo SG90', coServo],
    ['Bấm vào servo, bấm Lắp. Chọn “Hai tai bắt vít, mặt dưới”, rồi chọn chỗ lắp servo trên giá đứng', noi('servo-', 'gia-dung-nho')],
    ['Đặt “Cánh servo nhỏ”. Kéo cánh tới đầu trục servo, thấy dòng “Thả tay để gắn” thì thả', !!canh],
    ['Mở bảng Khớp và kéo thanh để cánh servo quay', !!canh && dsKhop(mon).some((k) => (k.con === canh.id || k.con === canh.gan!.cha) && (thuGoc[k.id] ?? k.gt) !== 90)],
  ];
  return (
    <div className="noi-dung">
      <BaiHocTungBuoc phong="robot" ds={BAI_ROBOT} cuoi="Phòng Cơ khí và phòng Tự động hóa chưa mở, nên chưa có bài học cho hai phòng đó." />
      <h2>Bài 1: Lắp một khớp servo</h2>
      <p>Servo là động cơ quay được tới đúng góc bạn muốn. Lắp nó vào giá, gắn cánh vào trục là bạn có một khớp robot.</p>
      <ol className="buoc">{buoc.map(([t, ok]) => <li key={t} className={ok ? 'xong' : ''}><i aria-hidden="true">{ok ? '✓' : ''}</i><span>{t}<span className="an">{ok ? ' (đã xong)' : ' (chưa xong)'}</span></span></li>)}</ol>
      {buoc.every((b) => b[1]) && <p className="muc dieu-khien" role="status"><b>Xong khớp đầu tiên!</b> Hãy lắp thêm một thanh nối vào cánh servo để làm cánh tay.</p>}
      <h2>Bài mẫu hoàn chỉnh</h2>
      <p className="mo">Hai bài đầu có sẵn robot, mạch điện, chương trình và bảng ghép. Bài thứ ba để tập tìm và sửa chỗ thiếu sức. Bài thứ tư cho robot tự tính góc khớp từ điểm. Mở ra là bài mới, sửa thoải mái.</p>
      <ul className="ds-mau du">{MAU_DU.map((b) => <li key={b.ten}><span><b>{b.ten}</b><small>{b.moTa}</small><details><summary>Các bước làm</summary><ol>{b.buoc.map((t) => <li key={t}>{t}</li>)}</ol></details></span><button aria-label={`Mở bài mẫu ${b.ten}`} onClick={() => void moMauDu(b).then(() => { dong(); bao('Đã mở bài mẫu. Mở bảng Chạy để cho robot chạy.'); }, () => bao('Trình duyệt không cho lưu bài trên máy.'))}>Mở</button></li>)}</ul>
      <h2>Tạo cánh tay robot</h2>
      <div className="tao-tay">
        <p className="mo">Chọn số khớp, chưa tính tay gắp. M-Lab lắp đủ đế, các khớp, tay gắp, ốc vít và ba tư thế mẫu thành một robot mới. Cánh tay càng nhiều khớp thì càng nặng. Tạo xong, mở bảng Khớp để xem servo có đủ sức không.</p>
        <div className="chon-so" role="group" aria-label="Số khớp">{[2, 3, 4, 5, 6].map((n) => <button key={n} aria-pressed={soKhop === n} onClick={() => datSoKhop(n)}>{n}</button>)}</div>
        <button className="chinh" onClick={() => { const { mon: m, dk } = dungCanhTay(soKhop); void taoBai(`Cánh tay ${soKhop} khớp`, m, dk).then(dong, () => bao('Trình duyệt không cho lưu bài trên máy.')); }}>Tạo cánh tay {soKhop} khớp</button>
      </div>
      <h2>Robot mẫu</h2>
      <p className="mo">Mỗi mẫu mở thành một bài mới, sửa thoải mái. Bài đang làm vẫn được giữ trong mục Bài làm.</p>
      <ul className="ds-mau">{MAU.map((b) => <li key={b.ten}><span><b>{b.ten}</b><small>{b.moTa}</small></span><button aria-label={`Mở mẫu ${b.ten}`} onClick={() => void taoBai(`Mẫu: ${b.ten}`, b.tao()).then(dong, () => bao('Trình duyệt không cho lưu bài trên máy.'))}>Mở</button></li>)}</ul>
      <h2>Cách dùng bàn 3D</h2>
      <ul className="cach-dung">
        <li><b>Xoay góc nhìn:</b> kéo ở chỗ trống bằng một ngón tay, hoặc chuột trái.</li>
        <li><b>Phóng to, thu nhỏ:</b> chụm hai ngón tay, hoặc lăn chuột.</li>
        <li><b>Dời góc nhìn:</b> kéo bằng hai ngón tay, hoặc chuột phải.</li>
        <li><b>Dời một món:</b> bấm để chọn (viền cam), rồi kéo chính món đó. Các món đã gắn với nó đi theo.</li>
        <li><b>Lắp nhanh:</b> kéo món tới gần chỗ nối hợp với nó, thấy dòng “Thả tay để gắn” thì thả.</li>
        <li><b>Gắp hộp:</b> mở bảng Khớp, bấm “Chỉ điểm trên bàn”, chạm vào hộp, bấm “Đi tới” rồi “Kẹp”. Chạm chỗ mới, bấm “Đi tới” rồi “Thả”.</li>
        <li><b>Đi tới điểm:</b> mở bảng Khớp, bấm “Chỉ điểm trên bàn”, chạm chỗ muốn tới. Kéo mũi tên đỏ, xanh lá, xanh dương để chỉnh điểm, kéo chấm cam để dời ngang.</li>
        <li><b>Món màu đỏ:</b> hai món đang xuyên vào nhau, ngoài đời không lắp được như vậy. Bấm dòng báo đỏ trên bàn để xem là những món nào.</li>
        <li><b>Lưới trên bàn:</b> mỗi ô nhỏ 10 mm, ô đậm 50 mm. Trục X đỏ, Y xanh lá, Z xanh dương hướng lên.</li>
      </ul>
      <h3>Màu của số liệu</h3>
      <ul className="ds-so">{(Object.keys(TEN_NGUON) as Nguon[]).map((n) => <li key={n}><NguonSo nguon={n} /><span>{TEN_NGUON[n][1]}</span></li>)}</ul>
    </div>
  );
}

/* ---------- Bài làm ---------- */
export function BaiLamRobot({ dong }: { dong(): void }) {
  const s = dungRobot(), [ds, datDs] = useState<BaiRobot[]>([]), [hoiXoa, datHoiXoa] = useState(''), chonTep = useRef<HTMLInputElement>(null);
  const tai = () => void dsBai().then(datDs, () => {});
  useEffect(tai, [s.id, s.luu]);
  const thu = (f: () => Promise<void>, dongLai = true) => void f().then(() => { tai(); if (dongLai) dong(); }, () => bao('Trình duyệt không cho lưu trên máy. Hãy kiểm tra bộ nhớ còn trống, và không dùng tab ẩn danh.'));
  const saoLuu = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([xuatTep(s.ten, s.mon, s.dk)], { type: 'application/json' }));
    a.download = `${khongDau(s.ten).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'robot'}.mlab-robot.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    bao('Đã tạo tệp sao lưu. Tìm trong mục Tải xuống của máy.');
  };
  const moTep = async (f?: File) => { if (!f) return; let kq; try { kq = docTep(await f.text()); } catch (e) { return bao((e as Error).message); } thu(() => s.taoBai(kq.ten, kq.mon, kq.dk)); };
  return (
    <div className="noi-dung">
      <label className="o"><span>Tên robot đang mở</span><input value={s.ten} maxLength={60} onChange={(e) => s.doiTen(e.target.value)} /></label>
      <div className="hang-nut">
        <button className="chinh" onClick={() => thu(() => s.taoBai('Robot mới'))}>Tạo robot mới</button>
        <button onClick={saoLuu}>Sao lưu thành tệp</button>
        <button onClick={() => chonTep.current!.click()}>Mở tệp sao lưu</button>
        <input ref={chonTep} type="file" accept=".json,application/json" hidden onChange={(e) => { void moTep(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <p className="mo">Robot được tự lưu trên máy này, ở chỗ riêng, không lẫn với bài mạch điện. Hãy sao lưu bài quan trọng, vì xóa dữ liệu trình duyệt sẽ mất bài.</p>
      <h3>Các robot trên máy</h3>
      <ul className="ds-bai">{ds.map((b) => (
        <li key={b.id} className={b.id === s.id ? 'dang-mo' : ''}>
          <button className="mo-bai" onClick={() => (b.id === s.id ? dong() : thu(() => s.moBai(b.id)))}><b>{b.ten}</b><small>{b.id === s.id ? 'Đang mở, ' : ''}{b.ban.mon.length} món, sửa lúc {new Date(b.suaLuc).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</small></button>
          {hoiXoa === b.id
            ? <span className="xac-nhan">Xóa hẳn? <button className="nguy" onClick={() => { datHoiXoa(''); thu(() => s.boBai(b.id), false); }}>Xóa</button><button onClick={() => datHoiXoa('')}>Giữ lại</button></span>
            : <button onClick={() => datHoiXoa(b.id)} aria-label={`Xóa bài ${b.ten}`}>Xóa</button>}
        </li>))}</ul>
    </div>
  );
}
export const tenDiem = (ds: Mon[], mon: string, d: string) => { const m = ds.find((x) => x.id === mon); return m ? `${m.ten}: ${timDiem(m, d)?.ten ?? ''}` : ''; };
