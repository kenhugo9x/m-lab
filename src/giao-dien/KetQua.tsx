import { dungKho } from '../trang-thai';

export function KetQua() {
  const { nut, day, chonMot } = dungKho();
  const daNoi = new Set(day.flatMap((d) => [d.source, d.target]));
  const chua = nut.filter((n) => !daNoi.has(n.id));
  return (
    <div className="noi-dung ket-qua">
      <div>
        <h3>Thông tin bài</h3>
        <p><b>{nut.length}</b> linh kiện, <b>{day.length}</b> dây nối.</p>
        {chua.length > 0 && <p>Chưa nối dây: {chua.map((n) => <button key={n.id} className="the" onClick={() => chonMot(n.id)}>{n.data.ten}</button>)}</p>}
        {nut.length > 0 && !chua.length && <p>Linh kiện nào cũng đã có ít nhất một dây nối.</p>}
      </div>
      <div>
        <h3>Kết quả mô phỏng</h3>
        <p className="chua-co"><b>Chưa mô phỏng được.</b> Bộ tính điện áp, dòng điện và cảnh báo đấu sai sẽ có ở Giai đoạn 2. Hiện M-Lab chưa biết mạch của bạn đúng hay sai.</p>
      </div>
    </div>
  );
}
