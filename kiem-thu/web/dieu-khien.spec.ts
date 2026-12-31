import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/3b-${ten}-${test.info().project.name}.png` });
const moBang = async (p: Page, ten: string) => {
  if (dt()) { const n = p.locator('.thanh-duoi').getByRole('button', { name: ten, exact: true }); if ((await n.getAttribute('aria-pressed')) !== 'true') await n.click(); }
  else if (ten === 'Bài làm') await p.locator('.ten-bai').click(); else if (ten !== 'Linh kiện') await p.getByRole('tab', { name: ten, exact: true }).click();
};
const dongBang = async (p: Page) => { const n = p.locator('.thanh-duoi [aria-pressed=true]'); if (dt() && (await n.count())) await n.click(); };
const moPhong = async (p: Page) => { await p.getByRole('button', { name: 'Robot', exact: true }).click(); await expect(p.locator('.canh-3d')).toBeVisible(); };
const phongDien = (p: Page) => p.getByRole('button', { name: 'Điện tử', exact: true }).click();
const goi = (p: Page, ham: string, ...ds: unknown[]) => p.locator('.ban').evaluate((e, [h, d]) => (e as any).canh[h as string](...(d as unknown[])), [ham, ds] as const);
const daLuu = (p: Page) => expect(p.locator('.ten-bai small')).toHaveText('Đã lưu');
const kho = (p: Page, db: string): Promise<any[]> => p.evaluate((db) => new Promise<any>((ok) => { const r = indexedDB.open(db); r.onsuccess = () => { const q = r.result.transaction('bai').objectStore('bai').getAll(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; }), db);
const bai = async (p: Page): Promise<any> => { await daLuu(p); const id = await p.evaluate(() => localStorage.getItem('m-lab.robot-dang-mo')); return (await kho(p, 'm-lab-robot')).find((b) => b.id === id).ban; };
const o = (p: Page) => p.locator('section.bang:not(.bang-linh-kien):visible');
const thanh = (p: Page, ten: string) => o(p).getByRole('slider', { name: new RegExp(`^${ten},`) });
const so = async (p: Page, ten: string) => Number(await thanh(p, ten).inputValue());
const nut = (p: Page, ten: string | RegExp) => p.getByRole('button', { name: ten, exact: typeof ten === 'string' }).locator('visible=true').first();
const taoTay = async (p: Page, n: number) => { await moBang(p, 'Hướng dẫn'); await p.getByRole('group', { name: 'Số khớp' }).getByRole('button', { name: String(n) }).click(); await p.getByRole('button', { name: `Tạo cánh tay ${n} khớp` }).click(); await expect(p.locator('.ten-bai b')).toHaveText(`Cánh tay ${n} khớp`); };
const moMauDu = async (p: Page, ten: string) => { await moBang(p, 'Hướng dẫn'); await p.getByRole('button', { name: `Mở bài mẫu ${ten}` }).click(); await expect(p.locator('.ten-bai b')).toHaveText(ten); };
const thanhChay = (p: Page) => p.locator('.thanh-chay');

let loi: string[];
test.use({ actionTimeout: 8000 });
test.beforeEach(async ({ page }) => {
  loi = []; page.on('pageerror', (e) => loi.push(String(e))); page.on('console', (m) => m.type() === 'error' && loi.push(m.text()));
  await page.goto('./'); await moPhong(page);
});
test.afterEach(() => expect(loi).toEqual([]));

test('tư thế: kéo thử không ghi đè, lưu, đổi tên, tới dần, xóa, tải lại vẫn đúng góc', async ({ page }) => {
  test.slow(); await taoTay(page, 3); await moBang(page, 'Khớp'); await expect(o(page).getByRole('slider')).toHaveCount(4); const cu = await bai(page);
  await thanh(page, 'Vai').fill('120'); await thanh(page, 'Eo').fill('5'); expect(await bai(page)).toEqual(cu);
  await page.getByLabel('Tên tư thế mới').fill('Giơ tay'); await nut(page, 'Lưu tư thế').click(); let b = await bai(page); expect(b.mon).toEqual(cu.mon); expect(b.dk.tuThe.slice(0, 3)).toEqual(cu.dk.tuThe); const t = b.dk.tuThe[3]; expect(t.ten).toBe('Giơ tay'); expect(Object.values(t.goc)).toEqual(expect.arrayContaining([120, 5]));
  await nut(page, 'Trả về góc đã lưu').click(); expect(await so(page, 'Vai')).toBe(90);
  // Đi dần tới tư thế, không nhảy
  const xem = page.evaluate(() => new Promise<number[]>((ok) => { const kq: number[] = [], e = [...document.querySelectorAll<HTMLInputElement>('.khop input')].find((x) => x.closest('label')!.textContent!.startsWith('Eo'))!, t0 = performance.now(); const f = () => { kq.push(Number(e.value)); performance.now() - t0 < 1500 ? requestAnimationFrame(f) : ok(kq); }; f(); }));
  await nut(page, 'Tới tư thế Giơ tay').click(); const g = await xem; expect(g[0]).toBe(90); expect(Math.max(...g)).toBe(90); expect(g[g.length - 1]).toBe(5); expect(g.filter((v) => v < 90 && v > 5).length).toBeGreaterThan(1);
  expect((await bai(page)).mon).toEqual(cu.mon);
  await nut(page, 'Sửa tư thế Giơ tay').click(); await page.getByLabel('Tên của tư thế Giơ tay').fill('Vẫy tay'); await nut(page, 'Đổi tên').click(); expect((await bai(page)).dk.tuThe[3]).toEqual({ ...t, ten: 'Vẫy tay' });
  await anh(page, 'tu-the'); await page.reload(); await moPhong(page); await moBang(page, 'Khớp'); expect((await bai(page)).dk.tuThe[3].goc).toEqual(t.goc); await nut(page, 'Tới tư thế Vẫy tay').click(); await expect.poll(() => so(page, 'Vai')).toBe(120); expect(await so(page, 'Eo')).toBe(5);
  await nut(page, 'Sửa tư thế Vẫy tay').click(); await nut(page, 'Xóa tư thế này').click(); await page.locator('.xac-nhan').getByRole('button', { name: 'Xóa' }).click(); expect((await bai(page)).dk.tuThe.length).toBe(3); await page.getByLabel('Hoàn tác').click(); expect((await bai(page)).dk.tuThe.length).toBe(4);
});

test('chuỗi động tác: thêm, đổi thứ tự, báo quá nhanh, tạm dừng, tiếp tục, dừng khẩn cấp', async ({ page }) => {
  test.slow(); await taoTay(page, 4); await moBang(page, 'Chạy'); const c = page.getByLabel('Chuỗi động tác', { exact: true }); await expect(c.locator('li')).toHaveCount(3); const cu = (await bai(page)).dk.chuoi;
  await page.getByLabel('Tư thế muốn thêm').selectOption({ label: 'Với tới' }); await nut(page, 'Thêm bước').click(); expect((await bai(page)).dk.chuoi.length).toBe(4); await nut(page, 'Bỏ bước 4').click();
  await nut(page, 'Đưa bước 1 xuống').click(); expect((await bai(page)).dk.chuoi).toEqual([cu[1], cu[0], cu[2]]); await nut(page, 'Đưa bước 2 lên').click(); expect((await bai(page)).dk.chuoi).toEqual(cu);
  if (!dt()) { await c.locator('li').nth(2).locator('.so-buoc').dragTo(c.locator('li').nth(0)); expect((await bai(page)).dk.chuoi).toEqual([cu[2], cu[0], cu[1]]); await page.getByLabel('Hoàn tác').click(); expect((await bai(page)).dk.chuoi).toEqual(cu); }
  const g = page.getByLabel('Thời gian bước 2, giây'); await g.fill('0,1'); await g.press('Enter'); await expect(c).toContainText(/Quá nhanh: .* cần ít nhất/); await nut(page, 'Chạy thử chuỗi').click(); await expect(thanhChay(page)).toContainText('Bước 2: Quá nhanh'); await anh(page, 'qua-nhanh'); await moBang(page, 'Chạy'); await nut(page, /^Đặt .* giây$/).click(); await expect(c.locator('small.loi')).toHaveCount(0); await g.fill('3'); await g.press('Enter'); await daLuu(page);
  const goc = () => goi(page, 'viTriMan', 'TG1'); await nut(page, 'Chạy thử chuỗi').click(); await expect(thanhChay(page)).toContainText('Bước 2 trên 3: Thu tay'); await page.waitForTimeout(500); await anh(page, 'chuoi'); await nut(page, 'Tạm dừng').click(); await page.waitForTimeout(150); const a = await goc(); await page.waitForTimeout(600); expect(await goc()).toEqual(a); await expect(thanhChay(page)).toContainText('đang tạm dừng');
  await nut(page, 'Tiếp tục').click(); await page.waitForTimeout(400); expect(await goc()).not.toEqual(a); await nut(page, 'Dừng khẩn cấp').click(); await page.waitForTimeout(100); const b = await goc(); await page.waitForTimeout(500); expect(await goc()).toEqual(b); await expect(thanhChay(page)).toContainText('Đã dừng khẩn cấp');
  await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(thanhChay(page)).toContainText('Đã chạy hết chuỗi', { timeout: 15000 });
});

test('va chạm lúc đang quay: robot dừng lại, nói bước và món vướng', async ({ page }) => {
  test.slow(); await moBang(page, 'Hướng dẫn'); await page.getByRole('button', { name: 'Mở mẫu Cánh tay robot 3 khớp' }).click(); await expect(page.locator('.ten-bai b')).toHaveText('Mẫu: Cánh tay robot 3 khớp'); await moBang(page, 'Khớp'); await o(page).getByRole('slider').nth(1).fill('180'); await page.getByLabel('Tên tư thế mới').fill('Đụng bàn'); await nut(page, 'Lưu tư thế').click(); await nut(page, 'Trả về góc đã lưu').click();
  await moBang(page, 'Chạy'); await nut(page, 'Thêm bước').click(); await nut(page, 'Chạy thử chuỗi').click(); await expect(thanhChay(page)).toContainText(/Bước 1 \(Đụng bàn\): .* chạm mặt bàn\. Robot đã dừng lại/, { timeout: 10000 }); await dongBang(page); await page.waitForTimeout(200); await anh(page, 'va-cham'); await nut(page, 'Chọn món vướng').click(); await expect(page.locator('.ban canvas')).toBeVisible();
});

test('tạo cánh tay 2 đến 6 khớp: đúng số khớp, không xuyên nhau, robot cũ còn nguyên', async ({ page }) => {
  test.slow(); for (const n of [2, 3, 4, 5, 6]) { await taoTay(page, n); await moBang(page, 'Khớp'); await expect(o(page).getByRole('slider')).toHaveCount(n + 1); await dongBang(page); await page.waitForTimeout(500); await expect(page.locator('.bao-cham')).toHaveCount(0); if (n === 2 || n === 6) await anh(page, `tay-${n}`); await daLuu(page); }
  await moBang(page, 'Bài làm'); await expect(page.locator('.ds-bai li')).toHaveCount(6); await page.locator('.ds-bai li').filter({ hasText: 'Cánh tay 2 khớp' }).getByRole('button').first().click(); await expect(page.locator('.ten-bai b')).toHaveText('Cánh tay 2 khớp'); expect((await bai(page)).dk.tuThe.length).toBe(3);
});

test('mẫu Cánh tay gắp đồ: chạy chương trình, gắp hộp, tạm dừng, dừng; bài đã lưu không đổi', async ({ page }) => {
  test.slow(); await moMauDu(page, 'Cánh tay gắp đồ'); await daLuu(page); const cu = await bai(page), mach = JSON.stringify(await kho(page, 'm-lab')); await moBang(page, 'Chạy'); await expect(page.locator('.bang-ghep tbody tr')).toHaveCount(5); await expect(o(page).getByText('Chưa tính ma sát, lực kẹp, nghiêng, lăn và nảy')).toBeVisible(); await expect(o(page)).toContainText('Bảng ghép dùng được'); await page.locator('.bang-ghep').scrollIntoViewIfNeeded(); await anh(page, 'ghep');
  await nut(page, 'Chạy chương trình').click(); await expect(thanhChay(page)).toContainText('Chạy chương trình', { timeout: 20000 }); await moBang(page, 'Chạy'); const giu = page.getByLabel('Hộp để gắp').getByRole('status'); await expect(giu).toContainText('đang giữ HG1', { timeout: 30000 }); await nut(page, 'Tạm dừng').click(); await page.waitForTimeout(200); const a = await goi(page, 'viTriMan', 'HG1'); await page.waitForTimeout(500); expect(await goi(page, 'viTriMan', 'HG1')).toEqual(a); await dongBang(page); await anh(page, 'gap'); await nut(page, 'Tiếp tục').click(); await moBang(page, 'Chạy'); await expect(giu).toContainText('Chưa giữ hộp nào', { timeout: 30000 });
  await expect(o(page).getByText('✓ Kết nối mạch')).toBeVisible(); await nut(page, 'Dừng khẩn cấp').click(); await expect(thanhChay(page)).toContainText('Đã dừng khẩn cấp'); expect(await bai(page)).toEqual(cu); expect(JSON.stringify(await kho(page, 'm-lab'))).toBe(mach);
  const b = await goi(page, 'viTriMan', 'HG1'); await nut(page, 'Đặt hộp về chỗ cũ').click(); await page.waitForTimeout(150); expect(await goi(page, 'viTriMan', 'HG1')).not.toEqual(b);
});

test('mẫu Cánh tay gắp đồ: chạy thử chuỗi, rồi chạy chương trình hai lần, lần nào cũng gắp được hộp', async ({ page }) => {
  test.slow(); await moMauDu(page, 'Cánh tay gắp đồ'); await moBang(page, 'Chạy'); await nut(page, 'Chạy thử chuỗi').click(); await expect(thanhChay(page)).toContainText('Đã chạy hết chuỗi', { timeout: 40000 });
  for (const _ of [1, 2]) { await moBang(page, 'Chạy'); await nut(page, 'Chạy chương trình').click(); await expect(thanhChay(page)).toContainText('Chạy chương trình', { timeout: 20000 }); await moBang(page, 'Chạy'); const giu = page.getByLabel('Hộp để gắp').getByRole('status'); await expect(giu).toContainText('đang giữ HG', { timeout: 40000 }); await expect(giu).toContainText('Chưa giữ hộp nào', { timeout: 30000 }); await expect(thanhChay(page)).not.toContainText('Va chạm'); await nut(page, 'Dừng khẩn cấp').click(); }
});
test('ghép mạch: ghép trùng, chưa ghép, xóa servo và xóa bài mạch đều báo, robot đứng yên', async ({ page }) => {
  test.slow(); await moMauDu(page, 'Cánh tay gắp đồ'); await moBang(page, 'Chạy'); const hang = page.locator('.bang-ghep tbody tr'), soat = page.getByLabel('Kết quả kiểm tra'); await hang.nth(1).getByRole('button').click(); await expect(hang.nth(1)).toHaveClass(/dang/);
  const s = hang.nth(1).getByRole('combobox'), cu = await s.inputValue(); await s.selectOption(await hang.nth(0).getByRole('combobox').inputValue()); await expect(soat).toContainText(/Eo và Vai cùng ghép với SV1/); await nut(page, 'Chạy chương trình').click(); await expect(thanhChay(page)).toContainText('Robot đứng yên'); await anh(page, 'ghep-trung'); await moBang(page, 'Chạy');
  await s.selectOption(''); await expect(soat).toContainText('Vai: chưa ghép'); await s.selectOption(cu); await expect(soat).toHaveCount(0); await daLuu(page);
  // Bỏ servo khỏi bài mạch, như khi người dùng xóa ở phòng Điện tử
  const sua = (xoa: boolean) => page.evaluate(([id, xoa]) => new Promise<void>((ok) => { const r = indexedDB.open('m-lab'); r.onsuccess = () => { const st = r.result.transaction('bai', 'readwrite').objectStore('bai'), q = st.getAll(); q.onsuccess = () => { const b = q.result.find((x: any) => x.ten === 'Mạch: Cánh tay gắp đồ'); if (xoa) st.delete(b.id); else { b.ban.linhKien = b.ban.linhKien.filter((l: any) => l.id !== id); b.ban.day = b.ban.day.filter((d: any) => d.tu[0] !== id && d.den[0] !== id); st.put(b); } st.transaction.oncomplete = () => { r.result.close(); ok(); }; }; }; }), [cu, xoa] as const);
  await sua(false); await page.reload(); await moPhong(page); await moBang(page, 'Chạy'); await expect(soat).toContainText('SV2 đã bị xóa khỏi bài mạch'); await sua(true); await page.reload(); await moPhong(page); await moBang(page, 'Chạy'); await expect(soat).toContainText('Mất kết nối'); expect((await bai(page)).mon.length).toBeGreaterThan(50); await nut(page, 'Chạy chương trình').click(); await expect(thanhChay(page)).toContainText('Chưa chạy được');
});

test('mẫu Xe hai bánh: chương trình cho xe tiến, lùi, quay; chạy thử động cơ theo vòng/phút', async ({ page }) => {
  test.slow(); await moMauDu(page, 'Xe hai bánh'); await moBang(page, 'Chạy'); await expect(page.locator('.bang-ghep tbody tr')).toHaveCount(2); await nut(page, 'Chạy chương trình').click(); for (const t of ['Xe tiến', 'Xe lùi', 'Xe quay tại chỗ']) await expect(thanhChay(page)).toContainText(t, { timeout: 30000 }); await expect(thanhChay(page)).toContainText('vòng/phút'); await anh(page, 'xe'); await nut(page, 'Dừng khẩn cấp').click(); await moBang(page, 'Chạy');
  await page.getByRole('group', { name: 'Cả xe' }).getByRole('button', { name: 'Tiến' }).click(); await expect(thanhChay(page)).toContainText('Xe tiến. DC1: 290 vòng/phút'); await page.getByLabel('Mức điện', { exact: true }).fill('50'); await expect(thanhChay(page)).toContainText('145 vòng/phút'); await page.getByRole('group', { name: 'Cả xe' }).getByRole('button', { name: 'Lùi' }).click(); await expect(thanhChay(page)).toContainText('Xe lùi'); await nut(page, 'Dừng khẩn cấp').click(); await expect(thanhChay(page)).toContainText('Đã dừng khẩn cấp');
});

test('rời phòng Robot thì chương trình dừng hẳn; bài mạch mẫu mở và chạy riêng được ở phòng Điện tử', async ({ page }) => {
  test.slow(); await moMauDu(page, 'Xe hai bánh'); await moBang(page, 'Chạy'); await nut(page, 'Chạy chương trình').click(); await expect(thanhChay(page)).toContainText('Xe tiến', { timeout: 30000 }); await dongBang(page); await phongDien(page); await expect(page.locator('.nut-chay')).toHaveText('Chạy');
  if (dt()) await page.locator('.thanh-duoi').getByRole('button', { name: 'Bài làm' }).click(); else await page.locator('.ten-bai').click(); await page.locator('.ds-bai li').filter({ hasText: 'Mạch: Xe hai bánh' }).getByRole('button').first().click(); await expect(page.locator('.react-flow__node').first()).toBeVisible(); await dongBang(page); await page.getByRole('button', { name: 'Chạy', exact: true }).last().click(); await expect(page.locator('.react-flow__node .nhan em').filter({ hasText: 'vòng/phút' }).first()).toBeVisible({ timeout: 20000 }); await page.getByRole('button', { name: 'Tạm dừng' }).click(); await page.waitForTimeout(200); await anh(page, 'dien-tam-dung'); await page.getByRole('button', { name: 'Tiếp tục' }).click(); await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible();
  await moPhong(page); await expect(thanhChay(page)).toHaveCount(0); await phongDien(page); await expect(page.locator('.nut-chay')).toHaveText('Chạy');
});

test('bài robot lưu từ bản 0.4.3 mở được và thêm được tư thế', async ({ page }) => {
  const { readFileSync } = await import('node:fs'), cu = JSON.parse(readFileSync('kiem-thu/du-lieu/robot-0.4.3.json', 'utf8')); await moBang(page, 'Bài làm'); await page.locator('input[type=file]').setInputFiles({ name: 'cu.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(cu.tay)) }); await expect(page.locator('.ten-bai b')).toHaveText('Bài cũ: tay'); const b = await bai(page); expect(b.mon.length).toBe(cu.tay.mon.length); await dongBang(page); await moBang(page, 'Khớp'); await expect(o(page).getByRole('slider')).toHaveCount(4); expect(await o(page).getByRole('slider').evaluateAll((e) => e.map((x) => Math.round(Number((x as HTMLInputElement).value))))).toEqual([61, 118, 140, 90]); await nut(page, 'Lưu tư thế').click(); expect((await bai(page)).dk.tuThe.length).toBe(1);
  // Bài nằm sẵn trong máy từ bản cũ, chưa có phần điều khiển
  await daLuu(page); await page.evaluate((mon) => new Promise<void>((ok) => { const r = indexedDB.open('m-lab-robot'); r.onsuccess = () => { const s = r.result.transaction('bai', 'readwrite').objectStore('bai'); s.put({ id: 'cu043', ten: 'Cũ trong máy', suaLuc: Date.now(), ban: { phienBan: 1, mon } }); s.transaction.oncomplete = () => { r.result.close(); localStorage.setItem('m-lab.robot-dang-mo', 'cu043'); ok(); }; }; }), cu.xe.mon); await page.reload(); await moPhong(page); await expect(page.locator('.ten-bai b')).toHaveText('Cũ trong máy'); await moBang(page, 'Chạy'); await expect(o(page)).toContainText('Động cơ quay liên tục');
});

test('mất mạng vẫn mở bài mẫu và chạy chương trình được', async ({ browser, baseURL }) => {
  test.slow(); const d = await browser.newContext({ ...test.info().project.use, baseURL }), q = await d.newPage(); await q.goto('./'); await q.evaluate(async () => { await navigator.serviceWorker.ready; }); await q.reload(); await d.setOffline(true); await q.reload(); await moPhong(q); await moMauDu(q, 'Xe hai bánh'); await moBang(q, 'Chạy'); await nut(q, 'Chạy chương trình').click(); await expect(thanhChay(q)).toContainText('Xe tiến', { timeout: 30000 }); await d.close();
});
