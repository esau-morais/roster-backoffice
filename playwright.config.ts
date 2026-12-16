import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3000);
const MOCK_REQRES_PORT = Number(process.env.E2E_MOCK_REQRES_PORT ?? 4010);
const externalBaseURL = process.env.E2E_BASE_URL;
const baseURL = externalBaseURL ?? `http://127.0.0.1:${PORT}`;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 7_500 },
  reporter: isCI
    ? [["list"], ["html", { open: "never" }], ["github"]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium-desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "chromium-mobile",
      use: { ...devices["Pixel 7"] },
    },
  ],
  webServer: externalBaseURL
    ? undefined
    : [
        {
          command: "node tests/e2e/mock-reqres.mjs",
          url: `http://127.0.0.1:${MOCK_REQRES_PORT}/__health`,
          reuseExistingServer: false,
          timeout: 30_000,
          env: {
            MOCK_REQRES_PORT: String(MOCK_REQRES_PORT),
            MOCK_REQRES_API_KEY: "e2e-api-key",
          },
        },
        {
          command: "bun run start",
          url: `${baseURL}/api/health`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            NODE_ENV: "production",
            PORT: String(PORT),
            HOSTNAME: "127.0.0.1",
            SESSION_SECRET: "e2e-session-secret-e2e-session-secret-0123456789",
            REQRES_API_BASE_URL: `http://127.0.0.1:${MOCK_REQRES_PORT}/api`,
            REQRES_API_KEY: "e2e-api-key",
            REQRES_FALLBACK: "false",
          },
        },
      ],
});
