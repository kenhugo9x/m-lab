import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/b-${ten}-${test.info().project.name}.png` });
const moBai = async (p: Page, linhKien: [string, string, number, number, object?][], day: string[]) => {
  await p.locator('input[type=file]').setInputFiles({ name: 'thu.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    ungDung: 'M-Lab', phienBan: 2, ten: 'Thử', linhKien: linhKien.map(([ten, loai, x, y, thongSo]) => ({ id: ten, loai, ten, x, y, xoay: 0, thongSo: thongSo ?? {} })),
    day: day.map((d, i) => { const [a, b] = d.split(' '); return { id: `d${i}`, tu: a.split('.'), den: b.split('.'), mau: '#c8372d' }; }),
  })) });
  await expect(p.locator('.react-flow__node')).toHaveCount(linhKien.length);
  await p.waitForTimeout(300); // chờ bàn tự thu vừa màn hình
};
const chan = (p: Page, lk: string, id: string) => p.locator(`[data-id="${lk}"] .react-flow__handle[data-handleid="${id}"]`);
const tam = async (p: Page, lk: string, id: string) => { const r = (await chan(p, lk, id).boundingBox())!; return [r.x + r.width / 2, r.y + r.height / 2]; };
/** Bấm vào giữa sợi dây. */
const chonDay = async (p: Page, id: string) => {
  const [x, y] = await p.locator(`.react-flow__edge[data-id="${id}"] .react-flow__edge-path`).evaluate((e) => { const d = e as SVGPathElement, q = d.getPointAtLength(d.getTotalLength() / 2).matrixTransform(d.getScreenCTM()!); return [q.x, q.y]; });
  if (dt()) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
  await expect(p.getByRole('group', { name: 'Sửa dây' })).toBeVisible();
};

let loi: string[];
test.beforeEach(async ({ page }) => {
  loi = [];
  page.on('pageerror', (e) => loi.push(String(e)));
  await page.goto('./');
  await expect(page.getByText('Bàn thiết kế đang trống')).toBeVisible();
});
test.afterEach(() => expect(loi).toEqual([]));

test('chọn dây: đổi màu, đổi đầu, hoàn tác, xóa', async ({ page }) => {
  await moBai(page, [['P', 'pin-9v', 0, 0], ['R', 'dien-tro', 200, 140], ['D', 'led', 0, 220]], ['P.duong R.1', 'P.am D.am']);
  await chonDay(page, 'd0');
  await anh(page, 'thanh-day');
  await page.getByRole('button', { name: 'Dây màu Xanh dương' }).click();
  await expect(page.locator('.react-flow__edge[data-id="d0"] .react-flow__edge-path')).toHaveCSS('stroke', 'rgb(37, 99, 184)');
  await page.getByRole('button', { name: 'Đổi đầu R' }).click();
  await expect(page.getByText('Bấm chân mới cho đầu kia')).toBeVisible();
  await chan(page, 'R', '2').click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(2);
  await expect(page.getByRole('group', { name: 'Sửa dây' })).toContainText('Dây từ P: Cực dương (+) đến R: Chân 2');
  await expect(page.locator('.react-flow__edge[data-id="d0"] .react-flow__edge-path')).toHaveCSS('stroke', 'rgb(37, 99, 184)');
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await chonDay(page, 'd0');
  await expect(page.getByRole('group', { name: 'Sửa dây' })).toContainText('đến R: Chân 1');
  await page.getByRole('button', { name: 'Xóa dây' }).click();
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
});

test('đổi đầu dây trùng dây khác thì báo, không mất dây', async ({ page }) => {
  await moBai(page, [['P', 'pin-9v', 0, 0], ['R', 'dien-tro', 200, 140]], ['P.duong R.1', 'P.duong R.2']);
  await chonDay(page, 'd0');
  await page.getByRole('button', { name: 'Đổi đầu R' }).click(); await chan(page, 'R', '2').click();
  await expect(page.getByText('đã có dây nối rồi')).toBeVisible();
  await expect(page.locator('.react-flow__edge')).toHaveCount(2);
});

test('ngón tay chạm lệch vẫn trúng chân; chân sát nhau thì hỏi lại', async ({ page }) => {
  test.skip(!dt(), 'chỉ dành cho màn hình cảm ứng');
  await moBai(page, [['P', 'pin-9v', 0, 0], ['U', 'arduino-uno', 0, 180]], []);
  const [x, y] = await tam(page, 'P', 'duong');
  await page.touchscreen.tap(x - 8, y - 8);
  await expect(page.getByText('Đang nối từ P: Cực dương (+)')).toBeVisible();
  const [a, b] = await tam(page, 'U', 'D12');
  await page.touchscreen.tap(a + 2, b);
  const hoi = page.getByRole('group', { name: 'Chọn chân' });
  await expect(hoi).toBeVisible();
  await expect(hoi.getByRole('button').first()).toHaveText('U: Chân số 12');
  await anh(page, 'chon-chan');
  await hoi.getByRole('button', { name: 'U: Chân số 13', exact: true }).tap();
  await expect(page.locator('.react-flow__edge')).toHaveCount(1);
  await expect(hoi).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác', exact: true }).tap(); await expect(page.locator('.react-flow__edge')).toHaveCount(0);
  // Chạm giữa thân pin thì chọn pin, không nối dây
  const r = (await page.locator('[data-id="P"] .nut-lk').boundingBox())!;
  await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height * 0.7);
  await expect(page.locator('[data-id="P"] .nut-lk.chon')).toBeVisible();
  await expect(page.locator('.dang-noi-bao')).toHaveCount(0);
});
