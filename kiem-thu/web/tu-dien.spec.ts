import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const mo = async (p: Page, ten: string) => {
  await p.goto('./'); await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible();
  if (dt()) await p.locator('.thanh-duoi').getByRole('button', { name: 'Trợ lý' }).click(); else await p.getByRole('tab', { name: 'Trợ lý' }).click();
  await p.getByRole('button', { name: `Mở Mẫu: ${ten}` }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Chạy', exact: true }).click(); await expect(p.locator('.nut-chay')).toHaveText('Dừng');
};
const so = (p: Page, id: string) => p.locator(`[data-id="${id}"] .nhan em`);

test('tụ nạp từ từ, có biểu đồ', async ({ page }) => {
  await mo(page, 'Tụ điện nạp');
  await expect(so(page, 'c1')).toContainText('đang nạp');
  if (dt()) await page.locator('.tom-tat').click();
  await expect(page.locator('.bieu-do')).toContainText('Điện áp trên C1');
  await expect(so(page, 'c1')).toContainText(/^8,\d+ V/, { timeout: 15_000 });
  await page.screenshot({ path: `test-results/f-tu-${test.info().project.name}.png` });
});
test('đèn tắt từ từ: thả nút vẫn sáng rồi mờ dần', async ({ page }) => {
  await mo(page, 'Đèn tắt từ từ');
  const mA = async () => parseFloat((await so(page, 'led1').innerText()).replace(',', '.')) * ((await so(page, 'led1').innerText()).includes('µ') ? 0.001 : 1);
  const r = (await page.getByRole('button', { name: 'Giữ để nhấn NN1' }).boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down();
  await expect.poll(mA).toBeGreaterThan(10);
  await page.mouse.up(); await page.waitForTimeout(250); expect(await mA()).toBeGreaterThan(3);
  await expect(so(page, 'c1')).toContainText('đang xả');
  await expect.poll(mA, { timeout: 15_000 }).toBeLessThan(1);
});
