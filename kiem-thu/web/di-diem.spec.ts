import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/4a-${ten}-${test.info().project.name}.png` });
const moBang = async (p: Page, ten: string) => { if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten, exact: true }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); } else await p.getByRole('tab', { name: ten, exact: true }).click(); };
const dongBang = async (p: Page) => { const n = p.locator('.thanh-duoi [aria-pressed=true]'); if (dt() && (await n.count())) await n.click(); await p.waitForTimeout(150); };
const goi = (p: Page, ham: string, ...ds: unknown[]) => p.locator('.ban').evaluate((e, [h, d]) => (e as any).canh[h as string](...(d as unknown[])), [ham, ds] as const);
const xem = (p: Page): Promise<{ mo: number; diem: [number, number, number] | null; duong: number; man: { x: number; y: number }; ten: { x: number; y: number }[] }> => goi(p, 'xemDiem');
const o = (p: Page) => p.locator('section.bang:not(.bang-linh-kien):visible');
const nut = (p: Page, ten: string) => p.getByRole('button', { name: ten, exact: true }).locator('visible=true').first();
const moMau = async (p: Page, ten: string) => { await moBang(p, 'Hướng dẫn'); await p.getByRole('button', { name: `Mở bài mẫu ${ten}` }).click(); await expect(p.locator('.ten-bai b')).toHaveText(ten); };
const cham = (p: Page, v: { x: number; y: number }) => (dt() ? p.touchscreen.tap(v.x, v.y) : p.mouse.click(v.x, v.y));
/** Kéo bằng chuột trên máy tính, bằng ngón tay trên điện thoại giả lập. */
const keo = async (p: Page, a: { x: number; y: number }, b: { x: number; y: number }, giua?: () => Promise<void>) => {
  if (!dt()) { await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 }); await p.mouse.move(b.x, b.y, { steps: 4 }); await giua?.(); await p.mouse.up(); return; }
  const c = await p.context().newCDPSession(p), gui = (type: string, x?: number, y?: number) => c.send('Input.dispatchTouchEvent' as any, { type, touchPoints: x === undefined ? [] : [{ x, y, id: 1 }] }); await gui('touchStart', a.x, a.y); for (let i = 1; i <= 8; i++) await gui('touchMove', a.x + ((b.x - a.x) * i) / 8, a.y + ((b.y - a.y) * i) / 8); await giua?.(); await gui('touchEnd');
};
const nhap = async (p: Page, ten: string, v: number) => { const x = o(p).getByLabel(ten, { exact: true }).first(); await x.fill(String(v)); await x.press('Enter'); };
const dan = (p: Page) => p.locator('.thanh-diem');
const batDau = async (p: Page) => { await moBang(p, 'Khớp'); await nut(p, 'Chỉ điểm trên bàn').click(); await expect(dan(p)).toBeVisible(); };

let loi: string[];
test.use({ actionTimeout: 8000 });
test.beforeEach(async ({ page }) => { loi = []; page.on('pageerror', (e) => loi.push(String(e))); page.on('console', (m) => m.type() === 'error' && loi.push(m.text())); await page.goto('./'); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await expect(page.locator('.canh-3d')).toBeVisible(); });
test.afterEach(() => expect(loi).toEqual([]));

test('đợt 3: chạm hộp là đặt điểm, kéo mũi tên lên cao, xem robot mờ rồi cho robot đi tới', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await batDau(page); expect((await xem(page)).diem!.map(Math.round)).toEqual([26, 108, 325]); await expect(dan(page)).toContainText('đang ở đúng điểm này');
  await cham(page, await goi(page, 'viTriMan', 'HG1')); await expect.poll(async () => (await xem(page)).diem!.slice(0, 2).map(Math.round)).toEqual([144, 109]); await expect(dan(page)).toContainText('Tới được'); const a = await xem(page); expect(a.diem![2]).toBeGreaterThanOrEqual(25); expect(a.mo).toBeGreaterThan(10); await anh(page, 'cham-hop');
  // Kéo mũi tên xanh dương: chỉ độ cao đổi
  await keo(page, a.ten[2], { x: a.ten[2].x, y: a.ten[2].y - 40 }, async () => { await expect(dan(page)).toContainText('Thả tay'); await anh(page, 'dang-keo'); }); const b = await xem(page); expect(b.diem![2]).toBeGreaterThan(a.diem![2] + 20); expect(b.diem!.slice(0, 2)).toEqual(a.diem!.slice(0, 2)); await expect(dan(page)).toContainText('Tới được'); await anh(page, 'xem-truoc');
  await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('đang ở đúng điểm này', { timeout: 20000 }); await expect(dan(page)).toContainText('đang ở đúng điểm này'); expect((await xem(page)).mo).toBe(0); await anh(page, 'toi-noi');
  await nut(page, 'Xong').click(); await expect(dan(page)).toHaveCount(0); expect((await xem(page)).diem).toBeNull(); await expect(page.locator('.giu-goc').first()).toBeVisible();
});

test('đợt 3: chạm mặt bàn, kéo chấm, kéo mũi tên X; xoay góc nhìn không làm đổi điểm', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await batDau(page); const h = await goi(page, 'viTriMan', 'HG1'); await cham(page, { x: h.x - 8, y: h.y + 42 }); await expect.poll(async () => (await xem(page)).diem![2]).toBe(25); const a = await xem(page);
  await keo(page, a.ten[0], { x: a.ten[0].x + (a.ten[0].x - a.man.x) * 0.4, y: a.ten[0].y + (a.ten[0].y - a.man.y) * 0.4 }); const b = await xem(page); expect(b.diem![0]).toBeGreaterThan(a.diem![0] + 8); expect(b.diem!.slice(1)).toEqual(a.diem!.slice(1));
  await keo(page, b.man, { x: b.man.x - 20, y: b.man.y - 14 }); const c = await xem(page); expect(c.diem![2]).toBe(25); expect(Math.hypot(c.diem![0] - b.diem![0], c.diem![1] - b.diem![1])).toBeGreaterThan(8);
  const k = (await page.locator('.canh-3d').boundingBox())!, g0 = await goi(page, 'gocNhin'); await keo(page, { x: k.x + 40, y: k.y + 180 }, { x: k.x + 100, y: k.y + 200 }); expect(await goi(page, 'gocNhin')).not.toEqual(g0); expect((await xem(page)).diem).toEqual(c.diem);
});

test('đợt 3: gõ số, đổi hướng tay; quá xa thì dời về chỗ gần nhất; chạm bàn thì tô đỏ và không cho đi', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await batDau(page); await moBang(page, 'Khớp'); const s = o(page).getByRole('region', { name: 'Đi tới điểm' });
  await nhap(page, 'X', 16); await nhap(page, 'Y', 500); await nhap(page, 'Cao', 100); await expect(s).toContainText(/xa hơn tầm với \d+ mm/); await expect(nut(page, 'Đi tới')).toBeDisabled(); await anh(page, 'qua-xa'); await nut(page, 'Dời về chỗ gần nhất').click(); await expect(s).not.toContainText('xa hơn tầm với'); expect((await xem(page)).diem![1]).toBeLessThan(400);
  await nhap(page, 'X', -88); await nhap(page, 'Y', -55); await nhap(page, 'Cao', 5); await expect(s).toContainText('chạm mặt bàn'); await dongBang(page); await anh(page, 'cham-ban'); await moBang(page, 'Khớp'); await nhap(page, 'Cao', 40); await expect(s).toContainText('Tới được'); await expect(s.locator('.bang-goc tbody tr')).toHaveCount(4); await anh(page, 'bang');
  await nut(page, 'Chúc xuống').click(); await expect(s).toContainText('không chúc xuống được'); await nut(page, 'Tự chọn').click(); await expect(s).toContainText('Tới được'); await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('đang ở đúng điểm này', { timeout: 20000 });
});

test('đợt 3: xe hai bánh không có mục này; robot nhiều khớp dùng được', async ({ page }) => {
  await moMau(page, 'Xe hai bánh'); await moBang(page, 'Khớp'); await expect(page.getByRole('button', { name: 'Chỉ điểm trên bàn' })).toHaveCount(0); await moBang(page, 'Hướng dẫn'); await o(page).getByRole('group', { name: 'Số khớp' }).getByRole('button', { name: '6' }).click(); await nut(page, 'Tạo cánh tay 6 khớp').click(); await expect(page.locator('.ten-bai b')).toHaveText('Cánh tay 6 khớp'); await batDau(page); await moBang(page, 'Khớp'); await nhap(page, 'X', 60); await nhap(page, 'Y', 140); await nhap(page, 'Cao', 150); await nut(page, 'Nằm ngang').click(); await expect(o(page).getByRole('region', { name: 'Đi tới điểm' })).toContainText(/Có \d+ tư thế tới được/); await anh(page, 'sau-khop');
});

test('đợt 4: vẽ trước đường đi; đi thẳng không được thì báo, quay khớp thì tới; đi thẳng gần thì robot chạy tới nơi', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await batDau(page); await moBang(page, 'Khớp'); const s = o(page).getByRole('region', { name: 'Đi tới điểm' }); for (const [t, v] of [['X', -88], ['Y', -55], ['Cao', 40]] as const) await nhap(page, t, v); await expect(s).toContainText('Tới được'); expect((await xem(page)).duong).toBeGreaterThan(10);
  await nut(page, 'Đi thẳng').click(); await expect(s).toContainText('Không đi thẳng hết được'); await expect(nut(page, 'Đi tới')).toBeDisabled(); await nut(page, 'Quay khớp').click(); await expect(s).toContainText('Tới được'); for (const [t, v] of [['X', 140], ['Y', 110], ['Cao', 60]] as const) await nhap(page, t, v); await expect(s).toContainText('Tới được'); await dongBang(page); await anh(page, 'duong-cong'); await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('đang ở đúng điểm này', { timeout: 20000 });
  await moBang(page, 'Khớp'); await nut(page, 'Đi thẳng').click(); await nhap(page, 'Cao', 110); await expect(s).toContainText('Tới được'); await dongBang(page); await anh(page, 'duong-thang'); await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('đang ở đúng điểm này', { timeout: 20000 }); await expect(page.locator('.thanh-chay.loi')).toHaveCount(0);
});
