import { useState } from 'react';
import { vietDo } from '../tinh-toan/so-do';

const [R, C, TRAI, DUOI, TREN, PHAI] = [340, 130, 34, 18, 8, 10];
const CUA_SO = 20;
/** Vạch chia đẹp cho trục đứng: khoảng 3 đến 5 vạch. */
function vach(a: number, b: number) {
  const tho = (b - a) / 4, mu = 10 ** Math.floor(Math.log10(tho)), buoc = [1, 2, 5, 10].map((x) => x * mu).find((x) => x >= tho)!;
  const ds: number[] = [];
  for (let v = Math.floor(a / buoc) * buoc; ; v += buoc) { ds.push(Number(v.toPrecision(6))); if (v >= b - 1e-9) return ds; }
}

/** Điện áp trên tụ trong 20 giây gần nhất. Rê hoặc chạm vào để đọc từng thời điểm. */
export function BieuDoTu({ ten, diem }: { ten: string; diem: [number, number][] }) {
  const [tro, datTro] = useState<number | null>(null);
  const cuoi = diem[diem.length - 1], t1 = Math.max(cuoi[0], 1), t0 = Math.max(0, t1 - CUA_SO), ds = diem.filter(([t]) => t >= t0);
  const vs = ds.map(([, v]) => v), nac = vach(Math.min(0, ...vs), Math.max(1, ...vs)), [d0, d1] = [nac[0], nac[nac.length - 1]];
  const x = (t: number) => TRAI + ((t - t0) / (t1 - t0)) * (R - TRAI - PHAI), y = (v: number) => TREN + ((d1 - v) / (d1 - d0)) * (C - TREN - DUOI);
  const doc = tro === null ? cuoi : ds.reduce((a, b) => (Math.abs(b[0] - tro) < Math.abs(a[0] - tro) ? b : a), cuoi);
  const giay = (t: number) => `${t.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giây`;
  const re = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); datTro(t0 + (((e.clientX - r.x) / r.width) * R - TRAI) / (R - TRAI - PHAI) * (t1 - t0)); };
  return (
    <figure className="bieu-do">
      <figcaption>Điện áp trên {ten}<span>{vietDo(doc[1], 'V')} lúc {giay(doc[0])}</span></figcaption>
      <svg viewBox={`0 0 ${R} ${C}`} role="img" aria-label={`Biểu đồ điện áp trên ${ten}, hiện là ${vietDo(cuoi[1], 'V')}`} onPointerDown={re} onPointerMove={re} onPointerLeave={() => datTro(null)}>
        {nac.map((v) => <g key={v}><path d={`M${TRAI} ${y(v)}H${R - PHAI}`} stroke="var(--vien)" /><text x={TRAI - 5} y={y(v) + 3.5} textAnchor="end">{v.toLocaleString('vi-VN')}{v === d1 ? ' V' : ''}</text></g>)}
        <text x={TRAI} y={C - 4}>{giay(t0)}</text><text x={R - PHAI} y={C - 4} textAnchor="end">{giay(t1)}</text>
        {tro !== null && <path d={`M${x(doc[0])} ${TREN}V${C - DUOI}`} stroke="var(--mo)" />}
        <path d={ds.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('')} fill="none" stroke="var(--xanh)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={x(doc[0])} cy={y(doc[1])} r={4} fill="var(--xanh)" stroke="var(--giay)" strokeWidth={2} />
      </svg>
    </figure>
  );
}
