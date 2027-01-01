import { expect, test as goc, type Page } from '@playwright/test';
import { createServer } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

/* Máy chủ nhỏ phát thư mục dist. Đặt `web.moi = true` là "đưa bản mới lên web": trang chủ đổi, sw.js đổi theo. */
const KIEU: Record<string, string> = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const test = goc.extend<{ web: { url: string; moi: boolean; hong: boolean } }>({
  web: async ({}, dung) => {
    const web = { url: '', moi: false, hong: false };
    const s = createServer((q, r) => {
      const d = new URL(q.url!, 'http://x').pathname.replace('/m-lab/', '/'), t = d.endsWith('/') ? '/index.html' : d, f = join('dist', t);
      if (!existsSync(f) || (web.hong && t === '/index.html')) { r.writeHead(existsSync(f) ? 500 : 404); return r.end(); }
      let nd: Buffer | string = readFileSync(f);
      if (web.moi && t === '/index.html') nd = String(nd).replace('<head>', '<head><meta name="ban" content="moi">');
      if (web.moi && t === '/sw.js') { const cu = String(nd); nd = cu.replace(/(url:"index\.html",revision:")[^"]+/, '$1ban-moi'); if (nd === cu) throw new Error('không đổi được sw.js'); }
      r.writeHead(200, { 'content-type': KIEU[extname(f)] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }); r.end(nd);
    });
    await new Promise<void>((x) => s.listen(0, x));
    web.url = `http://localhost:${(s.address() as { port: number }).port}/m-lab/`;
    await dung(web);
    s.closeAllConnections(); s.close();
  },
});
const mo = async (p: Page, url: string, lanHai = true) => {
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready.then(() => 0));
  if (lanHai) { await p.reload(); await p.waitForFunction(() => !!navigator.serviceWorker.controller); }
  await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible(); await p.waitForTimeout(500);
};
/** Như rời ứng dụng một lúc rồi quay lại. */
const quayLai = (p: Page) => p.evaluate(() => { const g = window as unknown as { lech?: number }, t = Date.now; g.lech = (g.lech ?? 0) + 20_000; Date.now = () => t() + g.lech!; document.dispatchEvent(new Event('visibilitychange')); Date.now = t; });
const banMoi = (p: Page) => p.locator('meta[name=ban]');
const nutCapNhat = (p: Page) => p.getByRole('button', { name: 'Cập nhật', exact: true });
const them = async (p: Page, loai: string) => {
  const t = p.locator('.thanh-duoi').getByRole('button', { name: 'Linh kiện' }); if (await t.isVisible()) await t.click();
  await p.locator(`[data-loai="${loai}"]`).click();
};

test('vừa mở, chưa chạm gì: tự dùng bản mới', async ({ page, web }) => {
  await mo(page, web.url); web.moi = true;
  await page.reload(); await expect(banMoi(page)).toBeAttached({ timeout: 20_000 });
  await page.waitForTimeout(1500); await expect(nutCapNhat(page)).toHaveCount(0);
});

for (const [ten, lanHai] of [['lần mở đầu tiên sau khi cài', false], ['các lần mở sau', true]] as const)
  test(`đang làm bài thì chỉ báo, bấm Cập nhật mới đổi và giữ nguyên bài: ${ten}`, async ({ page, web }) => {
    await mo(page, web.url, lanHai); await them(page, 'led'); await expect(page.locator('.react-flow__node')).toHaveCount(1);
    web.moi = true; await quayLai(page); await expect(nutCapNhat(page)).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1000); await expect(banMoi(page)).toHaveCount(0);
    // Sửa xong bấm ngay, chưa kịp tự lưu
    await them(page, 'dien-tro'); await nutCapNhat(page).click();
    await expect(banMoi(page)).toBeAttached({ timeout: 20_000 }); await expect(page.locator('.react-flow__node')).toHaveCount(2);
  });

test('đang làm robot: bấm Cập nhật không mất món vừa thêm', async ({ page, web }) => {
  test.slow(); await mo(page, web.url); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await expect(page.getByText('Bàn robot đang trống')).toBeVisible();
  web.moi = true; await quayLai(page); await expect(nutCapNhat(page)).toBeVisible({ timeout: 20_000 });
  await them(page, 'banh-xe'); await nutCapNhat(page).click(); await expect(banMoi(page)).toBeAttached({ timeout: 20_000 });
  const so = await page.evaluate(() => new Promise<number>((x) => { const m = indexedDB.open('m-lab-robot'); m.onsuccess = () => { const g = m.result.transaction('bai').objectStore('bai').getAll(); g.onsuccess = () => x(Math.max(...g.result.map((b) => b.ban.mon.length))); }; }));
  expect(so).toBe(1);
});

test('tải bản mới bị đứt giữa chừng: lần quay lại sau vẫn báo', async ({ page, web }) => {
  await mo(page, web.url); await them(page, 'led'); web.moi = web.hong = true;
  // Hai lần đứt liên tiếp
  for (let i = 0; i < 2; i++) { const xong = page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => new Promise<void>((x) => r!.addEventListener('updatefound', () => { const s = r!.installing!; s.addEventListener('statechange', () => s.state === 'redundant' && x()); }, { once: true })))); await quayLai(page); await page.waitForTimeout(300); await xong; }
  await expect(nutCapNhat(page)).toHaveCount(0);
  web.hong = false; await quayLai(page); await expect(nutCapNhat(page)).toBeVisible({ timeout: 20_000 });
});

test('bài chưa lưu được thì không tải lại', async ({ page, web }) => {
  await mo(page, web.url); await them(page, 'led'); web.moi = true; await quayLai(page); await expect(nutCapNhat(page)).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => { IDBObjectStore.prototype.put = () => { throw new DOMException('đầy', 'QuotaExceededError'); }; });
  await them(page, 'dien-tro'); await nutCapNhat(page).click(); await expect(page.getByText('Bài chưa lưu được nên chưa cập nhật.')).toBeVisible();
  await page.waitForTimeout(1500); await expect(banMoi(page)).toHaveCount(0); await expect(page.locator('.react-flow__node')).toHaveCount(2);
});
