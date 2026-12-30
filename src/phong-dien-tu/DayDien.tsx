import { BaseEdge, getBezierPath, type EdgeProps } from '@xyflow/react';
import type { DayLK } from '../kieu';

export function DayDien(p: EdgeProps<DayLK>) {
  const [duong] = getBezierPath(p);
  return (<>
    {p.selected && <path d={duong} fill="none" stroke="#f6b73c" strokeWidth={9} strokeOpacity={0.6} />}
    <BaseEdge id={p.id} path={duong} interactionWidth={22} style={{ stroke: p.data?.mau, strokeWidth: 3.5, strokeLinecap: 'round' }} />
  </>);
}
