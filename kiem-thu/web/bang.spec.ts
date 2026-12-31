import { expect, test } from '@playwright/test';

test('điện thoại: mở bảng nào cũng không che mạch, đóng lại về góc nhìn cũ', async ({ page }) => {
  test.skip(test.info().project.name !== 'dien-thoai', 'máy tính có cột riêng cho các bảng');
  await page.goto('./');
  const nut = (t: string) => page.locator('.thanh-duoi').getByRole('button', { name: t });
  await nut('Trợ lý').click();
  await page.getByRole('button', { name: 'Mở Mẫu: Ba LED nối tiếp' }).click();
  await page.waitForTimeout(500);
  const goc = () => page.locator('.react-flow__viewport').getAttribute('style');
  const cu = await goc();
  for (const t of ['Linh kiện', 'Thông số', 'Kết quả', 'Trợ lý', 'Bài làm']) {
    await nut(t).click(); await page.waitForTimeout(300);
    const bang = (await page.locator('.bang.mo').boundingBox())!, ban = (await page.locator('.ban').boundingBox())!;
    expect(ban.y + ban.height).toBeLessThanOrEqual(bang.y + 18);
    for (const n of await page.locator('.react-flow__node').all()) { const r = (await n.boundingBox())!; expect(r.y + r.height).toBeLessThanOrEqual(bang.y); expect(r.y).toBeGreaterThan(ban.y + 50); }
    if (t === 'Linh kiện') await page.screenshot({ path: 'test-results/e-linh-kien.png' });
    if (t === 'Kết quả') { await page.getByRole('button', { name: 'Chạy', exact: true }).click(); await expect(page.locator('.tom-tat')).toHaveText('Mạch chạy bình thường'); await page.screenshot({ path: 'test-results/e-ket-qua.png' }); await page.getByRole('button', { name: 'Dừng', exact: true }).click(); }
    await nut(t).click(); await page.waitForTimeout(150);
    expect(await goc()).toBe(cu);
  }
});
