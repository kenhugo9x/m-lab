import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { vietSo } from '../giao-dien/chu';
import { timLoai } from './danh-muc';
import { khoiLuong, tongNang } from './khoi-luong';
import { ketLuan, type MucKL } from './ket-luan';
import { dungRobot } from './kho';
import { DOI_CHIEU, soLieu, TEN_XM } from './so-lieu';
import { DIEN_AP, mucTai, SucNang, xetCaChuoi, xetTuThe, type Dinh } from './suc-nang';
import { VAT_TRONG } from './xet-dong';

const KY: Record<MucKL, string> = { tot: 'Đạt', 'canh-bao': 'Chú ý', loi: 'Chưa đạt' }, pct = (x: number | null) => (x === null ? 'thiếu số liệu' : `${Math.round(x)}%`), mot = (x: number) => vietSo(Math.round(x * 10) / 10);
const DongDinh = ({ d }: { d: Dinh }) => <tr className={`tai ${d.tai.muc}`}><td>{d.ten}</td><td>{d.tai.ten}</td><td><b>{pct(d.tai.pct)}</b></td></tr>;
/** Trang riêng, mở đè lên phòng Robot. Chỉ đọc bài đang mở rồi tính, không sửa gì. */
export function TrangKetLuan({ dong }: { dong(): void }) {
  const { mon, dk, ten } = dungRobot(), kl = useMemo(() => ketLuan(mon, dk), [mon, dk]), o = useRef<HTMLDialogElement>(null);
  const x = useMemo(() => { const s = new SucNang(mon, dk); return { the: xetTuThe(s, dk.tuThe), chuoi: xetCaChuoi(s, dk, {}, VAT_TRONG).buoc }; }, [mon, dk]);
  useEffect(() => { o.current?.showModal(); }, []);
  const robot = mon.filter((m) => m.loai !== 'hop-gap'), loai = [...new Set(robot.map((m) => m.loai))], phieu = loai.flatMap((l) => soLieu(l)), uoc = robot.filter((m) => khoiLuong(m).nguon === 'uoc').sort((a, b) => khoiLuong(b).g - khoiLuong(a).g);
  return createPortal(
    <dialog ref={o} className="trang-ket-luan" aria-labelledby="tieu-de-ket-luan" onClose={dong}>
      <header><h1 id="tieu-de-ket-luan">KẾT LUẬN TRƯỚC KHI MUA LINH KIỆN</h1><button autoFocus onClick={() => o.current?.close()}>Quay lại robot</button></header>
      <div className="noi-dung">
        <p>{ten}: nặng <b>{mot(tongNang(robot))} g</b>, {robot.length} món. Tính với servo cấp {vietSo(dk.dienAp ?? DIEN_AP)} V.</p>
        <p className={`tin ${kl.muc}`} role="status"><b>{kl.chinh}</b></p>
        {kl.cau.map((c) => <section key={c.hoi} aria-label={c.hoi}><h2>{c.hoi}</h2><ul>{c.dong.map((d) => <li key={d.chu} className={`tin ${d.muc}`}><b>{KY[d.muc]}</b><span>{d.chu}</span></li>)}</ul></section>)}
        {kl.khuyen.length > 0 && <section aria-label="Cảnh báo và khuyến nghị"><h2>Cảnh báo và khuyến nghị</h2><ol className="khuyen">{kl.khuyen.map((k) => <li key={k}>{k}</li>)}</ol></section>}
        {kl.bang && <section aria-label="Bảng tải trọng servo"><h2>Bảng tải trọng servo</h2><p className="mo">Tải ở tư thế nặng nhất, khi tay gắp cầm vật nặng dần.</p><div className="cuon-ngang"><table><thead><tr><th>Khớp</th>{kl.bang.nang.map((g) => <th key={g}>{g ? `${g} g` : 'Không cầm'}</th>)}</tr></thead><tbody>{kl.bang.dong.map((d) => <tr key={d.id}><td>{d.ten} ({d.servo})</td>{d.pct.map((p, i) => <td key={i} className={`tai ${mucTai(p)}`}><b>{pct(p)}</b></td>)}</tr>)}</tbody></table></div></section>}
        {x.the.length > 0 && <section aria-label="Từng tư thế"><h2>Từng tư thế đã lưu</h2><p className="mo">Servo nặng nhất ở mỗi tư thế, lúc tay không cầm vật.</p><div className="cuon-ngang"><table><thead><tr><th>Tư thế</th><th>Khớp</th><th>Tải</th></tr></thead><tbody>{x.the.map((d, i) => <DongDinh key={i} d={d} />)}</tbody></table></div></section>}
        {x.chuoi.length > 0 && <section aria-label="Từng bước của chuỗi"><h2>Từng bước của chuỗi động tác</h2><p className="mo">Xét cứ mỗi 3 độ trên đường đi, có tính hộp khi tay đang kẹp.</p><div className="cuon-ngang"><table><thead><tr><th>Bước</th><th>Khớp</th><th>Tải</th></tr></thead><tbody>{x.chuoi.map((d, i) => <DongDinh key={i} d={d} />)}</tbody></table></div></section>}
        {phieu.length > 0 && <section aria-label="Phiếu số liệu"><h2>Số liệu có nguồn</h2><p className="mo">{DOI_CHIEU}</p><div className="cuon-ngang"><table className="phieu"><thead><tr><th>Linh kiện</th><th>Thông số</th><th>Giá trị</th><th>Nguồn</th><th>Ngày tra</th><th>Mức xác minh</th></tr></thead><tbody>{phieu.map((p, i) => <tr key={i}><td>{timLoai(p.loai)!.ten}</td><td>{p.ten}</td><td>{vietSo(p.gia)} {p.donVi}{p.ap ? ` ở ${vietSo(p.ap)} V` : ''}{p.ghiChu && <small>{p.ghiChu}</small>}</td><td><a href={p.link} target="_blank" rel="noreferrer">{p.nguon}</a></td><td>{p.ngay.split('-').reverse().join('/')}</td><td title={TEN_XM[p.xm][1]}>{TEN_XM[p.xm][0]}</td></tr>)}</tbody></table></div></section>}
        {uoc.length > 0 && <section aria-label="Số ước lượng"><h2>Ước lượng, cần cân thực tế</h2><p className="mo">Xếp từ nặng tới nhẹ. Cân món thật rồi nhập vào bảng Thông số của món đó.</p><details><summary>{uoc.length} món</summary><div className="cuon-ngang"><table><tbody>{uoc.map((m) => <tr key={m.id}><td>{m.ten}</td><td>{timLoai(m.loai)!.ten}</td><td>{mot(khoiLuong(m).g)} g</td></tr>)}</tbody></table></div></details></section>}
        <p className="mo">Kết quả tính bằng công thức lúc đứng yên hoặc cử động chậm, chưa phải robot thật đã chạy. Chưa tính rung, giật, quay nhanh, phanh gấp, độ võng của khung.</p>
      </div>
    </dialog>, document.body);
}
