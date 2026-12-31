import { useEffect, useState } from 'react';
import type { MucDo, NutLK, ThongSo as TS } from '../kieu';
import { KyHieu } from '../linh-kien/ky-hieu';
import { timLinhKien } from '../linh-kien/danh-muc';
import { bamChan, dung, dungMay, laViDieuKhien } from '../mo-phong';
import { layLoaiServo } from '../tinh-toan/servo';
import { vietDo } from '../tinh-toan/so-do';
import { MAU_DAY, dungKho } from '../trang-thai';
import { docSo, vietSo } from './chu';

const MUC: Record<MucDo, [string, string]> = {
  xem: ['Chỉ để xem', 'Đặt và nối dây được, chưa có tính toán.'],
  'dieu-khien': ['Điều khiển được', 'Chạy theo chương trình hoặc thanh kéo. Dòng điện lấy theo số liệu điển hình, đổi theo lúc nghỉ và lúc làm việc; món thật có thể lệch vài chục phần trăm.'],
  'tinh-toan': ['Tính toán thật', 'Điện áp và dòng điện được tính bằng ngspice, theo thông số điển hình của linh kiện.'],
};

export function ThongSo({ lapTrinh, vietMa }: { lapTrinh(id: string): void; vietMa(id: string): void }) {
  const s = dungKho();
  const chon = s.nut.filter((n) => n.selected);
  const chonDay = s.day.filter((d) => d.selected);
  if (chon.length > 1) return <div className="noi-dung"><h2>Đang chọn {chon.length} linh kiện</h2><p>Bạn có thể xoay, nhân đôi hoặc xóa cùng lúc bằng thanh công cụ trên bàn.</p></div>;
  if (chon.length === 1) return <MotLinhKien key={chon[0].id} n={chon[0]} lapTrinh={lapTrinh} vietMa={vietMa} />;
  if (chonDay.length === 1) {
    const d = chonDay[0];
    const ten = (id: string, chan: string) => { const n = s.nut.find((x) => x.id === id)!; return `${n.data.ten}: ${timLinhKien(n.data.loai)!.chan.find((p) => p.id === chan)!.ten}`; };
    return (
      <div className="noi-dung">
        <h2>Dây điện</h2>
        <p>Từ <b>{ten(d.source, d.sourceHandle!)}</b><br />đến <b>{ten(d.target, d.targetHandle!)}</b></p>
        <h3>Màu dây</h3>
        <div className="mau-day">{MAU_DAY.map(([m, t]) => <button key={m} style={{ background: m }} aria-label={t} title={t} aria-pressed={d.data!.mau === m} onClick={() => s.doiMau(d.id, m)} />)}</div>
        <p className="mo">Màu chỉ để dễ nhìn, không đổi cách mạch hoạt động. Thói quen chung: đỏ là cực dương, đen là cực âm.</p>
        <h3>Đổi chỗ nối</h3>
        <div className="hang-nut"><button disabled={s.khoa} onClick={() => s.doiDau(d.id, 'source')}>Chuyển đầu ở {ten(d.source, d.sourceHandle!)}</button><button disabled={s.khoa} onClick={() => s.doiDau(d.id, 'target')}>Chuyển đầu ở {ten(d.target, d.targetHandle!)}</button></div>
        <p className="mo">Bấm xong thì chạm vào chân mới trên bàn.</p>
        <button className="nguy" onClick={s.xoaChon}>Xóa dây này</button>
      </div>
    );
  }
  return <div className="noi-dung"><h2>Chưa chọn linh kiện</h2><p>Bấm vào một linh kiện hoặc một dây điện trên bàn để xem và đổi thông số.</p></div>;
}

function MotLinhKien({ n, lapTrinh, vietMa }: { n: NutLK; lapTrinh(id: string): void; vietMa(id: string): void }) {
  const kq = dungMay((s) => s.kq);
  const s = dungKho();
  const l = timLinhKien(n.data.loai)!;
  const daNoi = (chan: string) => s.day.filter((d) => (d.source === n.id && d.sourceHandle === chan) || (d.target === n.id && d.targetHandle === chan)).length;
  const ds = l.chan.length > 40 ? l.chan.filter((p) => daNoi(p.id)) : l.chan;
  const [ten, datTen] = useState(n.data.ten);
  useEffect(() => datTen(n.data.ten), [n.data.ten]);
  const xongTen = () => { const t = ten.trim(); if (t && t !== n.data.ten) s.suaNut(n.id, { ten: t }); else datTen(n.data.ten); };
  return (
    <div className="noi-dung">
      <h2>{l.ten}</h2>
      <p className={`muc ${l.mucDo}`}><b>{MUC[l.mucDo][0]}</b> {MUC[l.mucDo][1]}</p>
      <p>{l.moTa}</p>
      <div className="ky-hieu"><KyHieu loai={l.loai} /><span>Ký hiệu: <b>{l.kyHieu}</b><small>Hình bên là cách vẽ món này trong sơ đồ mạch.</small></span></div>
      {l.luuY && <p className="luu-y"><b>Lưu ý:</b> {l.luuY}</p>}
      {laViDieuKhien(n.data.loai) && <button className="chinh" onClick={() => { dung(); lapTrinh(n.id); }}>Lập trình bằng khối lệnh</button>}
      {laViDieuKhien(n.data.loai) && <button onClick={() => { dung(); vietMa(n.id); }}>Viết mã C++</button>}
      {n.data.chuongTrinh?.ma !== undefined && <div className="chay-bang" role="group" aria-label="Bo mạch chạy bằng"><span>Bo mạch chạy bằng</span>{(['khoi', 'ma'] as const).map((d) => <button key={d} aria-pressed={(n.data.chuongTrinh!.dung ?? 'khoi') === d} onClick={() => { dung(); s.suaNut(n.id, { chuongTrinh: { ...n.data.chuongTrinh, dung: d } }); }}>{d === 'khoi' ? 'Khối lệnh' : 'Mã C++'}</button>)}</div>}
      <label className="o"><span>Tên trên bàn</span><input value={ten} maxLength={40} onChange={(e) => datTen(e.target.value)} onBlur={xongTen} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      {l.thongSo.map((t) => <OThongSo key={t.id} t={t} v={n.data.thongSo[t.id]} doi={(v) => s.suaNut(n.id, { thongSo: { [t.id]: v, ...(t.id === 'loaiServo' && { tocDo: layLoaiServo(v).giay }) } })} />)}
      {n.data.loai === 'servo' && (() => { const x = layLoaiServo(n.data.thongSo.loaiServo); return <p className="mo">Nguồn cho {x.ten}: 4,8 đến 6 V. Dòng: {x.dong}. {x.nguon}. Đây là số tham khảo, M-Lab không đo được dòng của servo thật.</p>; })()}
      <h3>Các chân</h3>
      {l.chan.length > 40 && <p className="mo">{ds.length ? 'Chỉ hiện các lỗ đã cắm dây.' : 'Chưa có dây nào cắm vào bảng. Bấm thẳng vào lỗ trên bàn để nối.'}</p>}
      {l.chan.length <= 40 && <p className="mo">Chân quá nhỏ để bấm trên bàn? Bấm “Nối” ở đây, rồi chọn chân thứ hai.</p>}
      <ul className="ds-chan">
        {ds.map((p) => (
          <li key={p.id}><i className={`cham ${p.loai}`} /><span>{p.ten}<small>{kq ? vietDo(kq.ap[`${n.id}/${p.id}`] ?? 0, 'V') : [n.data.cam && `Cắm ở lỗ ${n.data.cam.lo[p.id]}`, daNoi(p.id) && `Đã nối ${daNoi(p.id)} dây`].filter(Boolean).join(', ') || 'Chưa nối'}</small></span>
            <button disabled={s.khoa} aria-label={`Nối ${p.ten}`} onClick={() => bamChan({ lk: n.id, chan: p.id })}>{s.dangNoi?.lk === n.id && s.dangNoi.chan === p.id ? 'Hủy' : 'Nối'}</button></li>
        ))}
      </ul>
    </div>
  );
}

function OThongSo({ t, v, doi }: { t: TS; v: string | number; doi(v: string | number): void }) {
  const [chu, datChu] = useState(String(v).replace('.', ','));
  useEffect(() => datChu(String(v).replace('.', ',')), [v]);
  if (t.kieu === 'chon')
    return <label className="o"><span>{t.ten}</span><select value={v} onChange={(e) => doi(e.target.value)}>{t.luaChon.map(([g, c]) => <option key={g} value={g}>{c}</option>)}</select></label>;
  const so = docSo(chu);
  const loi = so === null ? 'Hãy nhập một con số, ví dụ 4,7.' : so < t.min || so > t.max ? `Nhập từ ${vietSo(t.min)} đến ${vietSo(t.max)} ${t.donVi}.` : '';
  const xong = () => { if (!loi && so !== v) doi(so!); };
  return (
    <label className="o"><span>{t.ten}</span>
      <span className="so"><input inputMode="decimal" value={chu} aria-invalid={!!loi} onChange={(e) => datChu(e.target.value)} onBlur={xong} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /><em>{t.donVi}</em></span>
      {loi ? <small className="loi">{loi} Đang giữ giá trị cũ: {vietSo(v as number)} {t.donVi}.</small> : t.giaiThich && <small>{t.giaiThich}</small>}
    </label>
  );
}
