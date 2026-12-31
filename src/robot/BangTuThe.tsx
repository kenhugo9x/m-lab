import { useMemo, useState } from 'react';
import { canTinhLai, suaDiem } from './diem';
import { vietSo } from '../giao-dien/chu';
import { dsKhop, thieuKhop } from './dieu-khien';
import { boThu, coThu, dangChay, giuGoc, luuTuThe, suaTuThe, toiTuThe, xoaTuThe } from './dieu-hanh';
import { dungRobot } from './kho';
import { dungThu } from './thu';

/** Góc đang thử khác bài đã lưu: ghi vào bài, hoặc trả về. */
export function GiuGoc() {
  const co = dungThu(coThu), chay = dungThu(dangChay);
  if (!co || chay) return null;
  return <div className="giu-goc" role="group" aria-label="Góc đang thử"><span>Đang thử góc mới, bài chưa đổi.</span><button className="chinh" onClick={giuGoc}>Ghi góc vào bài</button><button onClick={boThu}>Trả về góc đã lưu</button></div>;
}
export function DsTuThe() {
  const { mon, dk } = dungRobot(), chay = dungThu(dangChay), ds = dsKhop(mon, dk.tenKhop), [ten, datTen] = useState(''), [sua, datSua] = useState(''), [tenSua, datTenSua] = useState(''), [xoa, datXoa] = useState('');
  const cu = useMemo(() => canTinhLai(mon, dk.tuThe), [mon, dk.tuThe]);
  const doiTen = (id: string, cu: string) => { if (tenSua.trim() && tenSua.trim() !== cu) suaTuThe(id, { ten: tenSua }); };
  return (
    <section className="tu-the" aria-label="Tư thế">
      <h3>Tư thế đã lưu ({dk.tuThe.length})</h3>
      <p className="mo">Tư thế là góc của mọi khớp ở một lúc. Kéo khớp tới góc bạn muốn, đặt tên rồi bấm Lưu.</p>
      <div className="so"><input aria-label="Tên tư thế mới" placeholder="Ví dụ: Giơ tay" value={ten} maxLength={40} onChange={(e) => datTen(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !chay && (luuTuThe(ten), datTen(''))} /><button className="chinh" disabled={chay} onClick={() => { luuTuThe(ten); datTen(''); }}>Lưu tư thế</button></div>
      <ul className="ds-tu-the">{dk.tuThe.map((t) => {
        const l = thieuKhop(ds, t);
        return (
          <li key={t.id}>
            <div className="hang"><b>{t.ten}</b><button className="chinh" aria-label={`Tới tư thế ${t.ten}`} disabled={chay} onClick={() => toiTuThe(t.id)}>Tới</button><button aria-label={`Sửa tư thế ${t.ten}`} aria-expanded={sua === t.id} onClick={() => { datSua(sua === t.id ? '' : t.id); datTenSua(t.ten); datXoa(''); }}>Sửa</button></div>
            {t.diem && (cu.has(t.id) ? <div className="diem-cu"><small className="loi">Điểm này cần tính lại, vì cánh tay hoặc chỗ đặt robot đã đổi.</small><button disabled={chay} onClick={() => suaDiem(t)}>Tính lại</button></div> : <small className="mo">Điểm X {vietSo(t.diem.p[0])}, Y {vietSo(t.diem.p[1])}, cao {vietSo(t.diem.p[2])} mm</small>)}
            {(l.thua > 0 || l.moi > 0) && <small className="mo">{l.thua > 0 && `Có ${l.thua} khớp trong tư thế này không còn trên robot, M-Lab bỏ qua. `}{l.moi > 0 && `Có ${l.moi} khớp mới chưa có góc, sẽ đứng yên.`}</small>}
            {sua === t.id && <div className="sua-tu-the">
              <div className="so"><input aria-label={`Tên của tư thế ${t.ten}`} value={tenSua} maxLength={40} onChange={(e) => datTenSua(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && doiTen(t.id, t.ten)} /><button onClick={() => doiTen(t.id, t.ten)}>Đổi tên</button></div>
              {t.diem && <button disabled={chay} onClick={() => { suaDiem(t); datSua(''); }}>Sửa điểm của tư thế này</button>}
              <button disabled={chay} onClick={() => { suaTuThe(t.id, { ghiGoc: true }); datSua(''); }}>Ghi góc đang thấy vào tư thế này</button>
              {xoa === t.id ? <span className="xac-nhan">Xóa hẳn? <button className="nguy" onClick={() => { xoaTuThe(t.id); datSua(''); }}>Xóa</button><button onClick={() => datXoa('')}>Giữ lại</button></span> : <button onClick={() => datXoa(t.id)}>Xóa tư thế này</button>}
            </div>}
          </li>
        );
      })}</ul>
      {!dk.tuThe.length && <p className="mo">Chưa có tư thế nào.</p>}
    </section>
  );
}
