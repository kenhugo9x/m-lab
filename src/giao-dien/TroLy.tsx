import { useMemo } from 'react';
import { tienDoBai1 } from '../tinh-toan/mang-noi';
import { dungKho, thanhBan } from '../trang-thai';

export function TroLy() {
  const { nut, day } = dungKho();
  const { coDu, noi } = useMemo(() => tienDoBai1(thanhBan(nut, day)), [nut, day]);
  const buoc: [string, boolean][] = [
    ['Đặt một Pin 9 V lên bàn', coDu[0]],
    ['Đặt một Điện trở', coDu[1]],
    ['Đặt một Đèn LED', coDu[2]],
    ['Nối cực dương (+) của pin với một đầu điện trở', noi[0]],
    ['Nối đầu còn lại của điện trở với chân dương (dài) của LED', noi[1]],
    ['Nối chân âm (ngắn) của LED với cực âm (−) của pin', noi[2]],
  ];
  const xong = buoc.every((b) => b[1]);
  return (
    <div className="noi-dung">
      <h2>Bài 1: Lắp mạch đèn LED</h2>
      <p>Dòng điện đi từ cực dương của pin, qua điện trở, qua LED rồi về cực âm. Điện trở cản bớt dòng điện để LED không cháy.</p>
      <p className="mo">Nối dây: bấm vào chân thứ nhất, rồi bấm vào chân thứ hai. Dùng hai ngón tay để phóng to nếu chân quá nhỏ.</p>
      <ol className="buoc">{buoc.map(([t, ok]) => <li key={t} className={ok ? 'xong' : ''}><i aria-hidden="true">{ok ? '✓' : ''}</i><span>{t}<span className="an">{ok ? ' (đã xong)' : ' (chưa xong)'}</span></span></li>)}</ol>
      {xong && <p className="muc dieu-khien" role="status"><b>Đủ dây rồi!</b> Bạn đã nối thành một vòng kín. LED chưa sáng trên màn hình vì bộ tính mạch sẽ có ở Giai đoạn 2.</p>}
      <p className="mo">Trợ lý hiện chỉ hướng dẫn bài này. Phần phân tích lỗi thiết kế sẽ có ở Giai đoạn 6.</p>
    </div>
  );
}
