import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: false,
  workers: 1,
  timeout: 30000,
  use: {
    baseURL: process.env.TEST_URL || "http://localhost:3000",
    channel: "chrome",
    headless: true,
  },
  reporter: "list",
});
