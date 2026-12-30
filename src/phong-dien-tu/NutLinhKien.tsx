import { Handle, Position, useUpdateNodeInternals, type NodeProps } from '@xyflow/react';
import { memo, useEffect } from 'react';
import type { NutLK } from '../kieu';
import { kichThuoc, timLinhKien, viTriChan } from '../linh-kien/danh-muc';
import { HinhLinhKien } from '../linh-kien/hinh';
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
  useEffect(() => capNhat(id), [id, data.xoay, capNhat]);
  return (
    <div className={`nut-lk${selected ? ' chon' : ''}`} style={{ width: rong, height: cao }}>
      <div className="hinh" style={{ width: l.rong, height: l.cao, transform: `translate(-50%,-50%) rotate(${data.xoay}deg)` }}>
        <HinhLinhKien loai={data.loai} thongSo={data.thongSo} />
      </div>
      {l.chan.map((p) => {
        const { x, y } = viTriChan(l, p, data.xoay);
        return (
          <Handle
            key={p.id} id={p.id} type="source" position={huong(x, y, rong, cao)}
            className={`chan ${p.loai}${dangNoi === p.id ? ' dang-noi' : ''}`}
            style={{ left: x, top: y }} title={`${data.ten}: ${p.ten}`} aria-label={`${data.ten}, ${p.ten}`}
            onClick={(e) => { e.stopPropagation(); dungKho.getState().bamChan({ lk: id, chan: p.id }); }}
          />
        );
      })}
      <div className="nhan">{data.ten}</div>
    </div>
  );
});
