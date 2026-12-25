import { defineConfig, devices } from "@playwright/test";

const PORT = 4320;
const MOCK_API_PORT = 4321;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // Not "*.spec.ts": Vitest collects those files.
  testMatch: "*.e2e.ts",
  workers: 1,
  retries: 0,
  reporter: "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node e2e/mock-api.mjs",
      url: `http://127.0.0.1:${MOCK_API_PORT}/health`,
      env: { MOCK_API_PORT: String(MOCK_API_PORT) },
      reuseExistingServer: false,
    },
    {
      // Next.js inlines the API URL at build time, so the build must see it.
      command: `pnpm exec next build && pnpm exec next start -p ${PORT}`,
      url: baseURL,
      env: {
        NEXT_PUBLIC_BACKEND_API_URL: `http://127.0.0.1:${MOCK_API_PORT}/api/v1`,
        NEXT_PUBLIC_VIDEO_CALL_APP_ID: "test",
      },
      reuseExistingServer: false,
      timeout: 600_000,
    },
  ],
});
