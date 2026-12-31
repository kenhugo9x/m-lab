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
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); await batDau(page); expect((await xem(page)).diem!.map((x) => Math.floor(x + 0.1))).toEqual([26, 108, 325]); await expect(dan(page)).toContainText('đang ở đúng điểm này');
  await cham(page, await goi(page, 'viTriMan', 'HG1')); await expect.poll(async () => (await xem(page)).diem!.slice(0, 2).map(Math.round)).toEqual([144, 109]); await expect(dan(page)).toContainText('Gắp được HG1'); const a = await xem(page); expect(a.diem![2]).toBeGreaterThanOrEqual(25); expect(a.mo).toBeGreaterThan(10); await anh(page, 'cham-hop');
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

const bai = async (p: Page): Promise<any> => { await expect(p.locator('.ten-bai small')).toHaveText('Đã lưu'); return p.evaluate(() => new Promise<any>((ok) => { const r = indexedDB.open('m-lab-robot'); r.onsuccess = () => { const q = r.result.transaction('bai').objectStore('bai').get(localStorage.getItem('m-lab.robot-dang-mo')!); q.onsuccess = () => { r.result.close(); ok(q.result.ban); }; }; })); };
test('đợt 5: xem trước không đổi bài; lưu điểm, thêm vào chuỗi, tải lại rồi chạy lại đúng góc đã lưu', async ({ page }) => {
  test.slow(); await moMau(page, 'Cánh tay gắp đồ'); const cu = await bai(page); await batDau(page); await moBang(page, 'Khớp'); const s = o(page).getByRole('region', { name: 'Đi tới điểm' }); for (const [t, v] of [['X', 140], ['Y', 110], ['Cao', 60]] as const) await nhap(page, t, v); await expect(s).toContainText('Tới được'); expect(await bai(page)).toEqual(cu);
  await s.getByLabel('Tên của điểm').fill('Trên hộp A'); await nut(page, 'Lưu thành tư thế').click(); const b1 = await bai(page); expect(b1.phienBan).toBe(4); expect(b1.dk.tuThe.at(-1)).toMatchObject({ ten: 'Trên hộp A', diem: { p: [140, 110, 60], huong: 'tu-chon' } }); expect(b1.dk.tuThe.slice(0, -1)).toEqual(cu.dk.tuThe); expect(b1.dk.chuoi).toEqual(cu.dk.chuoi); expect(b1.mon).toEqual(cu.mon);
  await nhap(page, 'Cao', 90); await expect(s).toContainText('Tới được'); await s.getByLabel('Tên của điểm').fill('Cao hơn'); await nut(page, 'Thêm vào chuỗi').click(); const b2 = await bai(page); expect(b2.dk.chuoi).toHaveLength(cu.dk.chuoi.length + 1); expect(b2.dk.chuoi.at(-1).tuThe).toBe(b2.dk.tuThe.at(-1).id); await anh(page, 'luu');
  await page.reload(); await page.getByRole('button', { name: 'Robot', exact: true }).click(); await moBang(page, 'Khớp'); await expect(o(page).getByText('Điểm X 140, Y 110, cao 60 mm')).toBeVisible(); await nut(page, 'Tới tư thế Trên hộp A').click(); await expect(page.locator('.thanh-chay')).toContainText('Đã tới tư thế “Trên hộp A”', { timeout: 20000 }); await batDau(page); expect((await xem(page)).diem!.map(Math.round)).toEqual([140, 110, 60]); expect((await bai(page)).dk.tuThe).toEqual(b2.dk.tuThe);
});

test('đợt 5: đổi cỡ cánh tay thì báo điểm cần tính lại, tính lại rồi ghi vào đúng tư thế đó; Hoàn tác được', async ({ page }) => {
  test.slow(); await moMau(page, 'Gắp theo điểm'); await moBang(page, 'Khớp'); await expect(o(page).getByText(/cần tính lại/)).toHaveCount(0); await dongBang(page); const v = await goi(page, 'viTriMan', 'TN1'); await cham(page, v); await expect(page.locator('.thanh-mon b')).toHaveText('TN1'); await moBang(page, 'Thông số'); const dai = o(page).getByLabel('Từ tâm khớp trước tới giữa hốc servo', { exact: true }); await dai.fill('100'); await dai.press('Enter'); await moBang(page, 'Khớp'); await expect(o(page).getByText(/cần tính lại/)).toHaveCount(8); const b = await bai(page);
  await nut(page, 'Tính lại').click(); const s = o(page).getByRole('region', { name: 'Đi tới điểm' }); await expect(s).toContainText('Tới được'); await nut(page, 'Ghi vào tư thế “Trên hộp”').click(); await expect(o(page).getByText(/cần tính lại/)).toHaveCount(7); const c = await bai(page); expect(c.dk.tuThe).toHaveLength(b.dk.tuThe.length); await anh(page, 'tinh-lai'); await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click(); await expect(o(page).getByText(/cần tính lại/)).toHaveCount(8);
});

test('đợt 5: bài mẫu Gắp theo điểm chạy hết chuỗi, hộp sang chỗ mới; chạy được khi mất mạng', async ({ page, context }) => {
  test.slow(); await page.evaluate(() => navigator.serviceWorker.ready.then(() => 0)); await moMau(page, 'Gắp theo điểm'); await context.setOffline(true); await moBang(page, 'Chạy'); await expect(o(page).getByRole('button', { name: 'Bước 2 đi thẳng' })).toHaveAttribute('aria-pressed', 'true'); await nut(page, 'Chạy thử chuỗi').click(); await dongBang(page); await page.waitForTimeout(3300); await anh(page, 'mau-kep'); await expect(page.locator('.thanh-chay')).toContainText('Đã chạy hết chuỗi động tác.', { timeout: 45000 }); await anh(page, 'mau-xong');
  await batDau(page); await cham(page, await goi(page, 'viTriMan', 'HG1')); await expect.poll(async () => (await xem(page)).diem!.slice(0, 2).map((x) => Math.round(x / 5))).toEqual([9, 33]);
});

const thayHop = (p: Page) => p.locator('.ban').evaluate((e) => (e as any).canh.w.get('hop-1').elements.slice(12, 15).map((x: number) => Math.round(x) + 0) as number[]);
test('tự gắp hộp: chạm hộp, Đi tới, Kẹp, chạm chỗ mới, Đi tới, Thả', async ({ page }) => {
  test.slow(); for (const mau of ['Gắp theo điểm', 'Cánh tay gắp đồ']) {
    await moMau(page, mau); await batDau(page); const dau = await thayHop(page); await cham(page, await goi(page, 'viTriMan', 'HG1')); await expect(dan(page)).toContainText('Gắp được HG1'); await anh(page, 'gap-1'); await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('Bấm Kẹp', { timeout: 20000 }); await anh(page, 'gap-2'); await nut(page, 'Kẹp HG1').click(); await expect(dan(page)).toContainText('Đang cầm HG1', { timeout: 10000 }); await anh(page, 'gap-3');
    // Chỗ mới là một điểm trên mặt bàn, cùng tầm với
    const den = mau === 'Gắp theo điểm' ? [45, 167] : [178, 20], m = await page.locator('.ban').evaluate((e, [x, y]) => { const c = (e as any).canh; c.may.updateMatrixWorld(); const v = c.dk.target.clone().set(x, y, 0); return c.raMan(v); }, den); await cham(page, m); await expect(dan(page)).toContainText('Tới được'); await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('Đang cầm HG1', { timeout: 20000 }); await nut(page, 'Thả HG1').click(); await expect(dan(page)).toContainText('Bấm Kẹp', { timeout: 10000 }); await anh(page, 'gap-4');
    const cuoi = await thayHop(page); expect(cuoi).not.toEqual(dau); expect(Math.hypot(cuoi[0] - den[0], cuoi[1] - den[1])).toBeLessThan(6); expect(cuoi[2]).toBe(0); await nut(page, 'Xong').click();
  }
});
test('chạy lại chuỗi lần hai vẫn gắp hộp; bài không có hộp thì nói vì sao tay chỉ quay', async ({ page }) => {
  test.slow(); await moMau(page, 'Gắp theo điểm'); const dau = await thayHop(page); for (const lan of [1, 2]) { await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(page.locator('.thanh-chay').first()).toContainText('Chạy thử động tác'); if (lan === 2) expect(await thayHop(page)).toEqual(dau); await expect(page.locator('.thanh-chay').first()).toContainText('Đã chạy hết chuỗi động tác.', { timeout: 40000 }); await expect(page.locator('.thanh-chay').first()).not.toContainText('chưa'); expect((await thayHop(page)).map((x) => Math.round(x / 4) + 0)).toEqual([11, 42, 0]); } await expect(page.locator('.thanh-chay').first()).toContainText('đã đặt hộp về chỗ cũ');
  await moBang(page, 'Hướng dẫn'); await nut(page, 'Tạo cánh tay 4 khớp').click(); await expect(page.locator('.ten-bai b')).toHaveText('Cánh tay 4 khớp'); await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(page.locator('.thanh-chay').first()).toContainText('Trên bàn chưa có hộp nào để gắp', { timeout: 30000 });
});
test('bài tự tạo: đặt hộp nằm xéo, xoay hộp cho vừa tay rồi gắp', async ({ page }) => {
  test.slow(); await moBang(page, 'Hướng dẫn'); await nut(page, 'Tạo cánh tay 4 khớp').click(); await expect(page.locator('.ten-bai b')).toHaveText('Cánh tay 4 khớp'); if (dt()) await moBang(page, 'Linh kiện'); await page.getByRole('button', { name: /Hộp nhỏ để gắp/ }).first().click(); await dongBang(page); await moBang(page, 'Thông số'); for (const [t, v] of [['X', 60], ['Y', 170]] as const) await nhap(page, t, v); await batDau(page); await cham(page, await goi(page, 'viTriMan', 'HG1')); await expect(dan(page)).toContainText('đang nằm xéo'); await anh(page, 'xeo'); await nut(page, 'Xoay hộp cho vừa tay').click(); await expect(dan(page)).toContainText('Gắp được HG1'); await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('Bấm Kẹp', { timeout: 20000 }); await nut(page, 'Kẹp HG1').click(); await expect(dan(page)).toContainText('Đang cầm HG1', { timeout: 10000 });
});
const choHop = (page: Page) => page.locator('.ban').evaluate((e) => [...(e as any).canh.w.values()].slice(-2).map((m: any) => m.elements.slice(12, 14).map((x: number) => Math.round(x) + 0))) as Promise<number[][]>;
/** Cánh tay 6 khớp và hai hộp lấy liền tay từ thư viện, chờ M-Lab đặt hộp xong. */
const tay6HaiHop = async (page: Page, n = 6) => {
  await moBang(page, 'Hướng dẫn'); await page.getByRole('group', { name: 'Số khớp' }).getByRole('button', { name: String(n) }).click(); await nut(page, `Tạo cánh tay ${n} khớp`).click(); await expect(page.locator('.ten-bai b')).toHaveText(`Cánh tay ${n} khớp`);
  for (let i = 0; i < 2; i++) { if (dt()) await moBang(page, 'Linh kiện'); await page.getByRole('button', { name: /Hộp nhỏ để gắp/ }).first().click(); }
  await expect.poll(async () => { const [a, b] = await choHop(page); return a[0] !== 80 && Math.hypot(a[0] - b[0], a[1] - b[1]) > 25; }, { timeout: 15000 }).toBe(true); await page.waitForTimeout(600);
};
const chiHop = async (page: Page, ten: string) => { await cham(page, await goi(page, 'viTriMan', ten)); await expect(dan(page)).toContainText(`Gắp được ${ten}`, { timeout: 10000 }); };
const toiKep = async (page: Page, ten: string) => { await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('Bấm Kẹp', { timeout: 20000 }); await nut(page, `Kẹp ${ten}`).click(); await expect(dan(page)).toContainText(`Đang cầm ${ten}`, { timeout: 10000 }); };
const tha = async (page: Page, ten: string) => { await nut(page, `Thả ${ten}`).click(); await expect(dan(page)).toContainText('Bấm Kẹp', { timeout: 10000 }); };

test('cánh tay 6 khớp tự tạo: thêm liền hai hộp từ thư viện là gắp được cả hai', async ({ page }) => {
  test.slow(); await tay6HaiHop(page); await dongBang(page); await batDau(page); for (const t of ['HG1', 'HG2']) { await chiHop(page, t); await toiKep(page, t); await tha(page, t); }
});
test('hai hộp nằm sát nhau cạnh đế: chạm chọn được từng hộp, bấm Dời hộp rồi gắp', async ({ page }) => {
  test.slow(); await tay6HaiHop(page); for (const [ten, x] of [['HG1', 80], ['HG2', 110]] as const) { await moBang(page, 'Chạy'); await o(page).locator('.ds-hop').getByRole('button', { name: new RegExp(ten) }).click(); await moBang(page, 'Thông số'); await nhap(page, 'X', x); await nhap(page, 'Y', 0); } await dongBang(page); expect(await choHop(page)).toEqual([[80, 0], [110, 0]]);
  await batDau(page); await cham(page, await goi(page, 'viTriMan', 'HG1')); await expect(dan(page)).toContainText(/HG1 chạm TG1|TG1 chạm HG1/, { timeout: 10000 }); await anh(page, 'doi-1');
  await cham(page, await goi(page, 'viTriMan', 'HG2')); await expect(dan(page)).toContainText('X 110', { timeout: 10000 }); await cham(page, await goi(page, 'viTriMan', 'HG1')); await expect(dan(page)).toContainText('X 80');
  await nut(page, 'Dời HG1 tới chỗ gắp được').click(); await expect(dan(page)).toContainText('Gắp được HG1', { timeout: 15000 }); await anh(page, 'doi-2'); expect((await choHop(page))[1]).toEqual([110, 0]); await toiKep(page, 'HG1'); await tha(page, 'HG1');
});
/** Các bước của chuyến gắp: `luu` là bấm Thêm vào chuỗi ngay trước bước đó. Bấm kiểu nào thì chạy lại cũng phải gắp được. */
const CACH_DAY: [string, string[]][] = [['lưu trước rồi mới đi', ['hop', 'luu', 'di', 'kep', 'luu', 'cho', 'luu', 'di', 'tha', 'luu']], ['đi trước rồi mới lưu', ['hop', 'di', 'luu', 'kep', 'luu', 'cho', 'di', 'luu', 'tha', 'luu']], ['làm hết cả chuyến rồi mới lưu một lần', ['cho', 'di', 'hop', 'di', 'kep', 'cho', 'di', 'tha', 'luu']], ['quên lưu lúc kẹp', ['hop', 'di', 'kep', 'cho', 'luu', 'di', 'tha', 'luu']]];
for (const [kieu, viec] of CACH_DAY) test(`dạy từng điểm trong bài tự tạo, ${kieu}: chạy lại nhiều lần đều gắp được`, async ({ page }) => {
  test.setTimeout(170000); await tay6HaiHop(page); await dongBang(page);
  // Xóa ba bước mẫu có sẵn để chuỗi chỉ còn phần tự dạy
  await moBang(page, 'Chạy'); for (let i = 0; i < 3; i++) await o(page).getByRole('button', { name: /^Xóa bước|^Bỏ bước/ }).first().click(); await dongBang(page); await batDau(page);
  for (const v of viec) {
    if (v === 'hop') await chiHop(page, 'HG1'); else if (v === 'kep') { await nut(page, 'Kẹp HG1').click(); await expect(dan(page)).toContainText('Đang cầm HG1', { timeout: 10000 }); } else if (v === 'tha') await tha(page, 'HG1');
    else if (v === 'cho') { const m = await page.locator('.ban').evaluate((e) => { const c = (e as any).canh; c.may.updateMatrixWorld(); return c.raMan(c.dk.target.clone().set(60, 150, 0)); }); await cham(page, m); await expect(dan(page)).toContainText('Tới được', { timeout: 10000 }); }
    else if (v === 'di') { await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText(/Bấm Kẹp|Đang cầm|đang ở đúng điểm/, { timeout: 25000 }); await expect(nut(page, 'Đi tới')).toBeDisabled(); await expect(dan(page)).not.toContainText('Đang tính'); }
    else { await moBang(page, 'Khớp'); await nut(page, 'Thêm vào chuỗi').click(); await dongBang(page); }
  }
  await nut(page, 'Xong').click(); const cuoi = (await choHop(page))[0], cuTin = page.locator('.thanh-chay').first();
  for (const tra of [false, true, false]) { if (tra) await nut(page, 'Trả về góc đã lưu').click(); await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(cuTin).toContainText('Chạy thử động tác'); await expect(cuTin).toContainText('Đã chạy hết chuỗi động tác.', { timeout: 60000 }); await expect(cuTin).not.toContainText('chưa gắp'); const h = (await choHop(page))[0]; expect(Math.hypot(h[0] - cuoi[0], h[1] - cuoi[1])).toBeLessThan(5); }
});
for (const n of [4, 5]) test(`cánh tay ${n} khớp: dạy một chuyến, ghi góc vào bài, tải lại trang rồi chạy chuỗi vẫn gắp được`, async ({ page }) => {
  test.setTimeout(150000); await tay6HaiHop(page, n); await dongBang(page); await moBang(page, 'Chạy'); for (let i = 0; i < 3; i++) await o(page).getByRole('button', { name: /^Xóa bước|^Bỏ bước/ }).first().click(); await dongBang(page); await batDau(page); await chiHop(page, 'HG1'); await toiKep(page, 'HG1');
  // Tay 4, 5 khớp có chỗ không đặt phẳng được: như người dùng, chạm chỗ khác gần đó tới khi app báo Tới được
  let duoc = false; for (const cho of [[45, 167, 0], [0, 150, 0], [-45, 140, 0], [90, 130, 0], [0, 175, 0], [110, 90, 0], [100, 40, 0], [90, -60, 0], [60, 95, 0], [0, 110, 0], [-60, 95, 0]]) {
    const m = await page.locator('.ban').evaluate((e, cho) => { const c = (e as any).canh; c.may.updateMatrixWorld(); return c.raMan(c.dk.target.clone().set(...cho)); }, cho); await cham(page, m); await expect(dan(page)).toContainText('Độ cao'); await page.waitForTimeout(3000);
    if (/Tới được/.test(await dan(page).innerText())) { duoc = true; break; } console.log(n, cho, (await dan(page).innerText()).replace(/\s+/g, ' '));
  }
  expect(duoc).toBe(true); await nut(page, 'Đi tới').click(); await expect(dan(page)).toContainText('Đang cầm HG1', { timeout: 20000 }); await tha(page, 'HG1');
  await moBang(page, 'Khớp'); await nut(page, 'Thêm vào chuỗi').click(); await dongBang(page); await nut(page, 'Xong').click(); const cuoi = (await choHop(page))[0], tin = page.locator('.thanh-chay').first();
  const chay = async () => { await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(tin).toContainText('Chạy thử động tác'); await expect(tin).toContainText('Đã chạy hết chuỗi động tác.', { timeout: 60000 }); await expect(tin).not.toContainText('chưa gắp'); const h = (await choHop(page))[0]; expect(Math.hypot(h[0] - cuoi[0], h[1] - cuoi[1])).toBeLessThan(5); };
  await nut(page, 'Ghi góc vào bài').click(); await chay(); await chay(); await expect(page.locator('.ten-bai small')).toHaveText('Đã lưu'); await page.reload(); const r = page.getByRole('button', { name: 'Robot', exact: true }); await r.click(); await expect(page.locator('.canh-3d')).toBeVisible(); await page.waitForTimeout(500); await chay(); await chay();
});
