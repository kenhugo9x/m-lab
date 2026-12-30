import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/g-${ten}-${test.info().project.name}.png` });
const bang = async (p: Page, ten: string) => { if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); } else if (ten !== 'Kết quả') await p.getByRole('tab', { name: ten }).click(); };
const chon = (p: Page, id: string) => expect(async () => { await p.locator(`[data-id="${id}"] .hinh`).click({ force: true }); await expect(p.locator(`[data-id="${id}"] .nut-lk.chon`)).toBeVisible({ timeout: 500 }); }).toPass({ timeout: 8000 });
const mo = async (p: Page) => {
  await p.goto('./'); await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible();
  await bang(p, 'Trợ lý'); await p.getByRole('button', { name: /Mở Mẫu: .*(nháy|nhấp nháy)/i }).first().click(); await p.waitForTimeout(500);
  await chon(p, 'u1'); await bang(p, 'Thông số'); await p.getByRole('button', { name: 'Viết mã C++' }).click(); await expect(p.getByLabel('Mã C++', { exact: true })).toBeVisible();
};
const o = (p: Page) => p.getByLabel('Mã C++', { exact: true });

test('mở ra có sẵn mã từ khối lệnh, sai thì báo đúng dòng, bấm lỗi thì nhảy tới', async ({ page }) => {
  await mo(page);
  await expect(o(page)).toHaveValue(/digitalWrite\(13, HIGH\)/); await expect(page.getByText('Mã đọc được')).toBeVisible();
  await anh(page, 'ma');
  await o(page).fill('void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalwrite(13, HIGH);\n}\n');
  const l = page.locator('.soat-ma .tin.loi'); await expect(l).toContainText('Dòng 6'); await expect(l).toContainText('digitalWrite'); await expect(page.locator('.vung-ma pre .loi')).toHaveText('6');
  await anh(page, 'ma-loi');
  await l.click(); expect(await o(page).evaluate((e: HTMLTextAreaElement) => e.value.slice(e.selectionStart, e.selectionEnd))).toContain('digitalwrite');
});
test('mã điều khiển mạch thật, nhận chữ gửi vào, đổi qua lại khối lệnh', async ({ page }) => {
  await mo(page);
  await page.getByLabel('Chọn mã mẫu').selectOption({ label: 'Mẫu: Ra lệnh bằng chữ' }); await expect(o(page)).toHaveValue(/lenh == "bat"/);
  await page.getByRole('button', { name: 'Xong' }).click();
  await expect(page.getByRole('button', { name: 'Mã C++', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Chạy', exact: true }).click(); await expect(page.locator('.nut-chay')).toHaveText('Dừng');
  const den = () => page.locator('[data-id="led1"] wokwi-led').evaluate((e: any) => e.value);
  if (dt()) await page.locator('.tom-tat').click();
  await expect(page.locator('.man-hinh')).toContainText('Go bat'); expect(await den()).toBe(false);
  await page.getByLabel('Chữ gửi tới bo mạch').fill('bat'); await page.getByRole('button', { name: 'Gửi' }).click();
  await expect(page.locator('.man-hinh')).toContainText('Da nhan: bat'); await expect.poll(den).toBe(true);
  await anh(page, 'gui');
  await page.locator('.nut-chay').click(); await chon(page, 'u1'); await bang(page, 'Thông số');
  await page.getByRole('button', { name: 'Khối lệnh', exact: true }).click(); await expect(page.getByRole('button', { name: 'Khối lệnh', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Viết mã C++' }).click(); await expect(o(page)).toHaveValue(/lenh == "bat"/);
});
test('gõ phím: tự thụt dòng, nút ký hiệu, còn mã sau khi tải lại trang', async ({ page }) => {
  await mo(page);
  await o(page).fill(''); await o(page).pressSequentially('void loop() {'); await page.keyboard.press('Enter'); await page.keyboard.type('x'); expect(await o(page).inputValue()).toBe('void loop() {\n  x');
  if (dt()) { await page.getByLabel('Chèn ;', { exact: true }).click(); expect(await o(page).inputValue()).toBe('void loop() {\n  x;'); }
  const v = await o(page).inputValue(); await page.getByRole('button', { name: 'Xong' }).click(); await expect(page.locator('.ten-bai')).toContainText('Đã lưu');
  await page.reload(); await expect(page.locator('.react-flow__node').first()).toBeVisible(); await chon(page, 'u1'); await bang(page, 'Thông số'); await page.getByRole('button', { name: 'Viết mã C++' }).click(); await expect(o(page)).toHaveValue(v);
});
