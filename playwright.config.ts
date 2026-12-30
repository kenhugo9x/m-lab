import { defineConfig, devices } from '@playwright/test';
const executablePath = process.env.CHROME_PATH;
const chung = { launchOptions: executablePath ? { executablePath } : {} };
export default defineConfig({
  testDir: 'kiem-thu/web',
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173/m-lab/', locale: 'vi-VN', ...chung },
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/m-lab/', reuseExistingServer: true },
  projects: [
    { name: 'may-tinh', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    // Chrome giả lập điện thoại tính sai cỡ khung web nằm ở tiến trình riêng, nên khi thử thì gom chung một tiến trình
    { name: 'dien-thoai', use: { ...devices['Pixel 7'], launchOptions: { ...chung.launchOptions, args: ['--disable-features=IsolateSandboxedIframes', '--disable-site-isolation-trials'] } } },
  ],
});
