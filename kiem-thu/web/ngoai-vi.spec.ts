import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/i-${ten}-${test.info().project.name}.png` });
const bang = async (p: Page, ten: string) => { if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); } else await p.getByRole('tab', { name: ten }).click(); };
const chay = async (p: Page) => { await p.getByRole('button', { name: 'Chạy', exact: true }).click(); await expect(p.locator('.nut-chay')).toHaveText('Dừng'); };
const moMau = async (p: Page, ten: string) => { await p.goto('./'); await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible(); await bang(p, 'Trợ lý'); await p.getByRole('button', { name: `Mở Mẫu: ${ten}` }).click(); await p.waitForTimeout(600); };
const nhan = (p: Page, id: string) => p.locator(`[data-id="${id}"] .nhan em`);
const thuoc = (p: Page, id: string, the: string, ten: string) => p.locator(`[data-id="${id}"] ${the}`).evaluate((e: any, t) => e[t], ten);
let loi: string[];
test.beforeEach(({ page }) => { loi = []; page.on('pageerror', (e) => loi.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') loi.push(m.text()); }); });
test.afterEach(() => expect(loi).toEqual([]));

test('mẫu servo: trục quay tới 90 rồi 180 độ, bấm Dừng thì về đầu', async ({ page }) => {
  await moMau(page, 'Servo quay qua lại'); await anh(page, 'servo-dung'); await chay(page);
  await expect(nhan(page, 'sv1')).toHaveText('90°', { timeout: 10_000 }); expect(await thuoc(page, 'sv1', 'wokwi-servo', 'angle')).toBe(90);
  await expect(nhan(page, 'sv1')).toHaveText('180°', { timeout: 10_000 }); expect(await thuoc(page, 'sv1', 'wokwi-servo', 'angle')).toBe(180); await anh(page, 'servo');
  await expect(page.locator('.nut-lk.co-loi, .nut-lk.co-canh-bao')).toHaveCount(0);
  await page.locator('.nut-chay').click(); expect(await thuoc(page, 'sv1', 'wokwi-servo', 'angle')).toBe(0);
});
