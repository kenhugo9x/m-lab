import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/bai-hoc-${ten}-${test.info().project.name}.png` });
const moBang = async (p: Page, ten: string) => { if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten, exact: true }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); } else if (await p.getByRole('tab', { name: ten, exact: true }).count()) await p.getByRole('tab', { name: ten, exact: true }).click(); };
const dongBang = async (p: Page) => { const n = p.locator('.thanh-duoi [aria-pressed=true]'); if (dt() && (await n.count())) await n.click(); await p.waitForTimeout(150); };
const nut = (p: Page, ten: string) => p.getByRole('button', { name: ten, exact: true }).locator('visible=true').first();
const cham = (p: Page, v: { x: number; y: number }) => (dt() ? p.touchscreen.tap(v.x, v.y) : p.mouse.click(v.x, v.y));
const hoc = (p: Page) => p.locator('.bai-hoc');
const dan = (p: Page) => p.locator('.thanh-diem');
const viTri = (p: Page, id: string): Promise<{ x: number; y: number }> => p.locator('.ban').evaluate((e, i) => (e as any).canh.viTriMan(i), id);

let loi: string[];
test.use({ actionTimeout: 8000 });
test.beforeEach(async ({ page }) => { loi = []; page.on('pageerror', (e) => loi.push(String(e))); page.on('console', (m) => m.type() === 'error' && loi.push(m.text())); await page.goto('./'); });
test.afterEach(() => expect(loi).toEqual([]));

/** Mở từng bài, bấm Bước sau tới hết: hình phải hiện, chữ không tràn ngang. */
async function diHet(p: Page, soBai: number) {
  await expect(hoc(p).locator('.ds-bai-hoc li')).toHaveCount(soBai); await anh(p, `ds-${soBai}`); await hoc(p).getByRole('button', { name: /^Học bài 1:/ }).click();
  for (let b = 1; b <= soBai; b++) for (;;) {
    const so = (await hoc(p).locator('h2 small').innerText()).match(/Bước (\d+) trên (\d+)/)!, h = hoc(p).locator('img');
    if (await h.count()) await expect.poll(() => h.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(300);
    expect(await hoc(p).evaluate((e) => { const c = e.closest('.cuon')!; return c.scrollWidth - c.clientWidth; }), `bài ${b} bước ${so[1]}`).toBeLessThanOrEqual(0);
    expect(await p.evaluate(() => [document.scrollingElement!.scrollTop, document.body.scrollTop, document.querySelector('.ung-dung')!.scrollTop, document.querySelector('header')!.getBoundingClientRect().top]), 'cả trang không được trôi').toEqual([0, 0, 0, 0]);
    if (so[1] !== so[2]) { await nut(p, 'Bước sau').click(); await expect(hoc(p).locator('h2 small')).toHaveText(`Bước ${Number(so[1]) + 1} trên ${so[2]}`); continue; }
    await nut(p, b < soBai ? 'Xong, sang bài sau' : 'Xong bài này').click(); break;
  }
  await expect(hoc(p).locator('.ds-bai-hoc i.xong')).toHaveCount(soBai);
}
test('đi hết mọi bài học robot, hình nào cũng hiện', async ({ page }) => { test.slow(); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await moBang(page, 'Hướng dẫn'); await diHet(page, 10); });
test('đi hết mọi bài học điện tử, hình nào cũng hiện', async ({ page }) => { test.slow(); await moBang(page, 'Trợ lý'); await diHet(page, 6); });

test('đóng bảng hoặc tải lại trang vẫn ở đúng bước đang học, phần cũ của bảng còn nguyên', async ({ page }) => {
  const mo = async () => { await page.getByRole('button', { name: 'Robot', exact: true }).click(); await moBang(page, 'Hướng dẫn'); }; await mo();
  await hoc(page).getByRole('button', { name: /^Học bài 4:/ }).click(); await nut(page, 'Bước sau').click(); await nut(page, 'Bước sau').click(); await expect(hoc(page)).toContainText('Bước 3 trên 16'); await anh(page, 'buoc');
  for (const t of ['Bài 1: Lắp một khớp servo', 'Bài mẫu hoàn chỉnh', 'Tạo cánh tay robot', 'Robot mẫu', 'Cách dùng bàn 3D']) await expect(page.getByRole('heading', { name: t })).toHaveCount(1);
  if (dt()) await dongBang(page); else await moBang(page, 'Khớp'); await moBang(page, 'Hướng dẫn'); await expect(hoc(page)).toContainText('Bước 3 trên 16');
  await page.locator('.cuon:visible').last().evaluate((e) => (e.scrollTop = 900)); if (dt()) await dongBang(page); else await moBang(page, 'Khớp'); await moBang(page, 'Hướng dẫn'); await expect(hoc(page).locator('h2')).toBeInViewport();
  await page.reload(); await mo(); await expect(hoc(page)).toContainText('Bước 3 trên 16');
  await nut(page, 'Xem tất cả bài học').click(); await expect(hoc(page)).toContainText('Đang học bước 3 trên 16');
});

test('làm đúng như bài 3, 4, 5 ghi: dạy 6 điểm, vừa làm vừa mở lại bài học, robot tự gắp được hộp', async ({ page }) => {
  test.slow(); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await moBang(page, 'Hướng dẫn'); await hoc(page).getByRole('button', { name: /^Học bài 4:/ }).click();
  await page.getByRole('group', { name: 'Số khớp' }).getByRole('button', { name: '6' }).click(); await nut(page, 'Tạo cánh tay 6 khớp').click(); await expect(page.locator('.ten-bai b')).toHaveText('Cánh tay 6 khớp');
  await moBang(page, 'Chạy'); for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Bỏ bước 1', exact: true }).click(); await expect(nut(page, 'Chạy thử chuỗi')).toBeDisabled(); await nut(page, 'Hộp 20 g').click(); await expect(page.locator('.thong-bao')).toContainText('Đã đặt HG1', { timeout: 15000 });
  await moBang(page, 'Khớp'); await page.getByLabel('Đế bắt chặt vào bàn').check();
  // Mở lại bài học giữa chừng không làm mất khung chỉ điểm
  const docBai = async () => { await moBang(page, 'Hướng dẫn'); await nut(page, 'Bước sau').click(); await dongBang(page); await expect(dan(page)).toBeVisible(); };
  const luu = async (ten: string) => { if (dt()) await nut(page, 'Chi tiết').click(); else await moBang(page, 'Khớp'); await page.getByLabel('Tên của điểm').fill(ten); await nut(page, 'Thêm vào chuỗi').click(); await expect(page.locator('.thong-bao')).toContainText(`Đã lưu “${ten}” và thêm vào cuối chuỗi`); await dongBang(page); };
  const di = async () => { await dan(page).getByRole('button', { name: 'Đi tới' }).click(); await expect(page.locator('.khan')).toHaveCount(0, { timeout: 20000 }); };
  const cao = async (v: number) => { await page.getByLabel('Độ cao của điểm').fill(String(v)); await expect(dan(page)).toContainText('Tới được'); };
  await nut(page, 'Chỉ điểm trên bàn').click(); await expect(dan(page)).toBeVisible(); await docBai();
  await cham(page, await viTri(page, 'HG1')); await expect(dan(page)).toContainText('Gắp được HG1'); await docBai(); await luu('Tới hộp'); await di();
  await dan(page).getByRole('button', { name: 'Kẹp HG1' }).click(); await expect(dan(page)).toContainText('Đang cầm HG1', { timeout: 10000 }); await luu('Kẹp hộp'); await docBai();
  await cao(80); await luu('Nhấc lên'); await di();
  // Máy tính và điện thoại khác góc nhìn nên đặt điểm bằng số, cùng chỗ với số 150 phía chữ Y
  if (dt()) await page.touchscreen.tap(140, 459); else { await moBang(page, 'Khớp'); for (const [t, v] of [['X', -4], ['Y', 162], ['Cao', 25]] as const) { const x = page.locator('.di-diem').getByLabel(t, { exact: true }); await x.fill(String(v)); await x.press('Enter'); } }
  await expect(dan(page)).toContainText('Tới được'); await luu('Đặt hộp'); await di(); await dan(page).getByRole('button', { name: 'Thả HG1' }).click(); await expect(dan(page).getByRole('button', { name: /^Thả/ })).toHaveCount(0, { timeout: 10000 }); await luu('Thả hộp');
  await cao(90); await luu('Rút tay lên'); await di(); await dan(page).getByRole('button', { name: 'Xong' }).click();
  await moBang(page, 'Chạy'); const ten = await page.locator('.chuoi li select').evaluateAll((e) => e.map((x) => (x as HTMLSelectElement).selectedOptions[0].text)); expect(ten.filter((t) => !t.includes('chặng'))).toEqual(['Tới hộp', 'Kẹp hộp', 'Nhấc lên', 'Đặt hộp', 'Thả hộp', 'Rút tay lên']); console.log(test.info().project.name, ten.join(', '));
  for (let i = 0; i < 2; i++) { await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(page.locator('.thanh-chay').first()).toContainText('Đã chạy hết chuỗi động tác', { timeout: 40000 }); if (!i) await nut(page, 'Trả về góc đã lưu').click(); }
});
