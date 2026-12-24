import { defineConfig } from "@playwright/test";

/**
 * Browser tests against the production build. They need `bun run build` first and
 * E2E_DATABASE_URL: a database of their own, because they set up a church in it.
 */
const PORT = Number(process.env.E2E_PORT ?? 3100);
const databaseUrl = process.env.E2E_DATABASE_URL;
if (!databaseUrl) throw new Error("Set E2E_DATABASE_URL. See docs/DEVELOPMENT.md.");

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: { baseURL: `http://127.0.0.1:${PORT}`, actionTimeout: 10_000 },
  webServer: {
    command: "node scripts/migrate.mjs && node .output/server/index.mjs",
    url: `http://127.0.0.1:${PORT}/robots.txt`,
    env: {
      DATABASE_URL: databaseUrl,
      SETUP_CODE: "E2E-SETUP",
      HOST: "127.0.0.1",
      PORT: String(PORT),
    },
  },
});
