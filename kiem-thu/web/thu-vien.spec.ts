import { expect, test, type Page } from '@playwright/test';

const dt = () => test.info().project.name === 'dien-thoai';
const anh = (p: Page, ten: string) => p.screenshot({ path: `test-results/a-${ten}-${test.info().project.name}.png` });
const moBang = async (p: Page, ten: string) => { if (dt()) await p.locator('.thanh-duoi').getByRole('button', { name: ten }).click(); else if (ten !== 'Linh kiện') await p.getByRole('tab', { name: ten }).click(); };
const moBai = async (p: Page, linhKien: [string, string, number, number, object?][], day: string[]) => {
  await p.locator('input[type=file]').setInputFiles({ name: 'thu.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
    ungDung: 'M-Lab', phienBan: 2, ten: 'Thử', linhKien: linhKien.map(([ten, loai, x, y, thongSo]) => ({ id: ten, loai, ten, x, y, xoay: 0, thongSo: thongSo ?? {} })),
    day: day.map((d, i) => { const [a, b] = d.split(' '); return { id: `d${i}`, tu: a.split('.'), den: b.split('.'), mau: '#c8372d' }; }),
  })) });
  await expect(p.locator('.react-flow__node')).toHaveCount(linhKien.length);
  await p.waitForTimeout(300); // chờ bàn tự thu vừa màn hình
};
const nhan = (p: Page, id: string) => p.locator(`[data-id="${id}"] .nhan em`);
const chay = (p: Page) => p.getByRole('button', { name: 'Chạy', exact: true }).click();

let loi: string[];
test.beforeEach(async ({ page }) => {
  loi = [];
  page.on('pageerror', (e) => loi.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && loi.push(`${m.text()} ${m.location().url}`));
  await page.goto('./');
  await expect(page.getByText('Bàn thiết kế đang trống')).toBeVisible();
});
test.afterEach(() => expect(loi).toEqual([]));

test('thư viện chia đúng nhóm, tìm không dấu', async ({ page }) => {
  await moBang(page, 'Linh kiện');
  await expect(page.locator('.thu-vien h3')).toHaveText(['Nguồn điện', 'Linh kiện cơ bản', 'Bảng mạch', 'Cảm biến', 'Động cơ', 'Màn hình', 'Đồng hồ đo']);
  await expect(page.locator('[data-loai]')).toHaveCount(31);
  await anh(page, 'thu-vien');
  await page.locator('.thu-vien input').fill('cau chi');
  await expect(page.locator('[data-loai="cau-chi"]')).toBeVisible();
});

test('mỗi linh kiện có ký hiệu, thông số và chức năng', async ({ page }) => {
  await moBang(page, 'Linh kiện'); await page.locator('[data-loai="on-ap"]').click();
  await moBang(page, 'Thông số');
  await expect(page.getByText('Ký hiệu: OA')).toBeVisible();
  await expect(page.getByLabel('Điện áp ra')).toHaveValue('5');
  await anh(page, 'thong-so');
});

test('cầu chì đứt, chạy lại vẫn đứt, bấm thay thì có điện', async ({ page }) => {
  await moBai(page, [['P', 'nguon-12v', 0, 0], ['F', 'cau-chi', 160, 0, { dongMax: 0.5 }], ['S', 'cong-tac', 160, 90, { trangThai: 'dong' }], ['R', 'dien-tro', 300, 20, { giaTri: 100, congSuat: '5' }]],
    ['P.duong F.1', 'F.2 R.1', 'R.2 P.am', 'F.2 S.1', 'S.2 P.am']);
  await chay(page);
  await expect(nhan(page, 'F')).toHaveText('đã đứt, bấm để thay');
  await anh(page, 'cau-chi');
  await page.getByRole('button', { name: 'Dừng', exact: true }).click(); await chay(page);
  await expect(nhan(page, 'F')).toHaveText('đã đứt, bấm để thay');
  await page.getByRole('switch', { name: 'S', exact: true }).click(); // bỏ chỗ ngắn mạch
  await page.getByRole('button', { name: 'Thay F mới' }).click();
  await expect(nhan(page, 'R')).toHaveText('120 mA');
  await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường');
});

test('cảm biến chuyển động: bấm để giả làm người đi qua', async ({ page }) => {
  await moBai(page, [['B', 'nguon-5v', 0, 0], ['S', 'cam-bien-chuyen-dong', 180, 0], ['R', 'dien-tro', 0, 180, { giaTri: 220 }], ['D', 'led', 180, 180]], ['B.duong S.vcc', 'B.am S.gnd', 'S.out R.1', 'R.2 D.duong', 'D.am B.am']);
  await chay(page);
  await expect(nhan(page, 'S')).toHaveText(/đang ổn định, còn \d giây/);
  await expect(nhan(page, 'S')).toHaveText('không có ai, bấm để thử', { timeout: 15_000 });
  await page.getByRole('switch', { name: /Giả làm người/ }).click();
  await expect(nhan(page, 'S')).toHaveText('có người đi qua');
  await expect(nhan(page, 'D')).toHaveText(/1,\d+ mA/);
  await anh(page, 'pir');
  await page.getByRole('switch', { name: /Giả làm người/ }).click();
  await expect(nhan(page, 'S')).toHaveText(/đang giữ tín hiệu, còn \d giây/);
  await expect(nhan(page, 'D')).toHaveText(/1,\d+ mA/);
  await expect(nhan(page, 'S')).toHaveText('không có ai, bấm để thử', { timeout: 15_000 });
  await expect(nhan(page, 'D')).toHaveText('0 A');
});

test('tự hỏi bản mới khi quay lại ứng dụng', async ({ page }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
  const dem = await page.evaluate(async () => {
    let n = 0;
    const g = ServiceWorkerRegistration.prototype.update;
    ServiceWorkerRegistration.prototype.update = function () { n++; return g.call(this); };
    const that = Date.now; const lech = (ms: number) => { Date.now = () => that() + ms; };
    const quayLai = () => document.dispatchEvent(new Event('visibilitychange'));
    quayLai(); const ngay = n; lech(120_000); quayLai(); quayLai(); Date.now = that;
    return [ngay, n];
  });
  expect(dem).toEqual([0, 1]);
});

test('8 linh kiện mới đặt lên bàn được', async ({ page }) => {
  const ds = ['pin-1v5', 'pin-3v7', 'nguon-5v', 'nguon-12v', 'bo-doi-nguon', 'on-ap', 'cau-chi', 'cam-bien-chuyen-dong'];
  await moBai(page, ds.map((l, i) => [l, l, (i % 4) * 170, Math.floor(i / 4) * 190]), []);
  await anh(page, 'moi');
});
