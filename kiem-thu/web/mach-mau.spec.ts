import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const mo = async (p: Page, ten: string) => {
  if (dt()) await p.locator('.thanh-duoi').getByRole('button', { name: 'Trợ lý' }).click(); else await p.getByRole('tab', { name: 'Trợ lý' }).click();
  await p.getByRole('button', { name: `Mở Mẫu: ${ten}` }).click();
  await expect(p.locator('.react-flow__node').first()).toBeVisible();
  await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Chạy', exact: true }).click();
  await expect(p.locator('.nut-chay')).toHaveText('Dừng');
};
const sang = (p: Page, id: string) => expect.poll(() => p.locator(`[data-id="${id}"] wokwi-led`).evaluate((e) => (e as unknown as { value: boolean }).value));
const so = (p: Page, id: string) => p.locator(`[data-id="${id}"] .nhan em`);
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/c-${ten}-${test.info().project.name}.png` });

let loi: string[];
test.beforeEach(async ({ page }) => {
  loi = [];
  page.on('pageerror', (e) => loi.push(String(e)));
  await page.goto('./');
  await expect(page.getByText('Bàn thiết kế đang trống')).toBeVisible();
});
test.afterEach(() => expect(loi).toEqual([]));

test('pin và LED không có điện trở: báo lỗi', async ({ page }) => {
  await mo(page, 'Pin và LED');
  await expect(page.locator('.tom-tat')).toContainText('lỗi');
  await page.locator('.tom-tat').click(); await expect(page.getByText('Lỗi: LED1 thiếu điện trở bảo vệ')).toBeVisible();
  await anh(page, 'thieu-tro');
});
test('vôn kế và ampe kế hiện số; bảng có cột điện trở', async ({ page }) => {
  await mo(page, 'Đo LED bằng vôn kế');
  await expect(page.locator('[data-id="v1"] svg')).toContainText(/1,9\d? V/);
  await expect(page.locator('[data-id="a1"] svg')).toContainText(/1[45](,\d)? mA/);
  await anh(page, 'dong-ho');
  await page.locator('.tom-tat').click();
  await expect(page.getByRole('row', { name: /R1/ })).toContainText('470 Ω');
  await anh(page, 'bang-do');
  const t = page.locator('.ket-qua table'); expect(await t.evaluate((e) => e.scrollWidth <= e.parentElement!.clientWidth + 1)).toBe(true);
});
test('ba LED nối tiếp: cùng sáng, cùng dòng', async ({ page }) => {
  await mo(page, 'Ba LED nối tiếp');
  for (const x of ['led1', 'led2', 'led3']) { await sang(page, x).toBe(true); await expect(so(page, x)).toHaveText(await so(page, 'led1').innerText()); }
  await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường');
  await anh(page, 'noi-tiep');
});
test('hai LED song song: cùng sáng', async ({ page }) => {
  await mo(page, 'Hai LED song song');
  for (const x of ['led1', 'led2']) await sang(page, x).toBe(true);
  await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường');
  await anh(page, 'song-song');
});
test('công tắc bật rồi tắt LED', async ({ page }) => {
  await mo(page, 'Công tắc bật tắt LED');
  await sang(page, 'led1').toBe(false);
  await page.getByRole('switch', { name: 'CT1' }).click(); await sang(page, 'led1').toBe(true);
  await anh(page, 'cong-tac');
  await page.getByRole('switch', { name: 'CT1' }).click(); await sang(page, 'led1').toBe(false);
});
test('nút nhấn: giữ thì sáng, thả thì tắt', async ({ page }) => {
  await mo(page, 'Nút nhấn bật đèn');
  await sang(page, 'led1').toBe(false);
  const r = (await page.getByRole('button', { name: 'Giữ để nhấn NN1' }).boundingBox())!;
  await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await page.mouse.down(); await sang(page, 'led1').toBe(true);
  await anh(page, 'nut-nhan');
  await page.mouse.up(); await sang(page, 'led1').toBe(false);
});
