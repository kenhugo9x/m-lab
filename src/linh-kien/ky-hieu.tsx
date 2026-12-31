import type { ReactNode } from 'react';
import { DANH_MUC } from './danh-muc';

/* Ký hiệu vẽ trong sơ đồ mạch, khung 96 × 56 */
const Chu = ({ x, y, co = 10, children }: { x: number; y: number; co?: number; children: ReactNode }) => <text x={x} y={y} fontSize={co} textAnchor="middle" fill="currentColor" stroke="none" fontWeight="600">{children}</text>;
const pin = (n: number) => { const dau = 48 - (n * 12 - 6) / 2; return (<>
  <path d={`M4 30H${dau}M${dau + n * 12 - 6} 30H92`} />
  {Array.from({ length: n }, (_, i) => <g key={i}><path d={`M${dau + i * 12} 16v28`} /><path d={`M${dau + i * 12 + 6} 23v14`} strokeWidth="4" /></g>)}
  <Chu x={dau - 9} y={20} co={13}>+</Chu><Chu x={dau + n * 12 + 4} y={20} co={13}>−</Chu>
</>); };
const nguon = <><path d="M4 28h26M66 28h26" /><circle cx="48" cy="28" r="18" /><Chu x={39} y={33} co={15}>+</Chu><Chu x={57} y={33} co={15}>−</Chu></>;
const diode = <><path d="M4 30h32M60 30h32M36 16v28l24-14zM60 16v28" /></>;
const khoi = (chu: string) => <><path d="M4 20h14M4 36h14M78 20h14M78 36h14" /><rect x="18" y="8" width="60" height="40" /><Chu x={48} y={32} co={chu.length > 6 ? 10 : 12}>{chu}</Chu></>;

const HINH: Record<string, ReactNode> = {
  'pin-1v5': pin(1), 'pin-3v7': pin(1), 'pin-9v': pin(3), 'nguon-12v': pin(3),
  'nguon-5v': nguon, 'bo-doi-nguon': nguon,
  'nguon-dc': <>{nguon}<path d="M28 50L68 8M68 8l-9 3M68 8l-3 9" /></>,
  'on-ap': <><path d="M4 22h18M74 22h18M48 40v12" /><rect x="22" y="8" width="52" height="32" /><Chu x={33} y={26} co={9}>IN</Chu><Chu x={61} y={26} co={9}>OUT</Chu><Chu x={48} y={37} co={9}>GND</Chu></>,
  'dien-tro': <><path d="M4 28h20M72 28h20" /><rect x="24" y="19" width="48" height="18" /></>,
  'tu-dien': <><path d="M4 28h38M54 28h38M42 12v32" /><path d="M58 12q-8 16 0 32" /><Chu x={33} y={20} co={13}>+</Chu></>,
  diode, led: <>{diode}<path d="M52 12l9-9M61 3l-6 1M61 3l-1 6M64 16l9-9M73 7l-6 1M73 7l-1 6" /></>,
  'cong-tac': <><path d="M4 34h26M66 34h26M32 33L62 14" /><circle cx="31" cy="34" r="2.5" /><circle cx="65" cy="34" r="2.5" /></>,
  'nut-nhan': <><path d="M4 36h26M66 36h26M28 24h40M48 24V8M40 8h16" /><circle cx="31" cy="36" r="2.5" /><circle cx="65" cy="36" r="2.5" /></>,
  relay: <><rect x="8" y="16" width="24" height="24" /><path d="M8 40L32 16M20 4v12M20 40v12" /><path d="M32 28h20" strokeDasharray="3 3" /><path d="M92 28H60M60 28L78 14M78 10h14M78 46h14" /></>,
  'cau-chi': <><rect x="24" y="19" width="48" height="18" /><path d="M4 28h88" /></>,
  breadboard: <>{[12, 22, 34, 44].map((y) => [16, 32, 48, 64, 80].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="2" />))}<path d="M16 12v10M32 12v10M48 12v10M64 12v10M80 12v10M16 34v10M32 34v10M48 34v10M64 34v10M80 34v10" /></>,
  'dau-noi': <><path d="M4 18h28M40 18h52M4 40h28M40 40h52" /><circle cx="36" cy="18" r="4" /><circle cx="36" cy="40" r="4" /></>,
  'arduino-uno': khoi('Uno'), esp32: khoi('ESP32'), l298n: khoi('L298N'), servo: khoi('SERVO'), coi: <><path d="M4 20h30M4 40h30" /><path d="M34 10v40M34 10a20 20 0 0 1 0 40" /></>, 'man-hinh-lcd': khoi('LCD'),
  'cam-bien-nhiet': khoi('DHT22'), 'cam-bien-khoang-cach': khoi('HC-SR04'), 'cam-bien-chuyen-dong': khoi('PIR'),
  'cam-bien-sang': <><path d="M4 32h20M72 32h20" /><rect x="24" y="23" width="48" height="18" /><path d="M28 4l9 12M37 16l-6-2M37 16l0-6M42 4l9 12M51 16l-6-2M51 16l0-6" /></>,
  'von-ke': <><path d="M4 28h26M66 28h26" /><circle cx="48" cy="28" r="18" /><Chu x={48} y={34} co={17}>V</Chu></>,
  'ampe-ke': <><path d="M4 28h26M66 28h26" /><circle cx="48" cy="28" r="18" /><Chu x={48} y={34} co={17}>A</Chu></>,
  'dong-co-dc': <><path d="M4 28h26M66 28h26" /><circle cx="48" cy="28" r="18" /><Chu x={48} y={34} co={17}>M</Chu></>,
};

export const KyHieu = ({ loai }: { loai: string }) => <svg width="96" height="56" viewBox="0 0 96 56" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Ký hiệu trong sơ đồ mạch">{HINH[loai]}</svg>;

const THIEU = DANH_MUC.filter((l) => !HINH[l.loai]).map((l) => l.loai);
if (THIEU.length) throw new Error(`Thiếu ký hiệu: ${THIEU}`);
