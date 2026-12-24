import type { Page } from "@playwright/test";

/** A fresh database sends every page to first-run setup. */
export async function ensureSetUp(page: Page) {
  await page.goto("/tv");
  if (new URL(page.url()).pathname !== "/setup") return;
  await page.waitForLoadState("networkidle");
  await page.fill("#setupCode", "E2E-SETUP");
  await page.fill("#churchName", "Grace Chapel");
  await page.fill("#name", "Test Owner");
  await page.fill("#email", "owner@example.org");
  await page.fill("#password", "correct-horse-battery");
  await page.click("button[type=submit]");
  await page.waitForURL((url) => url.pathname !== "/setup");
}

const AUSTIN = {
  temperature: 104,
  code: 95,
  isDay: true,
  units: "fahrenheit",
  daily: [1, 2, 3].map((d) => ({ date: `2026-01-0${d}`, high: 104, low: 78, code: 95 })),
};

interface TvScreen {
  resolution: string;
  orientation?: string;
  widgets: object[];
}

/** Opens the TV page as a paired TV showing `screen`, in a browser of the given size. */
export async function openTv(
  page: Page,
  { resolution, orientation = "landscape", widgets }: TvScreen,
  viewport: { width: number; height: number },
) {
  const at = "2026-01-01T00:00:00.000Z";
  await page.route("**/api/tv/screen", (route) =>
    route.fulfill({
      json: {
        deviceName: "Lobby",
        timezone: "America/New_York",
        weather: { "30.27,-97.74,fahrenheit": { ...AUSTIN, fetchedAt: new Date().toISOString() } },
        screen: {
          id: "s1",
          name: "Lobby",
          version: 1,
          createdAt: at,
          updatedAt: at,
          orientation,
          resolution,
          backgroundColor: "#0D1B2E",
          widgets,
        },
      },
    }),
  );
  await page.addInitScript(() => localStorage.setItem("steward.tv.token", "e2e"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(viewport);
  await page.goto("/tv");
}
