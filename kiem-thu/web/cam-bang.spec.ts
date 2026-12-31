import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const bang = async (p: Page, ten: string) => { if (dt()) await p.locator('.thanh-duoi').getByRole('button', { name: ten }).click(); else if (ten === 'Trợ lý' || ten === 'Thông số') await p.getByRole('tab', { name: ten }).click(); };
const tam = async (p: Page, lk: string, c: string) => { const r = (await p.locator(`[data-id="${lk}"] [data-handleid="${c}"]`).boundingBox())!; return [r.x + r.width / 2, r.y + r.height / 2]; };
const keo = async (p: Page, id: string, dx: number, dy: number) => {
  const r = (await p.locator(`[data-id="${id}"] .hinh`).boundingBox())!, [x, y] = [r.x + r.width / 2, r.y + r.height * 0.35];
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2, { steps: 5 }); await p.mouse.move(x + dx, y + dy, { steps: 5 }); await p.mouse.up();
};
const trung = async (p: Page, a: [string, string], b: [string, string]) => { const [x, y] = await tam(p, ...a), [u, v] = await tam(p, ...b); return Math.hypot(x - u, y - v) < 2; };
const chay = async (p: Page) => { await p.getByRole('button', { name: 'Chạy', exact: true }).click(); await expect(p.locator('.nut-chay')).toHaveText('Dừng'); };

test('cắm sẵn thì chạy; kéo LED sang cột khác thì hở; cắm lại thì sáng; dời bảng thì mọi thứ đi theo', async ({ page }) => {
  const loi: string[] = []; page.on('pageerror', (e) => loi.push(String(e)));
  await page.goto('./'); await expect(page.getByText('Bàn thiết kế đang trống')).toBeVisible();
  await bang(page, 'Trợ lý'); await page.getByRole('button', { name: 'Mở Mẫu: LED cắm trên breadboard' }).click(); await page.waitForTimeout(500);
  expect(await trung(page, ['led1', 'am'], ['bb1', 'b8'])).toBe(true); expect(await trung(page, ['r1', '2'], ['bb1', 'e9'])).toBe(true);
  await chay(page); await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường'); await expect(page.locator('[data-id="led1"] .nhan em')).toHaveText(/1[45](,\d)? mA/);
  await page.screenshot({ path: `test-results/g-bb-${test.info().project.name}.png` });
  await page.getByRole('button', { name: 'Dừng', exact: true }).click();
  // Chờ khung nhìn thu phóng xong mới đo khoảng cách giữa hai lỗ
  let cuoi = ''; await expect.poll(async () => { const nay = String([await tam(page, 'bb1', 'a1'), await tam(page, 'bb1', 'a2')]), yen = nay === cuoi; cuoi = nay; return yen; }, { intervals: [200] }).toBe(true);
  const [x0] = await tam(page, 'bb1', 'a1'), [x1] = await tam(page, 'bb1', 'a2'), buoc = x1 - x0;
  await keo(page, 'led1', buoc * 4, 0); await expect(page.locator('.thong-bao')).toContainText(/Đã cắm LED1 vào lỗ b1[123], b1[234]/);
  await chay(page); await expect(page.locator('.tom-tat')).toContainText('cảnh báo'); await page.getByRole('button', { name: 'Dừng', exact: true }).click();
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click(); expect(await trung(page, ['led1', 'am'], ['bb1', 'b8'])).toBe(true);
  // Dời bảng: nắm vào rãnh giữa, phía không có linh kiện
  const b = (await page.locator('[data-id="bb1"] .hinh').boundingBox())!, [gx, gy] = [b.x + b.width * 0.97, b.y + b.height * 0.5];
  const [cu] = await tam(page, 'led1', 'am');
  await page.mouse.move(gx, gy); await page.mouse.down(); await page.mouse.move(gx - 20, gy + 10, { steps: 4 }); await page.mouse.move(gx - 40, gy + 10, { steps: 4 }); await page.mouse.up();
  const [moi] = await tam(page, 'led1', 'am'); expect(cu - moi).toBeGreaterThan(15); expect(await trung(page, ['led1', 'am'], ['bb1', 'b8'])).toBe(true);
  await chay(page); await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường');
  await page.waitForTimeout(600); await page.reload(); await expect(page.locator('[data-id="led1"]')).toBeVisible(); await page.waitForTimeout(300); expect(await trung(page, ['led1', 'am'], ['bb1', 'b8'])).toBe(true);
  expect(loi).toEqual([]);
});
