import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/3c-${ten}-${test.info().project.name}.png` });
const moBang = async (p: Page, ten: string) => {
  if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten, exact: true }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); }
  else if (ten !== 'Linh kiện') await p.getByRole('tab', { name: ten, exact: true }).click();
};
const dongBang = async (p: Page) => { const n = p.locator('.thanh-duoi [aria-pressed=true]'); if (dt() && (await n.count())) await n.click(); };
const goi = (p: Page, ham: string, ...ds: unknown[]) => p.locator('.ban').evaluate((e, [h, d]) => (e as any).canh[h as string](...(d as unknown[])), [ham, ds] as const);
const chonMon = async (p: Page, ten: string) => { await dongBang(p); await p.waitForTimeout(150); const v = await goi(p, 'viTriMan', ten); await (dt() ? p.touchscreen.tap(v.x, v.y) : p.mouse.click(v.x, v.y)); await expect(p.locator('.thanh-mon b')).toHaveText(ten); };
const bai = async (p: Page): Promise<any> => { await expect(p.locator('.ten-bai small')).toHaveText('Đã lưu'); return p.evaluate(() => new Promise<any>((ok) => { const r = indexedDB.open('m-lab-robot'); r.onsuccess = () => { const q = r.result.transaction('bai').objectStore('bai').get(localStorage.getItem('m-lab.robot-dang-mo')!); q.onsuccess = () => { r.result.close(); ok(q.result.ban); }; }; })); };
const o = (p: Page) => p.locator('section.bang:not(.bang-linh-kien):visible');
const nut = (p: Page, ten: string) => p.getByRole('button', { name: ten, exact: true }).locator('visible=true').first();
const moMau = async (p: Page, ten: string) => { await moBang(p, 'Hướng dẫn'); await p.getByRole('button', { name: `Mở bài mẫu ${ten}` }).click(); await expect(p.locator('.ten-bai b')).toHaveText(ten); };
const nhap = async (p: Page, ten: string, v: string) => { const x = o(p).getByLabel(ten, { exact: true }).first(); await x.fill(v); await x.press('Enter'); await x.blur(); };
const taiMax = (p: Page) => o(p).locator('.tai[data-tai]').evaluateAll((ds) => Math.max(...ds.map((d) => Number((d as HTMLElement).dataset.tai))));
const thanhChay = (p: Page) => p.locator('.thanh-chay');

let loi: string[];
test.use({ actionTimeout: 8000 });
test.beforeEach(async ({ page }) => { loi = []; page.on('pageerror', (e) => loi.push(String(e))); page.on('console', (m) => m.type() === 'error' && loi.push(m.text())); await page.goto('./'); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await expect(page.locator('.canh-3d')).toBeVisible(); });
test.afterEach(() => expect(loi).toEqual([]));

test('đợt 1: khối lượng có nguồn; đổi vật liệu, khối lượng riêng, cân lại thì tổng đổi theo; tải lại vẫn còn', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await chonMon(page, 'SV2'); await moBang(page, 'Thông số'); const k = o(page).getByLabel('Khối lượng', { exact: true }); await expect(k).toContainText('55 g'); await k.getByText(/Phiếu số liệu/).click(); await expect(k).toContainText('Mô-men tối đa ở 4,8 V'); await expect(k).toContainText('tra ngày 31/12/2026'); await anh(page, 'nang-servo');
  await moBang(page, 'Khớp'); const tong = async () => Number(await o(page).locator('[data-tong]').getAttribute('data-tong')), cu = await tong(); await chonMon(page, 'TN2'); await moBang(page, 'Thông số'); await expect(k).toContainText('ƯỚC LƯỢNG – CẦN CÂN THỰC TẾ'); await k.getByRole('combobox').selectOption('nhom'); await moBang(page, 'Khớp'); const nhom = await tong(); expect(nhom).toBeGreaterThan(cu + 3);
  await moBang(page, 'Thông số'); await nhap(page, 'Khối lượng cân được', '40'); await expect(k.locator('.so-nang')).toContainText('40 g'); await expect(k).not.toContainText('ƯỚC LƯỢNG'); expect((await bai(page)).mon.find((m: any) => m.ten === 'TN2')).toMatchObject({ nang: 40, vl: 'nhom' }); await page.reload(); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await moBang(page, 'Khớp'); await expect.poll(tong).toBeGreaterThan(nhom);
});

test('đợt 2: thanh tải đổi theo số gam của hộp; tìm tư thế nặng nhất; điện áp thiếu số liệu thì nói thiếu', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await moBang(page, 'Khớp'); await expect(o(page).locator('.tai[data-tai]')).toHaveCount(4); await nut(page, 'Tìm tư thế nặng nhất').click(); await expect(o(page).locator('.tai.ket')).toContainText(/Khuỷu: 28%/); await anh(page, 'nang-nhat'); expect(await taiMax(page)).toBe(28); await nut(page, 'Trả về góc đã lưu').click(); expect(await taiMax(page)).toBeLessThan(5);
  await nhap(page, 'Điện áp cấp cho servo', '4'); await expect(o(page).locator('.tai.thieu').first()).toContainText('thiếu số liệu'); await nut(page, 'Kết luận trước khi mua').click(); await expect(page.getByRole('dialog')).toContainText('Chưa đủ số liệu để kết luận.');
});

test('đợt 2 và 6: bài làm sai dừng giữa chừng, báo servo không đủ sức, có cách sửa; bài không đổi', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay quá dài'); const cu = await bai(page); await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(thanhChay(page)).toContainText('SERVO KHÔNG ĐỦ SỨC GIỮ TẢI – CẦN THAY SERVO KHỎE HƠN HOẶC GIẢM TẢI', { timeout: 20000 }); await expect(thanhChay(page)).toContainText('Khuỷu'); await dongBang(page); await anh(page, 'qua-tai'); expect(await bai(page)).toEqual(cu);
  await moBang(page, 'Khớp'); await nut(page, 'Kết luận trước khi mua').click(); const d = page.getByRole('dialog'); await expect(d).toContainText('Chưa nên mua'); await expect(d.getByLabel('Servo nào quá tải?')).toContainText('THIẾU SỨC'); await expect(d.getByLabel('Nên thay servo nào?')).toContainText('MG90S'); await anh(page, 'ket-luan-sai'); await nut(page, 'Quay lại robot').click(); await expect(d).toHaveCount(0);
});

test('đợt 3: robot dễ đổ thì báo trên bàn; bắt chặt đế thì hết báo; tắt hình trọng tâm được', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay quá dài'); await moBang(page, 'Khớp'); await nut(page, 'Tới tư thế Với tới').click(); await expect(page.locator('.bao-suc')).toContainText('Dễ đổ về phía', { timeout: 15000 }); await dongBang(page); await anh(page, 'do'); await moBang(page, 'Khớp'); await o(page).getByLabel('Đế bắt chặt vào bàn').check(); await expect(page.getByText(/Dễ đổ về phía/)).toHaveCount(0); expect((await bai(page)).dk.batChat).toBe(true); await o(page).getByLabel('Vẽ trọng tâm và vùng chân đế trên bàn').uncheck(); await page.waitForTimeout(200); await dongBang(page); await anh(page, 'tat-dau');
});

test('đợt 4: hộp 20, 50, 100 g; chạy chuỗi thì hộp được gắp rồi nằm trên bàn', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await moBang(page, 'Chạy'); const h = page.getByLabel('Hộp để gắp', { exact: true }); await expect(h.locator('.ds-hop li')).toHaveCount(3); await h.getByRole('button', { name: 'Hộp 50 g' }).click(); await expect(h.locator('.ds-hop li')).toHaveCount(4); expect((await bai(page)).mon.find((m: any) => m.ten === 'HG4').nang).toBe(50); await page.getByRole('button', { name: 'Hoàn tác' }).first().click(); await page.waitForTimeout(100); if ((await h.locator('.ds-hop li').count()) === 4) await page.getByRole('button', { name: 'Hoàn tác' }).first().click(); await expect(h.locator('.ds-hop li')).toHaveCount(3);
  await nut(page, 'Chạy thử chuỗi').click(); await expect(thanhChay(page)).toContainText('Đã chạy hết chuỗi', { timeout: 30000 }); await moBang(page, 'Chạy'); await expect(h).toContainText('Chưa giữ hộp nào'); await dongBang(page); await anh(page, 'tha-hop'); await moBang(page, 'Chạy'); await expect(nut(page, 'Đặt hộp về chỗ cũ')).toBeEnabled();
});

test('đợt 5: xe tiến, rẽ, dừng, về chỗ cũ; số liệu xe; mép bàn; bài không đổi', async ({ page }) => {
  test.slow(); await moMau(page, 'Xe hai bánh'); const cu = await bai(page); await moBang(page, 'Chạy'); const xe = page.getByRole('group', { name: 'Cả xe' }), so = o(page).getByLabel('Số liệu xe'), di = async () => Number(await o(page).locator('[data-xe]').getAttribute('data-xe')); await expect(so).toContainText('95 mm');
  await xe.getByRole('button', { name: 'Tiến' }).click(); await expect(so).toContainText('0,486 m/s'); await moBang(page, 'Chạy'); await expect.poll(di).toBeGreaterThan(200); await xe.getByRole('button', { name: 'Dừng xe' }).click(); await expect(so).toContainText('0 m/s'); const a = await di(); await page.waitForTimeout(300); expect(await di()).toBe(a); await expect(so).not.toContainText('X 0,');
  await xe.getByRole('button', { name: 'Rẽ trái' }).click(); await expect(thanhChay(page)).toContainText('rẽ trái'); await expect(o(page).locator('[data-xe]')).toContainText('sang trái'); await xe.getByRole('button', { name: 'Rẽ phải' }).click(); await expect(thanhChay(page)).toContainText('rẽ phải'); await dongBang(page); await anh(page, 'xe-re'); await nut(page, 'Dừng khẩn cấp').click(); await moBang(page, 'Chạy'); await nut(page, 'Đặt xe về chỗ cũ').click(); expect(await di()).toBe(0);
  await xe.getByRole('button', { name: 'Tiến' }).click(); await expect(thanhChay(page)).toContainText('mép bàn', { timeout: 30000 }); await dongBang(page); await anh(page, 'mep-ban'); const cho = await goi(page, 'viTriMan', 'DC1') as { x: number; y: number }, khung = (await page.locator('.ban').boundingBox())!; expect(cho.x).toBeGreaterThan(khung.x); expect(cho.x).toBeLessThan(khung.x + khung.width); expect(await bai(page)).toEqual(cu);
});

test('đợt 5: sửa bánh to gấp đôi và tỉ số hộp số thì tốc độ đổi theo', async ({ page }) => {
  await moMau(page, 'Xe hai bánh'); await moBang(page, 'Chạy'); await o(page).getByText('Chỉnh bánh và động cơ').click(); await nhap(page, 'Tỉ số hộp số', '151,62'); await expect(o(page).getByLabel('Số vòng không tải').first()).toHaveValue('145'); expect((await bai(page)).mon.filter((m: any) => m.loai === 'dong-co-n20').map((m: any) => m.kt.rpm).sort()).toEqual([145, 290]);
});

test('đợt 6: trang kết luận trả lời đủ câu, có bảng tải và phiếu số liệu, vừa bề ngang; mất mạng vẫn mở được', async ({ browser, baseURL }) => {
  test.slow(); const c = await browser.newContext(test.info().project.use), page = await c.newPage(); await page.goto(baseURL!); await page.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await page.waitForFunction(async () => (await caches.keys()).length > 0 && !!navigator.serviceWorker.controller, null, { timeout: 40000 }).catch(() => {}); await page.reload(); await c.setOffline(true); await page.reload(); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await moMau(page, 'Cánh tay gắp đồ'); await moBang(page, 'Khớp'); await nut(page, 'Kết luận trước khi mua').click(); const d = page.getByRole('dialog');
  await expect(d.getByRole('heading', { level: 1 })).toHaveText('KẾT LUẬN TRƯỚC KHI MUA LINH KIỆN'); for (const h of ['Servo nào đủ sức?', 'Servo nào quá tải?', 'Nên thay servo nào?', 'Vật gắp tối đa theo cấu hình hiện tại là bao nhiêu?', 'Robot có nguy cơ bị đổ không?', 'Đế có đủ ổn định không?', 'Thông số nào là số liệu của hãng?', 'Thông số nào chỉ là ước lượng?', 'Cảnh báo và khuyến nghị', 'Bảng tải trọng servo', 'Phiếu số liệu']) await expect(d.getByLabel(h, { exact: true })).toHaveCount(1);
  await expect(d.getByLabel('Bảng tải trọng servo')).toContainText('118%'); expect(await d.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0); await d.press('Escape'); await expect(d).toHaveCount(0);
  await moMau(page, 'Xe hai bánh'); await moBang(page, 'Khớp'); await nut(page, 'Kết luận trước khi mua').click(); await expect(d.getByLabel('Xe có thể đi được bao xa?')).toContainText('0,49 m/s'); await expect(d.getByLabel('Xe có nguy cơ vượt mép bàn không?')).toContainText('mép bàn'); await c.close();
});
