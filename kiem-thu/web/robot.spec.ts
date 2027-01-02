import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const cham = (p: Page, x: number, y: number) => (dt() ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
const moBang = async (p: Page, ten: string) => {
  if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); }
  else if (ten === 'Bài làm') await p.locator('.ten-bai').click(); else if (ten !== 'Linh kiện') await p.getByRole('tab', { name: ten }).click();
};
const dongBang = async (p: Page) => { const n = p.locator('.thanh-duoi [aria-pressed=true]'); if (!dt()) return; /* Bảng có thể tự đóng đúng lúc định bấm */ if (await n.count()) await n.click({ timeout: 1500 }).catch(() => {}); await expect(n).toHaveCount(0); };
const moPhong = async (p: Page) => { await p.getByRole('button', { name: 'Robot', exact: true }).click(); await expect(p.locator('.canh-3d')).toBeVisible(); };
const them = async (p: Page, loai: string) => { await moBang(p, 'Linh kiện'); await p.locator(`[data-loai="${loai}"]`).click(); await p.waitForTimeout(150); };
/** Đọc thẳng bàn 3D: chỗ của món trên màn hình, góc nhìn, số lần vẽ. */
const goi = (p: Page, ham: string, ...ds: unknown[]) => p.locator('.ban').evaluate((e, [h, d]) => (e as any).canh[h as string](...(d as unknown[])), [ham, ds] as const);
const viTri = (p: Page, ten: string, diem?: string): Promise<{ x: number; y: number }> => goi(p, 'viTriMan', ten, ...(diem ? [diem] : []));
const chonMon = async (p: Page, ten: string, diem?: string) => { await dongBang(p); await p.waitForTimeout(120); const v = await viTri(p, ten, diem); await cham(p, v.x, v.y); await expect(p.locator('.thanh-mon b')).toHaveText(ten); };
const daLuu = (p: Page) => expect(p.locator('.ten-bai small')).toHaveText('Đã lưu');
/** Bài đang mở, đọc từ kho lưu của máy. */
const bai = async (p: Page): Promise<any[]> => { await daLuu(p); return p.evaluate(() => new Promise<any>((ok) => { const r = indexedDB.open('m-lab-robot'); r.onsuccess = () => { const q = r.result.transaction('bai').objectStore('bai').get(localStorage.getItem('m-lab.robot-dang-mo')!); q.onsuccess = () => { r.result.close(); ok(q.result.ban.mon); }; }; })); };
const mon = async (p: Page, ten: string) => (await bai(p)).find((m) => m.ten === ten);
const vuot = async (p: Page, tu: { x: number; y: number }, den: { x: number; y: number }, tha = true) => {
  if (!dt()) { await p.mouse.move(tu.x, tu.y); await p.mouse.down(); await p.mouse.move((tu.x + den.x) / 2, (tu.y + den.y) / 2, { steps: 5 }); await p.mouse.move(den.x, den.y, { steps: 5 }); if (tha) await p.mouse.up(); return () => p.mouse.up(); }
  const c = await p.context().newCDPSession(p), g = (type: 'touchStart' | 'touchMove' | 'touchEnd', x?: number, y?: number) => c.send('Input.dispatchTouchEvent', { type, touchPoints: x === undefined ? [] : [{ x, y: y! }] });
  await g('touchStart', tu.x, tu.y); for (let i = 1; i <= 10; i++) await g('touchMove', tu.x + ((den.x - tu.x) * i) / 10, tu.y + ((den.y - tu.y) * i) / 10); if (tha) await g('touchEnd'); return () => g('touchEnd');
};
/** Lắp qua danh sách: chọn món, bấm Lắp, chọn điểm của món, chọn chỗ lắp. */
const lap = async (p: Page, ten: string, diem: string, cho: string) => {
  await chonMon(p, ten); await p.locator('.thanh-mon').getByRole('button', { name: 'Lắp' }).click();
  await p.getByLabel('Chọn điểm nối').selectOption({ label: diem }); await p.getByLabel('Chọn chỗ lắp').selectOption({ label: cho });
};
const keoThanh = (p: Page, nhan: string, v: number) => p.locator('section:visible').getByRole('slider', { name: new RegExp(nhan) }).first().fill(String(v));

/** Kéo khớp chỉ là thử, bấm nút này mới ghi vào bài. */
const ghiGoc = (p: Page) => p.getByRole('button', { name: 'Ghi góc vào bài' }).locator('visible=true').first().click();

let loi: string[];
test.use({ actionTimeout: 6000 });
test.beforeEach(async ({ page }) => {
  loi = []; page.on('pageerror', (e) => loi.push(String(e))); page.on('console', (m) => m.type() === 'error' && loi.push(m.text()));
  await page.goto('./'); await moPhong(page);
});
test.afterEach(() => expect(loi).toEqual([]));

test('bàn 3D: xoay, phóng, dời, đặt lại góc nhìn; đứng yên thì không vẽ', async ({ page }) => {
  await expect(page.getByText('Bàn robot đang trống')).toBeVisible();
  const goc = await goi(page, 'gocNhin'), k = (await page.locator('.canh-3d').boundingBox())!, g = { x: k.x + k.width / 2, y: k.y + k.height * 0.6 };
  await vuot(page, g, { x: g.x + 90, y: g.y + 30 });
  const xoay = await goi(page, 'gocNhin'); expect(xoay.may).not.toEqual(goc.may); expect(xoay.tam).toEqual(goc.tam);
  const xa = (v: any) => Math.hypot(...v.may.map((x: number, i: number) => x - v.tam[i]));
  await page.getByLabel('Phóng to').click(); const gan = await goi(page, 'gocNhin'); expect(xa(gan)).toBeLessThan(xa(xoay) * 0.9); await page.getByLabel('Thu nhỏ').click();
  if (dt()) {
    const c = await page.context().newCDPSession(page), hai = (type: 'touchStart' | 'touchMove', a: number, b: number) => c.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x: g.x - a + b, y: g.y, id: 0 }, { x: g.x + a + b, y: g.y, id: 1 }] });
    const t = await goi(page, 'gocNhin'); await hai('touchStart', 40, 0); for (let i = 1; i < 9; i++) await hai('touchMove', 40 + i * 8, 0); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); expect(xa(await goi(page, 'gocNhin'))).toBeLessThan(xa(t) * 0.8);
    const u = await goi(page, 'gocNhin'); await hai('touchStart', 40, 0); for (let i = 1; i < 9; i++) await hai('touchMove', 40, i * 6); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); expect((await goi(page, 'gocNhin')).tam).not.toEqual(u.tam);
  } else {
    const t = await goi(page, 'gocNhin'); await page.mouse.move(g.x, g.y); await page.mouse.wheel(0, -400); await expect.poll(async () => xa(await goi(page, 'gocNhin'))).toBeLessThan(xa(t) * 0.95);
    const u = await goi(page, 'gocNhin'); await page.mouse.down({ button: 'right' }); await page.mouse.move(g.x + 60, g.y, { steps: 4 }); await page.mouse.up({ button: 'right' }); expect((await goi(page, 'gocNhin')).tam).not.toEqual(u.tam);
  }
  for (const [ten, i, dau] of [['trước', 1, -1], ['phải', 0, 1], ['trên', 2, 1]] as const) { await page.getByLabel(`Nhìn từ ${ten}`).click(); const v = await goi(page, 'gocNhin'); expect((v.may[i] - v.tam[i]) * dau).toBeCloseTo(xa(v), 0); }
  await page.getByLabel('Đặt lại góc nhìn').click(); const lai = await goi(page, 'gocNhin'); lai.may.forEach((x: number, i: number) => expect(x).toBeCloseTo(goc.may[i], 1));
  await page.waitForTimeout(300); const ve = (await goi(page, 'thongKe')).lanVe; await page.waitForTimeout(700); expect((await goi(page, 'thongKe')).lanVe).toBe(ve);
});

test('đặt, kéo, xoay, nhân đôi, xóa, hoàn tác, làm lại; tải lại trang vẫn còn', async ({ page }) => {
  await them(page, 'servo-sg90'); await expect(page.locator('.thong-bao')).toContainText('Đã đặt Servo SG90');
  await chonMon(page, 'SV1'); const v = await viTri(page, 'SV1'), truoc = (await mon(page, 'SV1')).p;
  await vuot(page, v, { x: v.x + 60, y: v.y + 25 }); const sau = (await mon(page, 'SV1')).p; expect(Math.hypot(sau[0] - truoc[0], sau[1] - truoc[1])).toBeGreaterThan(5); expect(sau[2]).toBe(truoc[2]);
  await page.getByLabel('Hoàn tác').click(); expect((await mon(page, 'SV1')).p).toEqual(truoc); await page.getByLabel('Làm lại').click(); expect((await mon(page, 'SV1')).p).toEqual(sau);
  await page.locator('.ban').getByLabel('Xoay', { exact: true }).click(); expect((await mon(page, 'SV1')).q[2]).toBeCloseTo(0.7071, 3);
  await page.getByLabel('Nhân đôi').click(); expect((await bai(page)).length).toBe(2); await page.locator('.ban').getByLabel('Xóa', { exact: true }).click(); expect((await bai(page)).length).toBe(1);
  await page.getByLabel('Hoàn tác').click(); expect((await bai(page)).map((m) => m.ten)).toEqual(['SV1', 'SV2']);
  const cu = await bai(page); await page.reload(); await moPhong(page); expect(await bai(page)).toEqual(cu); await expect(page.getByText('Bàn robot đang trống')).toHaveCount(0);
});

test('chọn nhiều rồi kéo: cả hai món cùng dời', async ({ page }) => {
  await them(page, 'servo-sg90'); await them(page, 'servo-mg996r'); await chonMon(page, 'SV1');
  await page.getByLabel('Chọn nhiều').click(); const b = await viTri(page, 'SV2'); await cham(page, b.x, b.y); await expect(page.locator('.thanh-mon b')).toHaveText('2 món');
  const [a0, b0] = (await bai(page)).map((m) => m.p), v = await viTri(page, 'SV1'); await vuot(page, v, { x: v.x - 40, y: v.y + 30 });
  const [a1, b1] = (await bai(page)).map((m) => m.p); expect(a1).not.toEqual(a0); expect([a1[0] - a0[0], a1[1] - a0[1]]).toEqual([b1[0] - b0[0], b1[1] - b0[1]]);
  await page.getByLabel('Hoàn tác').click(); expect((await bai(page)).map((m) => m.p)).toEqual([a0, b0]);
});

test('kéo món từ thư viện thả lên bàn', async ({ page }) => {
  await moBang(page, 'Linh kiện'); const n = page.locator('[data-loai="servo-mg90s"]'); await n.scrollIntoViewIfNeeded(); const r = (await n.boundingBox())!, k = (await page.locator('.canh-3d').boundingBox())!, den = { x: k.x + k.width / 2, y: k.y + k.height * 0.6 }, tu = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  if (dt()) { const c = await page.context().newCDPSession(page); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tu] }); await page.waitForTimeout(400); for (let i = 1; i <= 8; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tu.x + ((den.x - tu.x) * i) / 8, y: tu.y + ((den.y - tu.y) * i) / 8 }] }); await expect(page.locator('.bong-keo')).toBeVisible(); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else await vuot(page, tu, den);
  expect((await bai(page)).map((m) => m.loai)).toEqual(['servo-mg90s']);
});

test('bài 1: lắp giá, servo, cánh rồi quay khớp; tháo ra; lưu lại', async ({ page }) => {
  test.slow();
  await them(page, 'gia-dung-nho'); await them(page, 'servo-sg90'); await them(page, 'canh-servo-nho');
  await lap(page, 'SV1', 'Hai tai bắt vít, mặt dưới', 'GD1: Chỗ lắp servo, mặt trên'); await expect(page.locator('.thong-bao')).toContainText('Đã gắn SV1 vào GD1');
  // Lắp cánh bằng cách chạm thẳng vào chấm trên bàn
  await page.getByLabel('Xem toàn bộ').click(); await chonMon(page, 'CS1'); await page.locator('.thanh-mon').getByRole('button', { name: 'Lắp' }).click(); await page.getByLabel('Chọn điểm nối').selectOption({ label: 'Lỗ răng gắn vào trục servo' });
  const c = await viTri(page, 'SV1', 'truc'); await cham(page, c.x, c.y); await expect(page.locator('.thong-bao')).toContainText('Đã gắn CS1 vào SV1');
  await moBang(page, 'Khớp'); await keoThanh(page, 'CS1 quay trên SV1', 150); expect((await mon(page, 'CS1')).gan.khop.gt).toBe(90); await ghiGoc(page); expect((await mon(page, 'CS1')).gan.khop).toEqual({ kieu: 'xoay', gt: 150, min: 0, max: 180 });
  await moBang(page, 'Hướng dẫn'); await expect(page.getByText('Xong khớp đầu tiên!')).toBeVisible(); await dongBang(page);
  await page.screenshot({ path: `test-results/robot-bai1-${test.info().project.name}.png` });
  // Giới hạn khớp
  await chonMon(page, 'CS1'); await moBang(page, 'Thông số'); const o = page.locator('.cho-gan').getByLabel('Lớn nhất'); await o.fill('120'); await o.press('Enter'); expect((await mon(page, 'CS1')).gan.khop).toEqual({ kieu: 'xoay', gt: 120, min: 0, max: 120 }); await o.fill('200'); await expect(page.locator('.cho-gan')).toContainText('Nhập từ 0 đến 180'); await o.fill('120'); await o.press('Enter');
  const cu = await bai(page); await page.reload(); await moPhong(page); expect(await bai(page)).toEqual(cu);
  await chonMon(page, 'SV1'); await page.locator('.thanh-mon').getByRole('button', { name: 'Tháo' }).click(); const sau = await bai(page); expect(sau.find((m) => m.ten === 'SV1').gan).toBeUndefined(); expect(sau.find((m) => m.ten === 'CS1').gan).toBeTruthy();
});

/** Giá, servo đã lắp, cánh còn rời trên bàn: đúng lúc người mới bắt đầu gắn cánh. */
const sanCanh = async (p: Page) => { await them(p, 'gia-dung-nho'); await them(p, 'servo-sg90'); await lap(p, 'SV1', 'Hai tai bắt vít, mặt dưới', 'GD1: Chỗ lắp servo, mặt trên'); await them(p, 'canh-servo-nho'); await p.waitForTimeout(300); };
const quayThu = async (p: Page) => {
  const g = (await mon(p, 'CS1')).gan, sv = await mon(p, 'SV1'); expect([g.cha, g.diemCon, g.diemCha, g.khop.kieu]).toEqual([sv.id, 'rang', 'truc', 'xoay']);
  await moBang(p, 'Khớp'); const a = await viTri(p, 'CS1', 'l2t'); await keoThanh(p, 'CS1 quay trên SV1', 150); await p.waitForTimeout(150); const b = await viTri(p, 'CS1', 'l2t'); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(5);
  await moBang(p, 'Hướng dẫn'); await expect(p.getByText('Xong khớp đầu tiên!')).toBeVisible(); await dongBang(p);
};

test('gắn cánh: chọn nhầm lỗ vít giữa rồi chạm trục vẫn thành khớp quay', async ({ page }) => {
  await sanCanh(page); await page.locator('.thanh-mon').getByRole('button', { name: 'Lắp' }).click(); await page.waitForTimeout(300); const g = await viTri(page, 'CS1', 'giua'); await cham(page, g.x, g.y);
  // Ngón tay to nên app hỏi lại chạm vào lỗ nào, chuột thì trúng thẳng
  const hoi = page.locator('.dang-lap').getByRole('button', { name: /Lỗ vít giữa/ }); await page.waitForTimeout(150); if (await hoi.count()) await hoi.click(); await expect(page.locator('.dang-lap')).toContainText('Đang giữ CS1: Lỗ vít giữa'); await expect(page.locator('.dang-lap')).toContainText('Chạm chấm xanh lá ở đầu trục của SV1');
  const t = await viTri(page, 'SV1', 'truc'); await cham(page, t.x, t.y); await expect(page.locator('.thong-bao')).toContainText('kéo thanh để quay thử'); await quayThu(page);
});

test('gắn cánh: kéo lệch quanh đầu trục vẫn vào trục, không bắt nhầm vào tai servo', async ({ page }) => {
  test.slow(); await sanCanh(page);
  for (const [dx, dy] of [[0, 0], [0, -25], [25, 0], [-25, 0], [0, 25], [20, 15]]) {
    const a = await viTri(page, 'CS1'), t = await viTri(page, 'SV1', 'truc'); await vuot(page, a, { x: t.x + dx, y: t.y + dy });
    await expect.poll(async () => (await mon(page, 'CS1')).gan?.diemCha, { message: `lệch ${dx}, ${dy}` }).toBe('truc'); await page.getByLabel('Hoàn tác').click(); await page.waitForTimeout(150);
  }
  await page.getByLabel('Làm lại').click(); await quayThu(page);
});

test('gắn cánh: bảng Khớp nói rõ cánh chưa vào trục và gắn giúp, kể cả khi đã bắt nhầm vào tai', async ({ page }) => {
  await sanCanh(page); const nut = page.getByRole('button', { name: 'Gắn CS1 vào trục SV1' }).locator('visible=true');
  await moBang(page, 'Khớp'); await expect(page.locator('.canh-cho:visible')).toContainText('chưa gắn vào trục của SV1'); await nut.click(); await expect(nut).toHaveCount(0); await expect(page.locator('section:visible').getByRole('slider', { name: /CS1 quay trên SV1/ })).toBeVisible();
  await page.screenshot({ path: `test-results/robot-canh-${test.info().project.name}.png` }); await dongBang(page); await page.getByLabel('Hoàn tác').click(); expect((await mon(page, 'CS1')).gan).toBeUndefined();
  await lap(page, 'CS1', 'Lỗ cánh 2, mặt dưới', 'SV1: Lỗ tai 2, mặt trên'); await expect(page.locator('.thong-bao')).toContainText('cánh chưa vào trục');
  await moBang(page, 'Hướng dẫn'); await expect(page.locator('.buoc li').nth(3)).not.toHaveClass('xong'); await moBang(page, 'Khớp'); await expect(page.locator('.canh-cho:visible')).toContainText('đang bắt vít vào thân SV1'); await page.screenshot({ path: `test-results/robot-canh-nham-${test.info().project.name}.png` });
  await nut.click(); await quayThu(page);
});

test('điểm không hợp thì báo lý do; thay servo to thì tách ra và nói rõ', async ({ page }) => {
  await them(page, 'canh-servo-nho'); await them(page, 'servo-mg996r'); await chonMon(page, 'CS1'); await page.locator('.thanh-mon').getByRole('button', { name: 'Lắp' }).click(); await page.getByLabel('Chọn điểm nối').selectOption({ label: 'Lỗ răng gắn vào trục servo' });
  await expect(page.locator('.dang-lap')).toContainText('chưa có chỗ nào vừa'); const c = await viTri(page, 'SV1', 'truc'); await cham(page, c.x, c.y);
  await expect(page.locator('.thong-bao')).toContainText('25 răng, còn lỗ dành cho trục 21 răng'); expect((await bai(page)).some((m) => m.gan)).toBe(false); await page.getByRole('button', { name: 'Hủy lắp' }).click();
  await chonMon(page, 'SV1'); await moBang(page, 'Thông số'); await page.getByLabel('Thay bằng').selectOption({ label: 'Servo SG90' }); await page.getByRole('button', { name: 'Thay', exact: true }).click(); expect((await bai(page)).map((m) => m.loai)).toEqual(['canh-servo-nho', 'servo-sg90']); await dongBang(page);
  await lap(page, 'CS1', 'Lỗ răng gắn vào trục servo', 'SV1: Trục servo'); expect((await mon(page, 'CS1')).gan.cha).toBe((await mon(page, 'SV1')).id);
  await chonMon(page, 'SV1'); await moBang(page, 'Thông số'); await page.getByLabel('Thay bằng').selectOption({ label: 'Servo MG996R' }); await page.getByRole('button', { name: 'Thay', exact: true }).click(); await expect(page.locator('.thong-bao')).toContainText('Có 1 chỗ không vừa nên tách ra'); expect((await bai(page)).some((m) => m.gan)).toBe(false);
});

test('kéo món tới gần chỗ nối rồi thả thì gắn vào', async ({ page }) => {
  await them(page, 'canh-servo-nho'); await them(page, 'servo-sg90'); await page.getByLabel('Nhìn từ trên').click(); await page.waitForTimeout(200);
  // Tâm cánh servo là lỗ vít nên chạm vào phần đặc, giữa tâm và lỗ kế bên
  const g = await viTri(page, 'CS1', 'giua'), h = await viTri(page, 'CS1', 'l2t'), v = { x: (g.x + h.x) / 2, y: (g.y + h.y) / 2 }; await cham(page, v.x, v.y); await expect(page.locator('.thanh-mon b')).toHaveText('CS1');
  const a = await viTri(page, 'CS1', 'rang'), b = await viTri(page, 'SV1', 'truc');
  const tha = await vuot(page, { x: v.x, y: v.y }, { x: v.x + b.x - a.x, y: v.y + b.y - a.y }, false); await expect(page.locator('.goi-y-noi')).toContainText('Thả tay để gắn');
  await tha(); await expect(page.locator('.thong-bao')).toContainText('Đã gắn CS1 vào SV1'); await page.getByLabel('Hoàn tác').click(); expect((await mon(page, 'CS1')).gan).toBeUndefined();
});

test('đổi kích thước: ghi nhãn Bạn nhập, chặn số sai, trả về số ban đầu', async ({ page }) => {
  await them(page, 'servo-mg90s'); await chonMon(page, 'SV1'); await moBang(page, 'Thông số');
  await expect(page.locator('.nguon.hang').first()).toBeVisible(); const o = page.getByLabel(/^Thân dài/); await expect(o).toHaveValue('22,8'); await o.fill('23,5'); await o.press('Enter'); expect((await mon(page, 'SV1')).kt.dai).toBe(23.5); await expect(page.getByText('Bạn nhập', { exact: true })).toBeVisible();
  await o.fill('abc'); await expect(page.getByText('Hãy nhập một con số').first()).toBeVisible(); await o.blur(); expect((await mon(page, 'SV1')).kt.dai).toBe(23.5); await page.getByRole('button', { name: 'Trả về số ban đầu' }).click(); expect((await mon(page, 'SV1')).kt.dai).toBe(22.8);
});

test('hai robot mẫu mở được, khớp chạy, sửa được', async ({ page }) => {
  test.slow();
  await moBang(page, 'Hướng dẫn'); await page.getByRole('button', { name: 'Mở mẫu Cánh tay robot 3 khớp' }).click(); await expect(page.locator('.ten-bai b')).toHaveText('Mẫu: Cánh tay robot 3 khớp');
  const x0 = await viTri(page, 'TG1'); await moBang(page, 'Khớp'); await expect(page.locator('section:visible').getByRole('slider')).toHaveCount(4);
  const khop = page.locator('section:visible').getByRole('slider').first(); await khop.fill('30'); await page.waitForTimeout(100); const x1 = await viTri(page, 'TG1'); expect(Math.hypot(x1.x - x0.x, x1.y - x0.y)).toBeGreaterThan(15); await keoThanh(page, 'SV4 kéo ngón của TG1', 90); await ghiGoc(page); expect((await mon(page, 'TG1')).kt.mo).toBeCloseTo(20.1, 1); await expect(page.locator('.bao-cham')).toHaveCount(0);
  const tk = await goi(page, 'thongKe'); expect(tk.lanGoi).toBeLessThan(70); await dongBang(page); await page.screenshot({ path: `test-results/robot-canh-tay-${test.info().project.name}.png` });
  await moBang(page, 'Hướng dẫn'); await page.getByRole('button', { name: 'Mở mẫu Xe robot hai bánh' }).click(); await expect(page.locator('.ten-bai b')).toHaveText('Mẫu: Xe robot hai bánh'); await moBang(page, 'Khớp'); await expect(page.locator('section:visible').getByRole('slider')).toHaveCount(2); await keoThanh(page, 'BX1 quay trên', 90); await ghiGoc(page); await dongBang(page);
  const cu = await bai(page), san = cu.find((m) => !m.gan); const n = await viTri(page, 'BX1'); await chonMon(page, san.ten, 'l5-7t'); await moBang(page, 'Thông số'); const o = page.getByLabel('X', { exact: true }); await o.fill('40'); await o.press('Enter'); expect((await mon(page, san.ten)).p[0]).toBe(40); expect((await viTri(page, 'BX1')).x).not.toBeCloseTo(n.x, 0);
});

test('món nào trong thư viện cũng đặt lên bàn được', async ({ page }) => {
  test.slow(); await moBang(page, 'Linh kiện'); const ds = await page.locator('[data-loai]').evaluateAll((e) => e.map((x) => (x as HTMLElement).dataset.loai!)); expect(ds.length).toBe(34);
  await expect(page.locator('.mon img')).toHaveCount(34, { timeout: 20_000 });
  for (const l of ds) { await moBang(page, 'Linh kiện'); await page.locator(`[data-loai="${l}"]`).click(); }
  expect((await bai(page)).map((m) => m.loai)).toEqual(ds);
});

test('bài làm: tạo, đổi tên, sao lưu, mở lại, xóa; tệp mạch điện bị từ chối', async ({ page }) => {
  await them(page, 'arduino-uno'); await moBang(page, 'Bài làm'); await page.getByLabel('Tên robot đang mở').fill('Xe của Tí'); await daLuu(page);
  const [tai] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Sao lưu thành tệp' }).click()]); expect(tai.suggestedFilename()).toBe('xe-cua-ti.mlab-robot.json'); const tep = await tai.path();
  await page.getByRole('button', { name: 'Tạo robot mới' }).click(); await expect(page.locator('.ten-bai b')).toHaveText('Robot mới'); expect(await bai(page)).toEqual([]);
  const mo = page.locator('input[type=file]'); await mo.setInputFiles({ name: 'a.json', mimeType: 'application/json', buffer: Buffer.from('{"ungDung":"M-Lab"}') }); await expect(page.locator('.thong-bao')).toContainText('phòng Điện tử'); await mo.setInputFiles(tep); await expect(page.locator('.ten-bai b')).toHaveText('Xe của Tí'); expect((await bai(page)).length).toBe(1);
  await moBang(page, 'Bài làm'); await page.getByLabel('Xóa bài Robot mới').click(); await page.getByRole('button', { name: 'Xóa', exact: true }).last().click(); await expect(page.locator('.ds-bai li')).toHaveCount(2);
});

test('Three.js chỉ tải khi mở phòng Robot; hai phòng không đụng dữ liệu của nhau; mất mạng vẫn dùng', async ({ browser, baseURL }) => {
  test.slow(); const c = await browser.newContext({ ...test.info().project.use, baseURL, serviceWorkers: 'block' }), p = await c.newPage(), tai: string[] = []; p.on('request', (r) => tai.push(r.url())); await p.goto('./'); await expect(p.getByText('Bàn thiết kế đang trống')).toBeVisible(); expect(tai.filter((u) => u.includes('PhongRobot'))).toEqual([]);
  if (dt()) await p.locator('.thanh-duoi').getByRole('button', { name: 'Linh kiện' }).click(); await p.locator('[data-loai="led"]').click(); await daLuu(p);
  const dien = () => p.evaluate(() => new Promise<string>((ok) => { const r = indexedDB.open('m-lab'); r.onsuccess = () => { const q = r.result.transaction('bai').objectStore('bai').getAll(); q.onsuccess = () => { r.result.close(); ok(JSON.stringify(q.result)); }; }; })), cu = await dien();
  await moPhong(p); expect(tai.filter((u) => u.includes('PhongRobot')).length).toBeGreaterThan(0); await them(p, 'servo-sg90'); await p.keyboard.press('Control+z'); await p.keyboard.press('Control+y'); await bai(p); expect(await dien()).toBe(cu);
  await p.getByRole('button', { name: 'Điện tử', exact: true }).click(); await expect(p.locator('.react-flow__node')).toHaveCount(1); await expect(p.locator('.ten-bai b')).not.toContainText('Robot'); await moPhong(p); expect((await bai(p)).length).toBe(1); await c.close();
  const d = await browser.newContext({ ...test.info().project.use, baseURL }), q = await d.newPage(); await q.goto('./'); await q.evaluate(async () => { await navigator.serviceWorker.ready; }); await q.reload(); await d.setOffline(true); await q.reload(); await moPhong(q); await them(q, 'banh-xe'); expect((await bai(q)).length).toBe(1); await q.reload(); await moPhong(q); expect((await bai(q)).length).toBe(1); await d.close();
});

test('khớp trượt: con trượt chạy trên trục, không quá giới hạn', async ({ page }) => {
  await them(page, 'truc'); await them(page, 'con-truot'); await moBang(page, 'Thông số'); const o = page.locator('section:visible'); await o.getByRole('button', { name: /^Lắp Lỗ/ }).first().click();
  await page.getByLabel('Chọn chỗ lắp').selectOption({ index: 1 }); const ten = (await bai(page)).find((m) => m.gan).ten; await moBang(page, 'Thông số'); await page.getByLabel(/^Kiểu khớp/).selectOption({ label: 'Trượt' });
  await moBang(page, 'Khớp'); const k = page.locator('section:visible').getByRole('slider'); await expect(k).toHaveCount(1); const max = Number(await k.getAttribute('max')); expect(max).toBeGreaterThan(20); await page.waitForTimeout(100);
  const a = await viTri(page, ten); await k.fill(String(max)); await ghiGoc(page); expect((await mon(page, ten)).gan.khop.gt).toBe(max); const b = await viTri(page, ten); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(10);
});

test('nhiều món (hơn 200) vẫn nhẹ: gộp lần vẽ, cập nhật nhanh', async ({ page }) => {
  await moBang(page, 'Hướng dẫn'); await page.getByRole('button', { name: 'Mở mẫu Cánh tay robot 3 khớp' }).click(); await dongBang(page); await page.locator('.canh-3d').focus(); await page.keyboard.press('Control+a'); for (let i = 0; i < 4; i++) { await page.keyboard.press('Control+d'); await page.keyboard.press('Control+a'); }
  const so = (await bai(page)).length; expect(so).toBeGreaterThan(200); const ms = await page.locator('.ban').evaluate((e) => { const c = (e as any).canh, t = performance.now(); for (let i = 0; i < 10; i++) c.capNhat(); return (performance.now() - t) / 10; });
  const tk = await goi(page, 'thongKe'); console.log(test.info().project.name, so, 'món', ms.toFixed(1), 'ms', JSON.stringify(tk)); expect(ms).toBeLessThan(60); expect(tk.lanGoi).toBeLessThan(90);
});

test('hai món xuyên nhau thì báo đỏ, dời ra thì hết báo', async ({ page }) => {
  await them(page, 'servo-sg90'); await them(page, 'servo-mg996r'); await expect(page.locator('.bao-cham')).toHaveCount(0); await chonMon(page, 'SV2'); await moBang(page, 'Thông số'); const x = page.getByLabel('X', { exact: true }); await x.fill(String((await mon(page, 'SV1')).p[0] + 5)); await x.press('Enter'); await dongBang(page);
  await page.getByRole('button', { name: /^1 chỗ xuyên vào nhau/ }).click(); const d = page.getByRole('button', { name: /^SV1 và SV2, sâu khoảng/ }); await expect(d).toBeVisible(); await page.screenshot({ path: `test-results/robot-cham-${test.info().project.name}.png` }); await d.click(); await expect(page.locator('.thanh-mon b')).toHaveText('2 món');
  await page.getByLabel('Hoàn tác').click(); await expect(page.locator('.bao-cham')).toHaveCount(0);
});

test('tay gắp chưa có servo thì kéo tay, lắp servo vào thì servo kéo', async ({ page }) => {
  await them(page, 'tay-gap'); await moBang(page, 'Khớp'); await expect(page.locator('section:visible').getByText('Chưa có servo nào lắp vào tay gắp')).toBeVisible(); await keoThanh(page, 'TG1: mở ngón', 10); await ghiGoc(page); await dongBang(page);
  await them(page, 'servo-sg90'); await lap(page, 'SV1', 'Hai tai bắt vít, mặt trên', 'TG1: Chỗ lắp servo, mặt dưới'); await moBang(page, 'Khớp'); await keoThanh(page, 'SV1 kéo ngón của TG1', 180); await ghiGoc(page); expect((await mon(page, 'TG1')).kt.mo).toBeGreaterThan(39.5); await dongBang(page); await page.getByLabel('Xem toàn bộ').click(); await page.waitForTimeout(400); await expect(page.locator('.bao-cham')).toHaveCount(0); await page.screenshot({ path: `test-results/robot-gap-${test.info().project.name}.png` });
});
