import { useMemo } from 'react';
import { BaiHocTungBuoc } from '../bai-hoc/BaiHoc';
import { BAI_DIEN_TU } from '../bai-hoc/dien-tu';
import { BAI_MAU } from '../khoi-lenh/bai-mau';
import { tienDoBai1 } from '../tinh-toan/mang-noi';
import { dungKho, thanhBan } from '../trang-thai';

export function TroLy({ dong }: { dong(): void }) {
  const { nut, day, taoBai, bao } = dungKho();
  const { coDu, noi, duTro } = useMemo(() => tienDoBai1(thanhBan(nut, day)), [nut, day]);
  const buoc: [string, boolean][] = [
    ['Đặt một Pin 9 V lên bàn', coDu[0]],
    ['Đặt một Điện trở', coDu[1]],
    ['Đặt một Đèn LED', coDu[2]],
    ['Nối cực dương (+) của pin với một đầu điện trở', noi[0]],
    ['Nối đầu còn lại của điện trở với chân dương (dài) của LED', noi[1]],
    ['Nối chân âm (ngắn) của LED với cực âm (−) của pin', noi[2]],
  ];
  const xong = buoc.every((b) => b[1]);
  buoc.push(['Chọn điện trở, mở Thông số, đổi giá trị thành 470 Ω', duTro]);
  return (
    <div className="noi-dung">
      <BaiHocTungBuoc phong="dien-tu" ds={BAI_DIEN_TU} />
      <h2>Bài 1: Lắp mạch đèn LED</h2>
      <p>Dòng điện đi từ cực dương của pin, qua điện trở, qua LED rồi về cực âm. Điện trở cản bớt dòng điện để LED không cháy.</p>
      <p className="mo">Nối dây: bấm vào chân thứ nhất, rồi bấm vào chân thứ hai. Dùng hai ngón tay để phóng to nếu chân quá nhỏ.</p>
      <ol className="buoc">{buoc.map(([t, ok]) => <li key={t} className={ok ? 'xong' : ''}><i aria-hidden="true">{ok ? '✓' : ''}</i><span>{t}<span className="an">{ok ? ' (đã xong)' : ' (chưa xong)'}</span></span></li>)}</ol>
      {xong && <p className="muc dieu-khien" role="status"><b>Đủ dây rồi!</b> Bấm nút Chạy trên bàn để xem LED sáng. {duTro ? 'Thử đổi điện trở thành 100 Ω để xem cảnh báo.' : 'Điện trở đang hơi nhỏ, M-Lab sẽ cảnh báo LED có nguy cơ cháy.'}</p>}
      <h2>Bài mẫu có sẵn</h2>
      <p className="mo">Mỗi bài mẫu mở thành một bài mới. Bài bạn đang làm vẫn được giữ trong mục Bài làm.</p>
      <ul className="ds-mau">{BAI_MAU.map((b) => <li key={b.ten}><span><b>{b.ten.replace('Mẫu: ', '')}</b><small>{b.moTa}</small></span><button aria-label={`Mở ${b.ten}`} onClick={() => void taoBai(b.ten, b.tao()).then(dong, () => bao('Trình duyệt không cho lưu bài trên máy.'))}>Mở</button></li>)}</ul>
      <p className="mo">Phần góp ý thiết kế và danh sách vật tư sẽ có ở Giai đoạn 6.</p>
    </div>
  );
}
