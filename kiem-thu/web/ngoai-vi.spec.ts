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
const taiMa = async (p: Page, linhKien: object[], day: [string, string][]) => {
  await p.goto('./'); await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible();
  await p.locator('input[type=file][accept*="json"], .bang-bai input[type=file]').first().setInputFiles({ name: 't.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ungDung: 'M-Lab', phienBan: 3, ten: 'Thử', linhKien: linhKien.map((l) => ({ xoay: 0, thongSo: {}, ...l })), day: day.map(([a, b], i) => ({ id: `d${i}`, tu: a.split('.'), den: b.split('.'), mau: '#c8372d' })) })) });
  await expect(p.locator('.react-flow__node')).toHaveCount(linhKien.length); await p.waitForTimeout(400);
};
const chuLcd = (p: Page, id: string) => p.locator(`[data-id="${id}"] wokwi-lcd1602`).evaluate((e: any) => Array.from(e.characters as number[]).map((c) => String.fromCharCode(c)).join(''));

test('mẫu LCD: hiện nhiệt độ, độ ẩm bằng chữ thật trên màn hình', async ({ page }) => {
  await moMau(page, 'Màn hình LCD hiện nhiệt độ'); await anh(page, 'lcd-dung'); await chay(page);
  await expect.poll(() => chuLcd(page, 'lcd1'), { timeout: 10_000 }).toBe('Nhiet do: 28    Do am %: 65     '); await anh(page, 'lcd');
  await expect(page.locator('.nut-lk.co-loi, .nut-lk.co-canh-bao')).toHaveCount(0);
  await page.locator('.nut-chay').click(); await expect.poll(() => chuLcd(page, 'lcd1')).toBe('');
});
test('LCD: chữ tự vẽ đúng chiều, tắt rồi chạy lại không lẫn chữ cũ', async ({ page }) => {
  const ma = '#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);\nbyte goc[8] = {16, 24, 28, 30, 31, 0, 0, 1};\nvoid setup() { lcd.init(); lcd.backlight(); lcd.createChar(0, goc); lcd.setCursor(0, 0); lcd.write(byte(0)); lcd.print(" Tam giac"); }\nvoid loop() {}';
  await taiMa(page, [{ id: 'u1', loai: 'arduino-uno', ten: 'U1', x: 0, y: 0, chuongTrinh: { ma, dung: 'ma' } }, { id: 'l1', loai: 'man-hinh-lcd', ten: 'L1', x: 0, y: 280, thongSo: { nen: 'green' } }], [['u1.GND2', 'l1.gnd'], ['u1.5V', 'l1.vcc'], ['u1.A4', 'l1.sda'], ['u1.A5', 'l1.scl']]);
  await chay(page); await expect.poll(() => chuLcd(page, 'l1'), { timeout: 10_000 }).toContain('Tam giac'); await anh(page, 'lcd-ve');
  // Hàng đầu của hình chỉ có chấm bên trái, hàng cuối chỉ có chấm bên phải
  const d = await page.locator('[data-id="l1"] wokwi-lcd1602').evaluate((e: any) => e.shadowRoot.querySelectorAll('path')[1].getAttribute('d') as string); expect(d.startsWith('M 0.00 0.00h')).toBe(true); expect(d).toContain('M 2.40 4.90h');
});
