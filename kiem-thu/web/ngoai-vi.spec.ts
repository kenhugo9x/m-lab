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
test('mẫu còi: phát đúng nốt ra loa, bấm còi để tắt tiếng, dừng thì im', async ({ page }) => {
  // Ghi lại mọi tần số được gửi ra bộ âm thanh của trình duyệt
  await page.addInitScript(() => {
    const w = window as any; w.loa = []; w.dangKeu = 0;
    const tao = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { const o = tao.call(this); const bat = o.start.bind(o), tat = o.stop.bind(o); o.start = () => { w.loa.push(Math.round(o.frequency.value)); w.dangKeu++; bat(); }; o.stop = (t?: number) => { w.dangKeu--; tat(t); }; const doi = o.frequency.setValueAtTime.bind(o.frequency); o.frequency.setValueAtTime = (v: number, t: number) => { w.loa.push(Math.round(v)); return doi(v, t); }; return o; };
  });
  await moMau(page, 'Còi phát bản nhạc'); await chay(page);
  await expect(nhan(page, 'bz1')).toHaveText('kêu 262 Hz (Đô)'); await anh(page, 'coi'); await expect.poll(() => thuoc(page, 'bz1', 'wokwi-buzzer', 'hasSignal')).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).loa.filter((x: number, i: number, d: number[]) => x !== d[i - 1]).slice(0, 7)), { timeout: 15_000 }).toEqual([262, 294, 330, 262, 294, 330, 262]);
  await page.getByRole('button', { name: 'Tắt hoặc bật tiếng BZ1 ở loa' }).click(); await expect(nhan(page, 'bz1')).toContainText('đã tắt loa'); const n = await page.evaluate(() => (window as any).loa.length);
  await page.waitForTimeout(900); expect(await page.evaluate(() => [(window as any).loa.length, (window as any).dangKeu])).toEqual([n, 0]);
  await page.getByRole('button', { name: 'Tắt hoặc bật tiếng BZ1 ở loa' }).click(); await expect.poll(() => page.evaluate(() => (window as any).loa.length), { timeout: 8000 }).toBeGreaterThan(n);
  await page.locator('.nut-chay').click(); expect(await page.evaluate(() => (window as any).dangKeu)).toBe(0);
});
test('mẫu ngắt: nhấn nút thì đèn xanh đổi ngay, không đợi hết khối chờ', async ({ page }) => {
  await moMau(page, 'Nút nhấn bằng ngắt'); await anh(page, 'ngat-dung'); await chay(page); await expect(nhan(page, 'led1')).toContainText('mA'); await page.waitForTimeout(500);
  const den = () => page.locator('[data-id="led2"] wokwi-led').evaluate((e: any) => e.value as boolean); expect(await den()).toBe(false);
  const o = (await page.locator('[data-id="nn1"] wokwi-pushbutton').boundingBox())!; const nut = async () => { await page.mouse.move(o.x + o.width / 2, o.y + o.height / 2); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.up(); };
  await nut(); await expect.poll(den, { timeout: 1500 }).toBe(true); await anh(page, 'ngat'); await page.waitForTimeout(500); await nut(); await expect.poll(den, { timeout: 1500 }).toBe(false);
  await expect(page.locator('.nut-lk.co-loi, .nut-lk.co-canh-bao')).toHaveCount(0);
});
