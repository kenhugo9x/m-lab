import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/h-${ten}-${test.info().project.name}.png` });
const bang = async (p: Page, ten: string) => { if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); } else if (ten !== 'Kết quả') await p.getByRole('tab', { name: ten }).click(); };
const chay = async (p: Page) => { await p.getByRole('button', { name: 'Chạy', exact: true }).click(); await expect(p.locator('.nut-chay')).toHaveText('Dừng'); if (dt()) await p.locator('.tom-tat').click(); };
const moMau = async (p: Page, ten: string) => { await p.goto('./'); await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible(); await bang(p, 'Trợ lý'); await p.getByRole('button', { name: `Mở Mẫu: ${ten}` }).click(); await p.waitForTimeout(400); };
const den = (p: Page) => p.locator('[data-id="led1"] wokwi-led').evaluate((e: any) => e.value);
const web = (p: Page) => p.frameLocator('iframe[title="Trang web của ESP32"]');
const moMa = async (p: Page, ma: string) => {
  await p.goto('./'); await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible();
  await p.locator('input[type=file][accept*="json"], .bang-bai input[type=file]').first().setInputFiles({ name: 't.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ungDung: 'M-Lab', phienBan: 3, ten: 'Thử', day: [], linhKien: [{ id: 'u1', loai: 'esp32', ten: 'U1', x: 0, y: 0, xoay: 0, thongSo: {}, chuongTrinh: { ma, dung: 'ma' } }] })) });
  await expect(p.locator('.react-flow__node')).toHaveCount(1);
};
let loi: string[];
test.beforeEach(({ page }) => { loi = []; page.on('pageerror', (e) => loi.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') loi.push(m.text()); }); });
test.afterEach(() => expect(loi).toEqual([]));

test('mẫu WiFi: điện thoại ảo mở trang, bấm nút thì đèn sáng', async ({ page }) => {
  await moMau(page, 'Bật đèn bằng điện thoại qua WiFi'); await chay(page);
  await page.getByRole('button', { name: 'U1: 192.168.1.50' }).click({ timeout: 15_000 });
  await expect(web(page).locator('#s0')).toHaveText('28.00', { timeout: 10_000 });
  await web(page).getByRole('button', { name: 'Bật đèn' }).click(); await expect.poll(() => den(page)).toBe(true); await anh(page, 'wifi');
  await web(page).getByRole('button', { name: 'Tắt đèn' }).click(); await expect.poll(() => den(page)).toBe(false);
});
test('ESP32 tự phát WiFi: hỏi mật khẩu; liên kết, biểu mẫu, location.href đều đi trong mạng ảo', async ({ page }) => {
  await moMa(page, `#include <WiFi.h>
#include <WebServer.h>
WebServer server(80);
void setup() { WiFi.softAP("Xe cua toi", "matkhau1");
  server.on("/", []() { server.send(200, "text/html; charset=utf-8", "<a href='/a'>Sang A</a><form action='/b' method='POST'><input name='ten' value='x'><button>Gửi đi</button></form><button onclick=\\"location.href='/c?n=7'\\">Đi C</button>"); });
  server.on("/a", []() { server.send(200, "text/html", "<p>trang A</p><a href='/'>ve</a>"); });
  server.on("/b", HTTP_POST, []() { server.send(200, "text/html", "<p>nhan " + server.arg("ten") + "</p><a href='/'>ve</a>"); });
  server.on("/c", []() { server.send(200, "text/plain", "C" + server.arg("n")); });
  server.begin(); }
void loop() { server.handleClient(); }`);
  await chay(page);
  const mang = page.locator('.dien-thoai select'); await expect(mang.locator('option')).toHaveCount(2);
  await mang.selectOption({ index: 1 }); await page.getByLabel('Mật khẩu của Xe cua toi').fill('sai'); await page.getByRole('button', { name: 'Nối', exact: true }).click(); await expect(page.locator('.trang-web')).toContainText('Sai mật khẩu');
  await mang.selectOption({ index: 1 }); await page.getByLabel('Mật khẩu của Xe cua toi').fill('matkhau1'); await page.getByRole('button', { name: 'Nối', exact: true }).click();
  await page.getByRole('button', { name: 'U1: 192.168.4.1' }).click(); await web(page).getByText('Sang A').click(); await expect(web(page).getByText('trang A')).toBeVisible(); await web(page).getByText('ve').click();
  await web(page).locator('input').fill('abc'); await web(page).getByText('Gửi đi').click(); await expect(web(page).getByText('nhan abc')).toBeVisible(); await web(page).getByText('ve').click();
  await web(page).getByText('Đi C').click(); await expect(page.locator('.trang-web pre')).toHaveText('C7');
});
test('Bluetooth: kết nối, gửi chữ thì đèn sáng và nhận trả lời', async ({ page }) => {
  await moMau(page, 'Điều khiển đèn qua Bluetooth'); await chay(page);
  await page.getByRole('button', { name: 'Kết nối' }).click(); await page.getByLabel('Chữ gửi tới Den cua toi').fill('bat'); await page.getByRole('button', { name: 'Gửi đi' }).click();
  await expect(page.locator('.bt ol')).toContainText('Đã bật đèn'); await expect.poll(() => den(page)).toBe(true); await anh(page, 'bt');
});
