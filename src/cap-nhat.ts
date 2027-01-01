/* Nhận bản M-Lab mới mà không phải thoát ứng dụng, và không làm mất bài đang làm. */

/** Việc lưu cần làm xong trước khi tải lại trang. Trả về false nếu chưa lưu được. */
export const luuTruoc = new Set<() => Promise<boolean>>();
const luuHet = async () => (await Promise.all([...luuTruoc].map((f) => f()))).every(Boolean);

/** Từ lúc mở trang, người dùng đã chạm hay gõ gì chưa. */
let daCham = false;
if (typeof addEventListener === 'function') for (const s of ['pointerdown', 'keydown', 'wheel']) addEventListener(s, () => { daCham = true; }, { capture: true, passive: true });

let dangTai = false;
/** Trang đã chuyển sang bản mới: lưu nốt rồi tải lại, chỉ một lần. */
export async function taiLai() {
  if (dangTai) return;
  dangTai = true;
  await luuHet().catch(() => {});
  location.reload();
}

/** Chuyển sang bản mới. Trả về false, không đổi gì, nếu bài chưa lưu được hoặc `thoi` bảo thôi. */
export async function dungBanMoi(r: ServiceWorkerRegistration, thoi = () => false): Promise<boolean> {
  if (!(await luuHet()) || thoi()) return false;
  const moi = r.waiting;
  // Cửa sổ khác đã chuyển sang bản mới rồi thì chỉ cần tải lại
  if (!moi) { void taiLai(); return true; }
  // Tự nghe lúc bản mới bắt đầu chạy: ở lần mở đầu tiên sau khi cài, trình duyệt không báo "controllerchange"
  moi.addEventListener('statechange', () => { if (moi.state === 'activated') void taiLai(); });
  moi.postMessage({ type: 'SKIP_WAITING' });
  return true;
}

/**
 * Tìm bản mới khi quay lại ứng dụng, khi có mạng lại, và mỗi 5 phút.
 * Ứng dụng cài trên điện thoại thường được mở lại từ bộ nhớ, trình duyệt không tự hỏi.
 * Vừa mở, chưa chạm vào gì thì dùng bản mới luôn. Đang làm bài thì chỉ báo, chờ người dùng bấm.
 */
export function theoDoi(r: ServiceWorkerRegistration, coBanMoi: () => void) {
  const sanSang = async () => {
    if (!r.waiting || !r.active) return;
    if (daCham || !(await dungBanMoi(r, () => daCham))) coBanMoi();
  };
  const cho = (sw: ServiceWorker | null) => sw?.addEventListener('statechange', () => { if (sw.state === 'installed') void sanSang(); });
  cho(r.installing);
  r.addEventListener('updatefound', () => cho(r.installing));
  void sanSang();
  navigator.serviceWorker.addEventListener('controllerchange', () => void taiLai());

  let lan = Date.now();
  const hoi = () => {
    if (document.visibilityState !== 'visible' || !navigator.onLine || r.installing || Date.now() - lan < 10_000) return;
    lan = Date.now();
    void r.update().catch(() => {}); // mất mạng thì lần sau hỏi lại
  };
  document.addEventListener('visibilitychange', hoi);
  addEventListener('online', hoi);
  setInterval(hoi, 300_000);
}
