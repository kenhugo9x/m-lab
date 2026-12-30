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
    { name: 'dien-thoai', use: { ...devices['Pixel 7'] } },
  ],
});
