import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * Unit tests run anywhere. Integration tests (`*.int.test.ts`) need a Postgres
 * they may wipe, named by TEST_DATABASE_URL; see docs/DEVELOPMENT.md. Without
 * one they are skipped locally and fail in CI, where the variable is set.
 */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    globalSetup: ["./src/test/global-setup.ts"],
    // Integration files share one database; run files one at a time.
    fileParallelism: false,
    testTimeout: 20_000,
    // The server guards church data, so it is held to 80%. The rest of the app runs in the
    // browser, where the tests in e2e/ exercise it.
    coverage: { include: ["src/server/**/*.ts"], thresholds: { lines: 80, statements: 80 } },
  },
});
