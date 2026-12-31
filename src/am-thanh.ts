/** Phát tiếng còi thật ra loa bằng bộ âm thanh có sẵn của trình duyệt. */
let ac: AudioContext | null = null;
const dang = new Map<string, { o: OscillatorNode; g: GainNode }>();

/** Gọi ngay trong lúc người dùng bấm nút: trình duyệt chỉ cho phát tiếng sau một lần bấm. */
export function moAm() {
  try { ac ??= new AudioContext(); if (ac.state === 'suspended' && !document.hidden) void ac.resume(); } catch { ac = null; }
}
/** Đặt lại tiếng của mọi còi: khóa là mã còi, giá trị là tần số (Hz). Còi không có trong bảng thì im. */
export function datAm(coi: Record<string, number>) {
  if (!ac) return;
  const t = ac.currentTime;
  for (const [id, x] of dang) if (!coi[id]) { x.g.gain.setTargetAtTime(0, t, 0.003); x.o.stop(t + 0.03); dang.delete(id); }
  for (const [id, hz] of Object.entries(coi)) {
    if (!hz) continue;
    const cu = dang.get(id);
    if (cu) { cu.o.frequency.setValueAtTime(hz, t); continue; }
    const o = ac.createOscillator(), g = ac.createGain(), loc = ac.createBiquadFilter();
    o.type = 'square'; o.frequency.value = hz; loc.type = 'lowpass'; loc.frequency.value = 6000; g.gain.value = 0; g.gain.setTargetAtTime(0.06, t, 0.002);
    o.connect(loc).connect(g).connect(ac.destination); o.start(); dang.set(id, { o, g });
  }
}
/** Rời ứng dụng thì im, quay lại thì kêu tiếp */
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (ac) void (document.hidden ? ac.suspend() : ac.resume()); });
