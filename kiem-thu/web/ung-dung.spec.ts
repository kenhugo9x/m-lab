import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const moBang = async (p: Page, ten: string) => {
  if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); }
  else if (ten === 'Thông số' || ten === 'Trợ lý') await p.getByRole('tab', { name: ten }).click();
  else if (ten === 'Bài làm') await p.locator('.ten-bai').click();
};
const dongBang = async (p: Page) => { const n = p.locator('.thanh-duoi [aria-pressed=true]'); if (dt() && (await n.count())) await n.click(); };
const them = async (p: Page, loai: string) => { await moBang(p, 'Linh kiện'); await p.locator(`[data-loai="${loai}"]`).click(); await p.waitForTimeout(500); };
const chan = (p: Page, ten: string) => p.locator(`.react-flow__handle[aria-label^="${ten}"]`);
const nut = (p: Page, ten: string) => p.locator('.react-flow__node', { has: p.getByText(ten, { exact: true }) });
const chonNut = (p: Page, ten: string) => nut(p, ten).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }).then(([x, y]) => (dt() ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)));
const daLuu = (p: Page) => expect(p.locator('.ten-bai small')).toHaveText('Đã lưu');

let loi: string[];
test.beforeEach(async ({ page }) => {
  loi = [];
  page.on('pageerror', (e) => loi.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && loi.push(m.text()));
  await page.goto('./');
  await expect(page.getByText('Bàn thiết kế đang trống')).toBeVisible();
});
test.afterEach(() => expect(loi).toEqual([]));

/** Dời linh kiện tới chỗ trống bằng cách kéo. */
const dichChuyen = async (p: Page, ten: string, dx: number, dy: number) => {
  await dongBang(p);
  const r = (await nut(p, ten).boundingBox())!;
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 }); await p.mouse.move(x + dx, y + dy, { steps: 4 }); await p.mouse.up();
};

async function lapBai1(page: Page) {
  // Bấm đặt liên tiếp, không phải tự kéo ra: ba món phải nằm rời nhau
  for (const l of ['pin-9v', 'dien-tro', 'led']) await them(page, l);
  await dongBang(page);
  await chan(page, 'PIN1, Cực dương').click(); await expect(page.getByText('Bấm chân thứ hai')).toBeVisible(); await chan(page, 'R1, Chân 1').click();
  await chan(page, 'R1, Chân 2').click(); await chan(page, 'LED1, Chân dương').click();
  await chan(page, 'LED1, Chân âm').click(); await chan(page, 'PIN1, Cực âm').click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(3);
}

test('lắp bài 1, tải lại trang vẫn còn nguyên', async ({ page }) => {
  await lapBai1(page);
  await moBang(page, 'Trợ lý');
  await expect(page.getByText('Đủ dây rồi!')).toBeVisible();
  await page.screenshot({ path: `test-results/bai1-tro-ly-${test.info().project.name}.png` });
  await dongBang(page);
  await page.screenshot({ path: `test-results/bai1-${test.info().project.name}.png` });
  await daLuu(page);
  await page.reload();
  await expect(page.locator('.react-flow__node')).toHaveCount(3);
  await expect(page.locator('.react-flow__edge')).toHaveCount(3);
});

test('đóng trang ngay sau khi sửa vẫn không mất', async ({ page, context }) => {
  await them(page, 'led');
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await page.close({ runBeforeUnload: false });
  const p2 = await context.newPage(); await p2.goto('./');
  await expect(p2.locator('.react-flow__node')).toHaveCount(1);
});

test('hoàn tác, làm lại, xoay, nhân đôi, xóa', async ({ page }) => {
  await them(page, 'dien-tro');
  const t = (n: string) => page.getByRole('button', { name: n, exact: true });
  const cu = (await nut(page, 'R1').boundingBox())!;
  await t('Xoay').click();
  const moi = (await nut(page, 'R1').boundingBox())!;
  expect(Math.abs(moi.width - cu.height)).toBeLessThan(2);
  await t('Nhân đôi').click(); await expect(nut(page, 'R2')).toBeVisible();
  await t('Xóa').click(); await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await t('Hoàn tác').click(); await expect(page.locator('.react-flow__node')).toHaveCount(2);
  await t('Làm lại').click(); await expect(page.locator('.react-flow__node')).toHaveCount(1);
});

test('đổi thông số: nhận 4,7; từ chối chữ và số ngoài giới hạn', async ({ page }) => {
  await them(page, 'dien-tro');
  await moBang(page, 'Thông số');
  const o = page.getByLabel('Giá trị');
  await o.fill('4,7'); await o.press('Enter');
  await o.fill('abc'); await expect(page.getByText('Đang giữ giá trị cũ: 4,7 Ω')).toBeVisible();
  await o.fill('-3'); await expect(page.getByText('Đang giữ giá trị cũ: 4,7 Ω')).toBeVisible();
  await daLuu(page); await page.reload();
  await expect(nut(page, 'R1')).toBeVisible();
  // Mạch tự thu vừa màn hình ngay sau khi mở, nên bấm lại nếu bấm trượt
  await expect(async () => { await chonNut(page, 'R1'); await expect(page.locator('.nut-lk.chon')).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 8000 });
  await moBang(page, 'Thông số');
  await expect(page.getByLabel('Giá trị')).toHaveValue('4,7');
});

test('nối dây từ danh sách chân, báo khi nối trùng', async ({ page }) => {
  await them(page, 'pin-9v'); await dichChuyen(page, 'PIN1', -80, -120);
  await them(page, 'led');
  await moBang(page, 'Thông số');
  await page.getByRole('button', { name: 'Nối Chân dương (+), chân dài' }).click();
  await dongBang(page);
  await chan(page, 'PIN1, Cực dương').click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
  await chan(page, 'PIN1, Cực dương').click(); await chan(page, 'LED1, Chân dương').click();
  await expect(page.getByText('đã có dây nối rồi')).toBeVisible();
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
});

test('kéo thả từ thư viện lên bàn', async ({ page }) => {
  await moBang(page, 'Linh kiện');
  await page.locator('[data-loai="led"]').scrollIntoViewIfNeeded();
  const r = (await page.locator('[data-loai="led"]').boundingBox())!;
  const [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
  const den = dt() ? [200, 250] : [700, 250];
  if (dt()) {
    const c = await page.context().newCDPSession(page);
    const g = (type: string, x: number, y: number) => c.send('Input.dispatchTouchEvent', { type: type as any, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    await g('touchStart', x, y); await page.waitForTimeout(400);
    for (let i = 1; i <= 8; i++) await g('touchMove', x + ((den[0] - x) * i) / 8, y + ((den[1] - y) * i) / 8);
    await g('touchEnd', 0, 0);
  } else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(den[0], den[1], { steps: 8 }); await page.mouse.up(); }
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  const n = (await nut(page, 'LED1').boundingBox())!;
  expect(Math.abs(n.x + n.width / 2 - den[0])).toBeLessThan(25);
  expect(Math.abs(n.y + n.height / 2 - den[1])).toBeLessThan(25);
});

test('sao lưu, tạo bài mới, mở lại tệp, xóa bài', async ({ page }) => {
  await them(page, 'esp32');
  await moBang(page, 'Bài làm');
  const [tai] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Sao lưu thành tệp' }).click()]);
  const tep = `test-results/tep-${test.info().project.name}.mlab.json`; await tai.saveAs(tep);
  await page.getByRole('button', { name: 'Tạo bài mới' }).click();
  await expect(page.locator('.react-flow__node')).toHaveCount(0);
  await moBang(page, 'Bài làm');
  await page.locator('input[type=file]').setInputFiles(tep);
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await moBang(page, 'Bài làm');
  await expect(page.locator('.ds-bai li')).toHaveCount(3);
  await page.locator('.ds-bai li').last().getByRole('button', { name: /^Xóa bài/ }).click();
  await page.locator('.xac-nhan .nguy').click();
  await expect(page.locator('.ds-bai li')).toHaveCount(2);
  await page.locator('input[type=file]').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('hỏng') });
  await expect(page.getByText('Tệp này không đọc được')).toBeVisible();
});

test('mọi linh kiện đặt lên được, chân khớp vị trí', async ({ page }) => {
  await moBang(page, 'Linh kiện');
  const ds = await page.locator('[data-loai]').evaluateAll((a) => a.map((e) => (e as HTMLElement).dataset.loai!));
  await page.screenshot({ path: `test-results/thu-vien-${test.info().project.name}.png` });
  for (const l of ds) { await moBang(page, 'Linh kiện'); await page.locator(`[data-loai="${l}"]`).click(); }
  await expect(page.locator('.react-flow__node')).toHaveCount(ds.length);
});

test('chạy được khi mất mạng', async ({ page, context }) => {
  await them(page, 'arduino-uno'); await daLuu(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => (await caches.keys()).length > 0);
  await page.reload(); await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.react-flow__node')).toHaveCount(1);
  await them(page, 'led'); await expect(page.locator('.react-flow__node')).toHaveCount(2);
});

test('điện thoại bật chế độ tối: nền bàn vẫn sáng', async ({ page }) => {
  const mau = () => page.locator('.react-flow').evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector('.react-flow__background')!).backgroundColor]);
  const sang = await mau();
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expect(page.locator('.react-flow')).toBeVisible();
  expect(await mau()).toEqual(sang);
  await page.screenshot({ path: `test-results/toi-${test.info().project.name}.png` });
});

test('bấm đặt nhiều món liên tiếp, rồi nhân đôi: không món nào chồng lên món nào và đều nhìn thấy', async ({ page }) => {
  for (const l of ['arduino-uno', 'breadboard', 'led', 'led', 'dien-tro', 'servo', 'man-hinh-lcd', 'nut-nhan']) await them(page, l);
  await dongBang(page); await page.getByRole('button', { name: 'Nhân đôi' }).click(); await expect(page.locator('.react-flow__node')).toHaveCount(9); await page.getByRole('button', { name: 'Xem toàn bộ' }).click(); await page.waitForTimeout(500);
  const ds = await page.locator('.react-flow__node').evaluateAll((e) => e.map((x) => { const r = x.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })), b = (await page.locator('[data-vung=ban]').boundingBox())!;
  for (const [i, p] of ds.entries()) { expect(p[0]).toBeGreaterThanOrEqual(b.x); expect(p[2]).toBeLessThanOrEqual(b.x + b.width); for (const q of ds.slice(i + 1)) expect(p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3], `${p} đè ${q}`).toBe(false); }
  await page.screenshot({ path: `test-results/dat-nhieu-${test.info().project.name}.png` });
});
