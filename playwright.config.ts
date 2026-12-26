import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
process.env.DC_DATA_DIR ||= mkdtempSync(join(tmpdir(), "dc-tests-"));
export default defineConfig({
  testDir: "tests",
  testMatch: /.*\.spec\.ts/,
  workers: 1,
  timeout: 85000,
  expect: { timeout: 6500 },
  use: {
    baseURL: "http://127.0.0.1:3042",
    launchOptions: { executablePath: process.env.BROWSER_PATH },
    screenshot: "only-on-failure",
    actionTimeout: 8000,
  },
  webServer: {
    command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3042",
    url: "http://127.0.0.1:3042",
    env: {
      DC_BACKEND: "local",
      DC_DEMO: "true",
      DC_DATA_DIR: process.env.DC_DATA_DIR,
    },
  },
});
