import { useEffect, useRef, useState } from 'react';
import { dsBai, type BaiLam } from '../luu-tru/csdl';
import { docTep, xuatTep } from '../luu-tru/tep';
import { dungKho, thanhBan } from '../trang-thai';
import { khongDau } from './chu';

export function QuanLyBai({ dong }: { dong(): void }) {
  const s = dungKho();
  const [ds, datDs] = useState<BaiLam[]>([]);
  const [hoiXoa, datHoiXoa] = useState('');
  const chonTep = useRef<HTMLInputElement>(null);
  const tai = () => void dsBai().then(datDs, () => {});
  useEffect(tai, [s.id, s.luu]);

  const thu = (f: () => Promise<void>, dongLai = true) => void f().then(() => { tai(); if (dongLai) dong(); }, () => s.bao('Trình duyệt không cho lưu trên máy. Hãy kiểm tra bộ nhớ còn trống, và không dùng tab ẩn danh.'));
  const saoLuu = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([xuatTep(s.ten, thanhBan(s.nut, s.day))], { type: 'application/json' }));
    a.download = `${khongDau(s.ten).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'bai'}.mlab.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    s.bao('Đã tạo tệp sao lưu. Tìm trong mục Tải xuống của máy.');
  };
  const moTep = async (f?: File) => {
    if (!f) return;
    let kq;
    try { kq = docTep(await f.text()); } catch (e) { return s.bao((e as Error).message); }
    thu(() => s.taoBai(kq.ten, kq.ban));
  };

  return (
    <div className="noi-dung">
      <label className="o"><span>Tên bài đang mở</span><input value={s.ten} maxLength={60} onChange={(e) => s.doiTen(e.target.value)} /></label>
      <div className="hang-nut">
        <button className="chinh" onClick={() => thu(() => s.taoBai('Bài mới'))}>Tạo bài mới</button>
        <button onClick={saoLuu}>Sao lưu thành tệp</button>
        <button onClick={() => chonTep.current!.click()}>Mở tệp sao lưu</button>
        <input ref={chonTep} type="file" accept=".json,application/json" hidden onChange={(e) => { void moTep(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      <p className="mo">Bài được tự lưu trên máy này. Xóa dữ liệu trình duyệt sẽ mất bài, nên hãy sao lưu bài quan trọng.</p>
      <h3>Các bài trên máy</h3>
      <ul className="ds-bai">
        {ds.map((b) => (
          <li key={b.id} className={b.id === s.id ? 'dang-mo' : ''}>
            <button className="mo-bai" onClick={() => (b.id === s.id ? dong() : thu(() => s.moBai(b.id)))}><b>{b.ten}</b><small>{b.id === s.id ? 'Đang mở, ' : ''}{b.ban.linhKien.length} linh kiện, sửa lúc {new Date(b.suaLuc).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</small></button>
            {hoiXoa === b.id
              ? <span className="xac-nhan">Xóa hẳn? <button className="nguy" onClick={() => { datHoiXoa(''); thu(() => s.boBai(b.id), false); }}>Xóa</button><button onClick={() => datHoiXoa('')}>Giữ lại</button></span>
              : <button onClick={() => datHoiXoa(b.id)} aria-label={`Xóa bài ${b.ten}`}>Xóa</button>}
          </li>
        ))}
      </ul>
      <p className="mo phien-ban">M-Lab 0.7.3, Giai đoạn 4A. Tính mạch: ngspice. Hình linh kiện: wokwi-elements. Hình 3D: three.js. <a href={`${import.meta.env.BASE_URL}giay-phep.txt`} target="_blank" rel="noreferrer">Phần mềm mã nguồn mở đã dùng</a>.</p>
    </div>
  );
}
