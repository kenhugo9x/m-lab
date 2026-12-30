import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import { memo, useEffect, useMemo } from 'react';
import type { NutLK } from '../kieu';
import { kichThuoc, timLinhKien, viTriChan } from '../linh-kien/danh-muc';
import { HinhLinhKien } from '../linh-kien/hinh';
import { bamChan, dungMay, giuNut, hienThi, type HienThi } from '../mo-phong';
import { dungKho } from '../trang-thai';

const huong = (x: number, y: number, r: number, c: number) => {
  const d: [number, Position][] = [[x, Position.Left], [r - x, Position.Right], [y, Position.Top], [c - y, Position.Bottom]];
  return d.sort((a, b) => a[0] - b[0])[0][1];
};

export const NutLinhKien = memo(({ id, data, selected }: NodeProps<NutLK>) => {
  const l = timLinhKien(data.loai)!;
  const { rong, cao } = kichThuoc(l, data.xoay);
  const capNhat = useUpdateNodeInternals();
  const dangNoi = dungKho((s) => (s.dangNoi?.lk === id ? s.dangNoi.chan : null));
  // Đổi thành chữ để chỉ vẽ lại linh kiện này khi thứ nhìn thấy thật sự đổi
  const chu = dungMay((s) => (s.kq ? JSON.stringify(hienThi(id, data.loai, data.thongSo, s)) : ''));
  const chay = useMemo(() => (chu ? (JSON.parse(chu) as HienThi) : null), [chu]);
  const dieuKhien = !chay ? {} : data.loai === 'cong-tac' ? {
    role: 'switch', 'aria-checked': data.thongSo.trangThai === 'dong', 'aria-label': data.ten,
    onClick: () => dungKho.getState().suaNut(id, { thongSo: { trangThai: data.thongSo.trangThai === 'dong' ? 'mo' : 'dong' } }),
  } : data.loai === 'nut-nhan' ? {
    role: 'button', 'aria-label': `Giữ để nhấn ${data.ten}`,
    onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); giuNut(id, true); },
    onPointerUp: () => giuNut(id, false), onPointerCancel: () => giuNut(id, false), onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  } : data.loai === 'cam-bien-chuyen-dong' ? {
    role: 'switch', 'aria-checked': data.thongSo.chuyenDong === 'co', 'aria-label': `Giả làm người đi qua ${data.ten}`,
    onClick: () => dungKho.getState().chinhNhanh(id, { chuyenDong: data.thongSo.chuyenDong === 'co' ? 'khong' : 'co' }),
  } : data.loai === 'cau-chi' && data.thongSo.trangThai === 'dut' ? {
    role: 'button', 'aria-label': `Thay ${data.ten} mới`, onClick: () => dungKho.getState().suaNut(id, { thongSo: { trangThai: 'tot' } }),
  } : {};
  const batDuoc = 'role' in dieuKhien;
  useEffect(() => capNhat(id), [id, data.xoay, capNhat]);
  return (
    <div className={`nut-lk${selected ? ' chon' : ''}${chay?.muc ? ` co-${chay.muc}` : ''}${batDuoc ? ' bam-duoc nopan nodrag' : ''}`} style={{ width: rong, height: cao }} {...dieuKhien}>
      <div className="hinh" style={{ width: l.rong, height: l.cao, transform: `translate(-50%,-50%) rotate(${data.xoay}deg)` }}>
        <HinhLinhKien loai={data.loai} thongSo={data.thongSo} chay={chay} />
      </div>
      {l.chan.map((p) => {
        const { x, y } = viTriChan(l, p, data.xoay);
        return (
          <Handle
            key={p.id} id={p.id} type="source" position={huong(x, y, rong, cao)}
            className={`chan ${p.loai}${dangNoi === p.id ? ' dang-noi' : ''}`}
            style={{ left: x, top: y }} title={`${data.ten}: ${p.ten}`} aria-label={`${data.ten}, ${p.ten}`}
            onClick={(e) => { e.stopPropagation(); bamChan({ lk: id, chan: p.id }); }}
          />
        );
      })}
      <div className="nhan">{chay?.muc && <i>!</i>}<span>{data.ten}</span>{chay?.chu && <em>{chay.chu}</em>}</div>
    </div>
  );
});
