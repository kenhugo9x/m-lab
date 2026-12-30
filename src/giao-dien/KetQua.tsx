import { useEffect, useRef } from 'react';
import { chay, dungMay, guiChu } from '../mo-phong';
import { VI_DIEU_KHIEN } from '../tinh-toan/mach';
import { dienTro, vietDo } from '../tinh-toan/so-do';
import { BieuDoTu } from './BieuDoTu';
import { DienThoai } from './DienThoai';
import { dungKho } from '../trang-thai';

const TEN_MUC = { loi: 'Lỗi', 'canh-bao': 'Cảnh báo', 'goi-y': 'Gợi ý' };

export function KetQua() {
  const { nut, day, chonMot } = dungKho();
  const { trangThai, kq, bao, manHinh, loi, doThi, song } = dungMay();
  const cuoi = useRef<HTMLOListElement>(null);
  useEffect(() => { const o = cuoi.current; if (o) o.scrollTop = o.scrollHeight; }, [manHinh]);

  if (!kq) {
    const daNoi = new Set(day.flatMap((d) => [d.source, d.target]).concat(nut.flatMap((n) => (n.data.cam ? [n.id, n.data.cam.bang] : []))));
    const chua = nut.filter((n) => !daNoi.has(n.id));
    return (
      <div className="noi-dung ket-qua">
        <div>
          <h3>Thông tin bài</h3>
          <p><b>{nut.length}</b> linh kiện, <b>{day.length}</b> dây nối.</p>
          {chua.length > 0 && <p>Chưa nối dây: {chua.map((n) => <button key={n.id} className="the" onClick={() => chonMot(n.id)}>{n.data.ten}</button>)}</p>}
          {nut.length > 0 && !chua.length && <p>Linh kiện nào cũng đã được nối hoặc cắm vào bảng.</p>}
        </div>
        <div>
          <h3>Kết quả mô phỏng</h3>
          {loi ? <p className="tin loi">{loi}</p> : <p>{trangThai === 'nap' ? 'Đang mở bộ tính mạch…' : 'Bấm Chạy để tính điện áp, dòng điện và kiểm tra lỗi đấu nối.'}</p>}
          {trangThai === 'dung' && nut.length > 0 && <button className="chinh" onClick={() => void chay()}>Chạy mô phỏng</button>}
        </div>
      </div>
    );
  }
  const bang = nut.filter((n) => kq.lk[n.id]);
  const boMa = nut.filter((n) => n.data.chuongTrinh?.dung === 'ma');
  const coBo = nut.some((n) => VI_DIEU_KHIEN[n.data.loai]);
  return (
    <div className="noi-dung ket-qua">
      <div>
        <h3>Kiểm tra đấu nối</h3>
        {!bao.length && <p className="tin tot">Không thấy lỗi đấu nối.</p>}
        {bao.map((b) => (
          <button key={`${b.lk}${b.tieuDe}`} className={`tin ${b.muc}`} disabled={!b.lk} onClick={() => b.lk && chonMot(b.lk)}><b>{TEN_MUC[b.muc]}: {b.tieuDe}</b><span>{b.chiTiet}</span></button>
        ))}
        <p className="mo">M-Lab kiểm tra theo giới hạn thường gặp của linh kiện. Mạch thật còn phụ thuộc chất lượng linh kiện và mối nối.</p>
      </div>
      <div>
        {song.length > 0 && <DienThoai />}
        {coBo && (<>
          <h3>Màn hình chương trình</h3>
          {manHinh.length ? <ol className="man-hinh" ref={cuoi}>{manHinh.map((d, i) => <li key={i}>{d.chu}</li>)}</ol> : <p className="mo">Dùng khối “ghi ra màn hình”, hoặc Serial.println trong mã C++, để xem số đo ở đây.</p>}
          {boMa.length > 0 && <form className="gui-chu" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); guiChu(String(f.get('bo') ?? boMa[0].id), 'serial', `${f.get('chu')}\n`); e.currentTarget.reset(); }}>
            {boMa.length > 1 && <select name="bo" aria-label="Gửi tới bo">{boMa.map((n) => <option key={n.id} value={n.id}>{n.data.ten}</option>)}</select>}
            <input name="chu" aria-label="Chữ gửi tới bo mạch" placeholder="Gõ chữ gửi tới bo (Serial.read)" autoComplete="off" autoCapitalize="off" /><button>Gửi</button>
          </form>}
        </>)}
        {nut.filter((n) => (doThi[n.id]?.length ?? 0) > 1).map((n) => <BieuDoTu key={n.id} ten={n.data.ten} diem={doThi[n.id]} />)}
        <h3>Số đo</h3>
        {bang.length ? (
          <table><thead><tr><th>Linh kiện</th><th>Điện áp</th><th>Dòng điện</th><th>Điện trở</th><th>Công suất</th></tr></thead>
            <tbody>{bang.map((n) => { const s = kq.lk[n.id]; return <tr key={n.id}><th scope="row"><button onClick={() => chonMot(n.id)}>{n.data.ten}</button></th><td>{vietDo(s.u, 'V')}</td><td>{vietDo(Math.abs(s.i) < 1e-6 ? 0 : s.i, 'A')}</td><td>{dienTro(n.data.loai, n.data.thongSo, s)}</td><td>{vietDo(Math.abs(s.p) < 1e-5 ? 0 : s.p, 'W')}</td></tr>; })}</tbody></table>
        ) : <p className="mo">Bài này chưa có linh kiện nào đo được.</p>}
        <p className="mo">Bấm vào một chân trên bàn để xem điện áp tại đó. Với đèn, động cơ và các món khác điện trở, cột Điện trở là điện áp chia cho dòng điện lúc này. Dấu – là không tính được, như nguồn điện hoặc món không có dòng.</p>
      </div>
    </div>
  );
}
