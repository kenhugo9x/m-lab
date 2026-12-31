import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/gd2-${ten}-${test.info().project.name}.png` });
const nut = (p: Page, ten: string) => p.locator('.react-flow__node', { has: p.getByText(ten, { exact: true }) });
const moBang = async (p: Page, ten: string) => {
  if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); }
  else if (ten === 'Thông số' || ten === 'Trợ lý') await p.getByRole('tab', { name: ten }).click();
};
const dongBang = async (p: Page) => { const n = p.locator('.thanh-duoi [aria-pressed=true]'); if (dt() && (await n.count())) await n.click(); };
const chay = (p: Page) => p.getByRole('button', { name: 'Chạy', exact: true }).click();
const denSang = (p: Page, id: string) => p.locator(`[data-id="${id}"] wokwi-led`).evaluate((e: any) => e.value);

/** Mạch tự thu vừa màn hình ngay sau khi mở bài, nên bấm lại nếu bấm trượt. */
const chon = (p: Page, id: string) => expect(async () => { await p.locator(`[data-id="${id}"] .hinh`).click({ force: true }); await expect(p.locator(`[data-id="${id}"] .nut-lk.chon`)).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 8000 });

/** Mở một bài bằng tệp sao lưu, giống như người dùng mở tệp. */
const moBai = async (p: Page, linhKien: [string, string, number, number, object?][], day: string[], phienBan = 2) => {
  const buffer = Buffer.from(JSON.stringify({
    ungDung: 'M-Lab', phienBan, ten: 'Thử', linhKien: linhKien.map(([ten, loai, x, y, thongSo]) => ({ id: ten, loai, ten, x, y, xoay: 0, thongSo: thongSo ?? {} })),
    day: day.map((d, i) => { const [a, b] = d.split(' '); return { id: `d${i}`, tu: a.split('.'), den: b.split('.'), mau: '#c8372d' }; }),
  }));
  await p.locator('input[type=file]').setInputFiles({ name: 'thu.json', mimeType: 'application/json', buffer });
  await expect(p.locator('.react-flow__node')).toHaveCount(linhKien.length);
};
const moMau = async (p: Page, ten: RegExp) => { await moBang(p, 'Trợ lý'); await p.getByRole('button', { name: ten }).click(); await expect(p.locator('.react-flow__node').first()).toBeVisible(); };
const mach1 = (r: number, them: [string, string, number, number, object?][] = []) => [['P', 'pin-9v', 0, 100], ['R', 'dien-tro', 120, 60, { giaTri: r }], ['D', 'led', 260, 80], ...them] as [string, string, number, number, object?][];
const DAY1 = ['P.duong R.1', 'R.2 D.duong', 'D.am P.am'];

let loi: string[];
test.beforeEach(async ({ page }) => {
  loi = [];
  page.on('pageerror', (e) => loi.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && loi.push(`${m.text()} ${m.location().url}`));
  await page.goto('./');
  await expect(page.getByText('Bàn thiết kế đang trống')).toBeVisible();
});
test.afterEach(() => expect(loi).toEqual([]));

test('mạch đúng: LED sáng, có số đo; khóa sửa khi chạy; dừng thì tắt', async ({ page }) => {
  await moBai(page, mach1(470), DAY1, 1); // bài định dạng Giai đoạn 1
  await chay(page);
  await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường');
  expect(await denSang(page, 'D')).toBe(true);
  await expect(page.locator('[data-id="D"] .nhan em')).toHaveText(/^1[45](,\d)? mA$/);
  await anh(page, 'dung');
  await page.locator('.react-flow__handle[aria-label^="D, Chân dương"]').click();
  await expect(page.locator('.thong-bao')).toContainText(/1,9\d V so với cực âm/);
  await expect(page.locator('.dang-noi-bao')).toHaveCount(0);
  if (dt()) await page.locator('.tom-tat').click();
  await expect(page.getByText('Không thấy lỗi đấu nối.')).toBeVisible();
  await anh(page, 'ket-qua');
  await dongBang(page);
  await page.getByRole('button', { name: 'Dừng', exact: true }).click();
  expect(await denSang(page, 'D')).toBe(false);
});

test('bỏ điện trở: báo LED có nguy cơ cháy', async ({ page }) => {
  await moBai(page, [['P', 'pin-9v', 0, 60], ['D', 'led', 160, 60]], ['P.duong D.duong', 'D.am P.am']);
  await chay(page);
  await expect(page.locator('.tom-tat')).toHaveText(/^1 lỗi/);
  await expect(page.locator('[data-id="D"] .co-loi')).toBeVisible();
  if (dt()) await page.locator('.tom-tat').click();
  await expect(page.getByText('Lỗi: D thiếu điện trở bảo vệ')).toBeVisible();
  await anh(page, 'loi');
});

test('gạt công tắc, giữ nút nhấn khi đang chạy', async ({ page }) => {
  await moBai(page, mach1(470, [['S', 'cong-tac', 60, 230], ['N', 'nut-nhan', 200, 220]]), ['P.duong S.1', 'S.2 N.1t', 'N.2t R.1', 'R.2 D.duong', 'D.am P.am']);
  await chay(page);
  await expect(page.locator('.tom-tat')).toHaveText('Chưa có dòng điện chạy');
  await page.locator('[data-id="S"] .hinh').click({ force: true });
  const r = (await page.locator('[data-id="N"] .nut-lk').boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
  await expect.poll(() => denSang(page, 'D')).toBe(true);
  await page.mouse.up();
  await expect.poll(() => denSang(page, 'D')).toBe(false);
  await expect(page.locator('.react-flow__edge')).toHaveCount(5);
});

test('động cơ quay, đổi thông số khi đang chạy', async ({ page }) => {
  await moBai(page, [['V', 'nguon-dc', 0, 0, { dienAp: 6 }], ['M', 'dong-co-dc', 200, 10]], ['V.duong M.1', 'V.am M.2']);
  await chay(page);
  await expect(page.locator('.canh-quat')).toBeVisible();
  await expect(page.locator('[data-id="M"] .nhan em')).toHaveText('100% tốc độ, khoảng 290 vòng/phút');
  await chon(page, 'V');
  await moBang(page, 'Thông số');
  await page.getByLabel('Điện áp').fill('3'); await page.getByLabel('Điện áp').press('Enter');
  await expect(page.locator('[data-id="M"] .nhan em')).toHaveText('50% tốc độ, khoảng 145 vòng/phút');
});

test('bài mẫu nháy LED: chạy, sửa khối, xem mã, tải lại vẫn còn', async ({ page }) => {
  await moMau(page, /Mở Mẫu: Arduino làm LED/);
  await anh(page, 'mau');
  await chay(page);
  await expect.poll(() => denSang(page, 'led1'), { intervals: [50] }).toBe(true);
  await expect.poll(() => denSang(page, 'led1'), { intervals: [50] }).toBe(false);
  await expect.poll(() => denSang(page, 'led1'), { intervals: [50] }).toBe(true);
  await chon(page, 'u1');
  await moBang(page, 'Thông số');
  await page.getByRole('button', { name: 'Lập trình bằng khối lệnh' }).click();
  await expect(page.getByText('sau đó lặp lại mãi')).toBeVisible();
  await expect(page.locator('.blocklyDraggable').filter({ hasText: 'chờ' }).first()).toBeVisible();
  await page.waitForTimeout(300); await anh(page, 'khoi');
  // Thêm khối "ghi ra màn hình" bằng cách kéo từ hộp khối
  await page.locator('.blocklyToolboxCategory', { hasText: 'Chờ, ghi' }).click();
  const khoi = page.locator('.blocklyFlyout .blocklyDraggable').filter({ hasText: 'Xin chào' });
  await expect(khoi).toBeVisible(); await anh(page, 'hop-khoi');
  const a = (await khoi.boundingBox())!, b = (await page.locator('.blocklyBlockCanvas .blocklyDraggable').filter({ hasText: 'sau đó lặp lại mãi' }).first().boundingBox())!;
  await page.mouse.move(a.x + 12, a.y + a.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + 60, b.y + b.height / 3, { steps: 10 });
  const o = (await page.getByText('khi có điện, làm một lần').boundingBox())!;
  await page.mouse.move(o.x + 25, o.y + o.height + 28, { steps: 10 }); await page.mouse.up();
  await page.getByRole('button', { name: 'Mã Arduino' }).click();
  await expect(page.locator('dialog pre')).toContainText('Serial.println("Xin chào")');
  await expect(page.locator('dialog pre')).toContainText('digitalWrite(13, HIGH);\n  delay(500);');
  await anh(page, 'ma');
  await page.getByRole('button', { name: 'Đóng', exact: true }).click();
  await page.getByRole('button', { name: 'Xong' }).click();
  await expect(page.locator('.ten-bai small')).toHaveText('Đã lưu');
  await page.reload();
  await expect(page.locator('.react-flow__node')).toHaveCount(3);
  await chay(page);
  await moBang(page, 'Kết quả');
  await expect(page.locator('.man-hinh')).toHaveText('Xin chào');
});

test('bài mẫu cảm biến khoảng cách: kéo thanh lại gần thì LED sáng', async ({ page }) => {
  await moMau(page, /Mở Mẫu: Đèn sáng/);
  await chay(page);
  await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường');
  await expect.poll(() => denSang(page, 'led1')).toBe(false);
  await chon(page, 'hc1');
  const thanh = page.getByRole('slider', { name: /Vật cản cách/ });
  await thanh.fill('10');
  await expect.poll(() => denSang(page, 'led1')).toBe(true);
  await anh(page, 'cam-bien');
  await thanh.fill('80');
  await expect.poll(() => denSang(page, 'led1')).toBe(false);
});

test('tạo biến bằng hộp tiếng Việt', async ({ page }) => {
  await moMau(page, /Mở Mẫu: Arduino làm LED/);
  await chon(page, 'u1');
  await moBang(page, 'Thông số');
  await page.getByRole('button', { name: 'Lập trình bằng khối lệnh' }).click();
  await page.locator('.blocklyToolboxCategory', { hasText: /^Biến$/ }).click();
  await page.getByText('Tạo biến...').click();
  await page.locator('dialog input').fill('số lần'); await page.getByRole('button', { name: 'Đồng ý' }).click();
  await expect(page.locator('.blocklyFlyout').getByText(/số.lần/).first()).toBeVisible();
  await anh(page, 'bien');
});

test('mô phỏng và khối lệnh chạy được khi mất mạng', async ({ page, context }) => {
  await moMau(page, /Mở Mẫu: Arduino làm LED/);
  await expect(page.locator('.ten-bai small')).toHaveText('Đã lưu');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => { for (const c of await caches.keys()) if ((await (await caches.open(c)).keys()).some((r) => r.url.includes('.wasm'))) return true; return false; });
  await page.reload(); await context.setOffline(true); await page.reload();
  await chay(page);
  await expect.poll(() => denSang(page, 'led1'), { intervals: [50] }).toBe(true);
  await chon(page, 'u1');
  await moBang(page, 'Thông số');
  await page.getByRole('button', { name: 'Lập trình bằng khối lệnh' }).click();
  await expect(page.getByText('sau đó lặp lại mãi')).toBeVisible();
});

test('ESP32: mở đủ các nhóm khối, đặt chân có trên bo', async ({ page }) => {
  await moBai(page, [['E', 'esp32', 0, 0]], []);
  await chon(page, 'E');
  await moBang(page, 'Thông số');
  await page.getByRole('button', { name: 'Lập trình bằng khối lệnh' }).click();
  for (const [nhom, chu] of [['Chân ra', 'D2'], ['Chân vào', 'D32'], ['Cảm biến', 'D18'], ['Nếu, lặp', 'nếu'], ['Phép tính', '10']]) {
    await page.locator('.blocklyToolboxCategory', { hasText: nhom }).click();
    await expect(page.locator('.blocklyFlyout').getByText(chu, { exact: true }).first()).toBeVisible();
  }
});

test('đổi loại servo: tốc độ theo loại, ghi chú nguồn điện, MG996R lấy điện từ bo thì cảnh báo', async ({ page }) => {
  await moMau(page, /Servo/); const id = await page.locator('.react-flow__node', { has: page.locator('wokwi-servo') }).getAttribute('data-id'); await chon(page, id!); await moBang(page, 'Thông số');
  const loai = page.getByLabel(/^Loại servo/), toc = page.getByLabel(/^Thời gian quay 60 độ/); await expect(loai).toHaveValue('sg90'); await expect(toc).toHaveValue('0,1'); await loai.selectOption('mg996r'); await expect(toc).toHaveValue('0,17'); await expect(page.getByText(/MG996R/).last()).toBeVisible(); await anh(page, 'loai-servo');
  await dongBang(page); await chay(page); await expect(page.locator('.tom-tat')).toContainText(/chú ý|cảnh báo/i); await page.getByRole('button', { name: 'Dừng', exact: true }).click();
});
