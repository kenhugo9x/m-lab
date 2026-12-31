import '@wokwi/elements/dist/esm/arduino-uno-element.js';
import '@wokwi/elements/dist/esm/buzzer-element.js';
import '@wokwi/elements/dist/esm/dht22-element.js';
import '@wokwi/elements/dist/esm/esp32-devkit-v1-element.js';
import '@wokwi/elements/dist/esm/hc-sr04-element.js';
import '@wokwi/elements/dist/esm/lcd1602-element.js';
import { fontA00 } from '@wokwi/elements/dist/esm/lcd1602-font-a00.js';
import '@wokwi/elements/dist/esm/led-element.js';
import '@wokwi/elements/dist/esm/photoresistor-sensor-element.js';
import '@wokwi/elements/dist/esm/pir-motion-sensor-element.js';
import '@wokwi/elements/dist/esm/pushbutton-element.js';
import '@wokwi/elements/dist/esm/resistor-element.js';
import '@wokwi/elements/dist/esm/servo-element.js';
import { createElement, memo, type ReactNode } from 'react';
import type { GiaTri } from '../kieu';
import type { HienThi } from '../mo-phong';
import { DANH_MUC, SO_COT, timLinhKien, toaDoLo } from './danh-muc';

/** Linh kiện vẽ bằng thư viện wokwi-elements: [thẻ, tỉ lệ, thông số → thuộc tính] */
const WOKWI: Record<string, [string, number, ((t: Record<string, GiaTri>) => object)?]> = {
  'dien-tro': ['wokwi-resistor', 1.5, (t) => ({ value: String(t.giaTri) })],
  led: ['wokwi-led', 1.5, (t) => ({ color: t.mau })],
  'nut-nhan': ['wokwi-pushbutton', 1.5, (t) => ({ color: t.mau })],
  'arduino-uno': ['wokwi-arduino-uno', 1],
  esp32: ['wokwi-esp32-devkit-v1', 1],
  'cam-bien-nhiet': ['wokwi-dht22', 1.3],
  'cam-bien-sang': ['wokwi-photoresistor-sensor', 1],
  'cam-bien-khoang-cach': ['wokwi-hc-sr04', 1],
  'cam-bien-chuyen-dong': ['wokwi-pir-motion-sensor', 1.4],
  servo: ['wokwi-servo', 1.2],
  coi: ['wokwi-buzzer', 1.4],
  'man-hinh-lcd': ['wokwi-lcd1602', 1, (t) => ({ pins: 'i2c', background: t.nen, color: t.nen === 'blue' ? '#fff' : 'black' })],
};

const Chu = (p: { x: number; y: number; children: ReactNode; co?: number; mau?: string; giua?: boolean }) => (
  <text x={p.x} y={p.y} fontSize={p.co ?? 9} fill={p.mau ?? '#fff'} textAnchor={p.giua === false ? 'start' : 'middle'} fontWeight="600">{p.children}</text>
);
const kim = { stroke: '#9aa3a0', strokeWidth: 3, fill: 'none', strokeLinecap: 'round' as const };

const soVN = (v: GiaTri) => String(v).replace('.', ',');

/** Đồng hồ đo: mặt số chỉ có số khi đang chạy. */
const dongHo = (chu: string, mau: string) => (_: unknown, h?: HienThi | null) => (<>
  <path d="M30 72v20" {...kim} stroke="#c8372d" /><path d="M80 72v20" {...kim} stroke="#1f2a28" />
  <rect x="3" y="3" width="104" height="74" rx="9" fill={mau} /><rect x="11" y="11" width="88" height="34" rx="4" fill="#dfe8d8" />
  <Chu x={55} y={34} co={h?.so ? (h.so.length > 7 ? 14 : 17) : 17} mau="#1b2624">{h?.so ?? '– – –'}</Chu>
  <Chu x={55} y={67} co={17}>{chu}</Chu><Chu x={30} y={67} co={17}>+</Chu><Chu x={80} y={67} co={17}>−</Chu>
</>);

const VE: Record<string, (t: Record<string, GiaTri>, h?: HienThi | null) => ReactNode> = {
  'pin-9v': (t) => (<>
    <path d="M28 4v12M62 4v12" {...kim} strokeWidth={8} />
    <rect x="8" y="14" width="74" height="92" rx="6" fill="#23302d" />
    <path d="M8 44h74v56a6 6 0 0 1-6 6H14a6 6 0 0 1-6-6z" fill="#e0a02f" />
    <Chu x={28} y={34} co={18}>+</Chu><Chu x={62} y={34} co={18}>−</Chu>
    <Chu x={45} y={82} co={18} mau="#23302d">{soVN(t.dienAp)} V</Chu>
  </>),
  'von-ke': dongHo('V', '#7a4a1e'), 'ampe-ke': dongHo('A', '#1e4f7a'),
  'pin-1v5': (t) => (<>
    <path d="M22 3v10M22 108v10" {...kim} />
    <rect x="15" y="10" width="14" height="8" rx="2" fill="#aeb8b4" /><rect x="5" y="16" width="34" height="93" rx="5" fill="#2c3a37" /><path d="M5 16h34v26H5z" fill="#c98a3a" />
    <Chu x={22} y={35} co={18}>+</Chu><Chu x={22} y={74} co={13}>{soVN(t.dienAp)} V</Chu><Chu x={22} y={102} co={18}>−</Chu>
  </>),
  'pin-3v7': (t) => (<>
    <path d="M25 3v10M25 114v10" {...kim} />
    <rect x="16" y="10" width="18" height="7" rx="2" fill="#aeb8b4" /><rect x="4" y="15" width="42" height="100" rx="5" fill="#1f7a8c" /><rect x="4" y="106" width="42" height="9" rx="4" fill="#aeb8b4" />
    <Chu x={25} y={35} co={18}>+</Chu><Chu x={25} y={66} co={13}>{soVN(t.dienAp)} V</Chu><Chu x={25} y={80} co={9}>Li-ion</Chu><Chu x={25} y={101} co={18}>−</Chu>
  </>),
  'nguon-5v': (t) => (<>
    <path d="M45 66v14" {...kim} stroke="#c8372d" /><path d="M85 66v14" {...kim} stroke="#1f2a28" />
    <rect x="3" y="4" width="124" height="66" rx="12" fill="#f4f6f5" stroke="#8d9a95" /><rect x="50" y="12" width="30" height="13" rx="2" fill="#59645f" /><rect x="54" y="18" width="22" height="4" fill="#2563b8" />
    {[14, 21, 28].map((x) => <circle key={x} cx={x} cy="18" r="2.2" fill="#2f7d4f" />)}
    <Chu x={65} y={44} co={16} mau="#1b2624">{soVN(t.dienAp)} V</Chu><Chu x={45} y={63} co={14} mau="#c8372d">+</Chu><Chu x={85} y={63} co={14} mau="#1b2624">−</Chu>
  </>),
  'nguon-12v': (t) => (<>
    <rect x="20" y="3" width="16" height="16" rx="2" fill="#c8372d" /><rect x="94" y="3" width="16" height="16" rx="2" fill="#59645f" />
    <rect x="3" y="15" width="124" height="86" rx="6" fill="#2b3f66" /><rect x="3" y="15" width="124" height="14" rx="5" fill="#1d2c4a" />
    <Chu x={28} y={46} co={18}>+</Chu><Chu x={102} y={46} co={18}>−</Chu><Chu x={65} y={70} co={20}>{soVN(t.dienAp)} V</Chu><Chu x={65} y={88} co={10}>Ắc quy</Chu>
  </>),
  'bo-doi-nguon': (t) => (<>
    <path d="M40 78v14" {...kim} stroke="#c8372d" /><path d="M80 78v14" {...kim} stroke="#1f2a28" />
    <path d="M46 2v14M74 2v14" {...kim} strokeWidth={6} /><rect x="6" y="13" width="108" height="68" rx="9" fill="#262b2a" /><rect x="16" y="26" width="88" height="32" rx="3" fill="#dfe5e2" />
    <Chu x={60} y={48} co={17} mau="#1b2624">{soVN(t.dienAp)} V</Chu><Chu x={40} y={75} co={14}>+</Chu><Chu x={80} y={75} co={14}>−</Chu>
  </>),
  'on-ap': (t) => (<>
    <path d="M18 74v34M42 74v34M66 74v34" {...kim} strokeWidth={5} />
    <path d="M8 4h68v30H8z" fill="#aeb8b4" /><circle cx="42" cy="17" r="7" fill="#eef2ee" stroke="#7f8a86" /><rect x="4" y="28" width="76" height="50" rx="3" fill="#262b2a" />
    <Chu x={42} y={50} co={14}>{soVN(t.dienAp)} V</Chu><Chu x={18} y={71} co={9}>IN</Chu><Chu x={42} y={71} co={9}>GND</Chu><Chu x={67} y={71} co={9}>OUT</Chu>
  </>),
  'cau-chi': (t) => (<>
    <path d="M3 13h94" {...kim} />
    <rect x="16" y="3" width="68" height="20" rx="4" fill="#e6f0f2" stroke="#8d9a95" /><rect x="14" y="2" width="14" height="22" rx="3" fill="#aeb8b4" /><rect x="72" y="2" width="14" height="22" rx="3" fill="#aeb8b4" />
    {t.trangThai === 'dut' ? <><path d="M28 13l10 1M72 13l-10-2" stroke="#59645f" strokeWidth="2" /><ellipse cx="50" cy="13" rx="13" ry="6" fill="#262b2a" opacity="0.55" /></> : <path d="M28 13q6-5 11 0t11 0t11 0t11 0" fill="none" stroke="#59645f" strokeWidth="2" />}
  </>),
  'nguon-dc': (t) => (<>
    <path d="M40 76v10" {...kim} stroke="#c8372d" /><path d="M90 76v10" {...kim} stroke="#1f2a28" />
    <rect x="2" y="2" width="126" height="76" rx="7" fill="#dfe5e2" stroke="#8d9a95" />
    <rect x="14" y="12" width="102" height="32" rx="3" fill="#152320" />
    <Chu x={65} y={35} co={19} mau="#7ee0a8">{soVN(t.dienAp)} V</Chu>
    <circle cx="40" cy="62" r="8" fill="#c8372d" /><circle cx="90" cy="62" r="8" fill="#1f2a28" />
    <Chu x={40} y={66} co={12}>+</Chu><Chu x={90} y={66} co={12}>−</Chu>
  </>),
  'tu-dien': (t) => (<>
    <path d="M16 52v28M34 52v28" {...kim} />
    <rect x="5" y="3" width="40" height="52" rx="5" fill="#27457a" /><rect x="33" y="3" width="9" height="52" fill="#cdd8ea" />
    <Chu x={37.5} y={32} co={13} mau="#27457a">−</Chu>
    <Chu x={19} y={28} co={9}>{t.giaTri}</Chu><Chu x={19} y={39} co={8}>µF</Chu>
  </>),
  diode: () => (<>
    <path d="M2 12h86" {...kim} /><rect x="24" y="3" width="42" height="18" rx="2" fill="#262b2a" /><rect x="56" y="3" width="5" height="18" fill="#e8ecea" />
  </>),
  'cong-tac': (t) => {
    const dong = t.trangThai === 'dong';
    return (<>
      <path d="M3 30h20M67 30h20" {...kim} />
      <rect x="16" y="14" width="58" height="30" rx="5" fill="#2c3a37" />
      <path d={dong ? 'M26 30h38' : 'M26 30L58 6'} stroke={dong ? '#f6b73c' : '#dfe5e2'} strokeWidth="6" strokeLinecap="round" />
      <circle cx="26" cy="30" r="4" fill="#9aa3a0" /><circle cx="64" cy="30" r="4" fill="#9aa3a0" />
    </>);
  },
  relay: (_, h) => (<>
    <path d="M3 28h12M3 62h12M95 20h12M95 45h12M95 70h12" {...kim} />
    <rect x="12" y="4" width="86" height="82" rx="5" fill="#2464a8" />
    <path d="M24 28h10v34H24M30 34h8M30 42h8M30 50h8" stroke="#cfe0f3" strokeWidth="2" fill="none" />
    <path d={`M68 45L92 ${h?.hut ? 24 : 66}`} stroke={h?.hut ? '#f6b73c' : '#cfe0f3'} strokeWidth="3" strokeLinecap="round" />
    <Chu x={56} y={42} co={9}>Rơ-le</Chu><Chu x={56} y={54} co={9}>5 V</Chu>
    <Chu x={85} y={24}>NO</Chu><Chu x={83} y={49}>COM</Chu><Chu x={85} y={74}>NC</Chu>
  </>),
  breadboard: () => (<>
    <rect width="276" height="188" rx="6" fill="#f4f2ea" stroke="#c9c5b5" /><rect y="89" width="276" height="10" fill="#dedaca" />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((h) => <Chu key={h} x={11} y={toaDoLo(h, 1).y + 3} mau="#77725f">{'abcdefghij'[h]}</Chu>)}
    {Array.from({ length: SO_COT }, (_, k) => k + 1).filter((k) => k === 1 || k % 5 === 0).map((k) => <Chu key={k} x={toaDoLo(0, k).x} y={12} mau="#77725f">{k}</Chu>)}
    {Array.from({ length: 10 * SO_COT }, (_, i) => { const { x, y } = toaDoLo(Math.floor(i / SO_COT), (i % SO_COT) + 1); return <rect key={i} x={x - 3} y={y - 3} width="6" height="6" rx="1" fill="#4d4a40" />; })}
  </>),
  'dau-noi': () => (<>
    <path d="M22 3v12M52 3v12M22 49v12M52 49v12" {...kim} />
    <rect x="4" y="12" width="66" height="40" rx="4" fill="#2f7d4f" />
    {[22, 52].map((x) => <g key={x}><circle cx={x} cy="32" r="10" fill="#cfd6d3" /><path d={`M${x - 6} 26l12 12`} stroke="#59645f" strokeWidth="3" /></g>)}
    <Chu x={37} y={24} co={8}>1 | 2</Chu>
  </>),
  l298n: () => (<>
    <rect x="4" y="4" width="182" height="160" rx="6" fill="#b3352d" />
    <rect x="58" y="10" width="74" height="62" rx="3" fill="#222928" />{[66, 78, 90, 102, 114].map((x) => <rect key={x} x={x} y="10" width="5" height="62" fill="#47514e" />)}
    <Chu x={95} y={96} co={13}>L298N</Chu>
    {[[4, 42], [160, 42]].map(([x, y]) => <rect key={x} x={x} y={y} width="26" height="42" rx="2" fill="#2464a8" />)}
    <Chu x={17} y={54} co={8}>OUT1</Chu><Chu x={17} y={78} co={8}>OUT2</Chu><Chu x={173} y={54} co={8}>OUT3</Chu><Chu x={173} y={78} co={8}>OUT4</Chu>
    <rect x="16" y="130" width="56" height="32" rx="2" fill="#2464a8" /><rect x="80" y="146" width="92" height="16" fill="#1f2a28" />
    <Chu x={26} y={125} co={8}>12V</Chu><Chu x={45} y={125} co={8}>GND</Chu><Chu x={63} y={125} co={8}>5V</Chu>
    {['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].map((n, i) => <Chu key={n} x={88 + i * 15} y={141} co={7}>{n}</Chu>)}
  </>),
  'dong-co-dc': (_, h) => (<>
    <path d="M3 22h16M3 48h16" {...kim} />
    <rect x="16" y="6" width="82" height="58" rx="8" fill="#aeb8b4" /><rect x="16" y="6" width="14" height="58" rx="5" fill="#2c3a37" /><rect x="98" y="24" width="8" height="22" fill="#7f8a86" /><rect x="106" y="31" width="22" height="8" fill="#59645f" />
    {h?.quay ? <g className="canh-quat" style={{ animationDuration: `${Math.min(4, 40 / Math.abs(h.quay))}s`, animationDirection: h.quay < 0 ? 'reverse' : 'normal' }}><circle cx="64" cy="35" r="21" fill="#dfe5e2" /><path d="M64 35C54 28 56 16 64 16S70 28 64 35C72 27 83 34 82 41S71 43 64 35C67 46 56 53 50 49S53 36 64 35Z" fill="#1f6f5c" /></g> : <Chu x={64} y={43} co={20} mau="#2c3a37">M</Chu>}
  </>),
};

/** Trạng thái đèn khi không chạy. Phải đặt rõ để đèn tắt lại sau khi bấm Dừng. */
const TAT: Record<string, object> = { led: { value: false, brightness: 1 }, 'arduino-uno': { ledPower: false, led13: false }, esp32: { ledPower: false, led1: false }, 'cam-bien-sang': { ledPower: false, ledDO: false }, servo: { angle: 0 }, coi: { hasSignal: false }, 'man-hinh-lcd': { characters: [], backlight: false, font: fontA00, cursor: false, blink: false } };

/** Chữ tự vẽ của LCD nằm ở 8 ô đầu bảng chữ (lặp lại ở 8 ô kế). Dữ liệu của chip viết bit trái trước, hình vẽ cần bit phải trước. */
function choLcd({ cg, ...t }: Record<string, unknown>) {
  if (!Array.isArray(cg)) return t;
  const font = fontA00.slice();
  (cg as number[]).forEach((v, i) => { let r = 0; for (let k = 0; k < 5; k++) if (v & (1 << k)) r |= 16 >> k; font[i] = font[i + 64] = r; });
  return { ...t, font };
}

export const HinhLinhKien = memo(({ loai, thongSo, chay }: { loai: string; thongSo: Record<string, GiaTri>; chay?: HienThi | null }) => {
  const l = timLinhKien(loai)!;
  const w = WOKWI[loai];
  if (w) return <div style={{ width: l.rong / w[1], height: l.cao / w[1], transform: `scale(${w[1]})`, transformOrigin: '0 0', lineHeight: 0 }}>{createElement(w[0], { ...w[2]?.(thongSo), ...(TAT[loai] && { ...TAT[loai], ...(chay?.thuocTinh && choLcd(chay.thuocTinh)) }) })}</div>;
  return <svg width={l.rong} height={l.cao} viewBox={`0 0 ${l.rong} ${l.cao}`} aria-hidden="true">{VE[loai](thongSo, chay)}</svg>;
});

/** Dùng trong kiểm thử: mọi linh kiện phải có hình. */
export const THIEU_HINH = DANH_MUC.filter((l) => !WOKWI[l.loai] && !VE[l.loai]).map((l) => l.loai);
if (THIEU_HINH.length) throw new Error(`Thiếu hình: ${THIEU_HINH}`);
