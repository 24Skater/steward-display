import { expect, test } from "@playwright/test";

/** Corner widgets, so any shift or crop of the stage moves one of them off the TV. */
function screen(resolution: string, orientation: string) {
  const text = { widgetType: "text", w: 4, h: 2, config: { text: "corner" } };
  return {
    id: "s1",
    name: "Lobby",
    version: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    orientation,
    resolution,
    backgroundColor: "#0D1B2E",
    widgets: [
      { ...text, id: "top-left", x: 0, y: 0 },
      { ...text, id: "bottom-right", x: 20, y: 14 },
    ],
  };
}

test.beforeEach(async ({ page }) => {
  // A fresh database sends every page to first-run setup.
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
});

const cases = [
  { design: "1920x1080", orientation: "landscape", width: 1920, height: 1080 },
  { design: "1920x1080", orientation: "landscape", width: 1440, height: 900 },
  { design: "1920x1080", orientation: "landscape", width: 1280, height: 720 },
  { design: "1920x1080", orientation: "landscape", width: 3840, height: 2160 },
  { design: "3840x2160", orientation: "landscape", width: 1920, height: 1080 },
  { design: "3840x2160", orientation: "landscape", width: 3840, height: 2160 },
  { design: "1920x1080", orientation: "portrait", width: 1920, height: 1080 },
  { design: "1920x1080", orientation: "portrait", width: 720, height: 1280 },
];

for (const { design, orientation, width, height } of cases) {
  test(`fits a ${orientation} ${design} screen in a ${width}x${height} browser`, async ({
    page,
  }) => {
    await page.route("**/api/tv/screen", (route) =>
      route.fulfill({
        json: {
          deviceName: "Lobby",
          timezone: "America/New_York",
          weather: {},
          screen: screen(design, orientation),
        },
      }),
    );
    await page.addInitScript(() => localStorage.setItem("steward.tv.token", "e2e"));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width, height });
    await page.goto("/tv");

    const corners = page.locator(".widget-surface");
    await expect(corners).toHaveCount(2);
    // Centred, and touching the browser's edge on the tighter axis: nothing is
    // cropped and no space is wasted.
    await expect(async () => {
      const first = (await corners.first().boundingBox())!;
      const last = (await corners.last().boundingBox())!;
      const right = width - (last.x + last.width);
      const bottom = height - (last.y + last.height);
      expect(Math.abs(first.x - right)).toBeLessThan(2);
      expect(Math.abs(first.y - bottom)).toBeLessThan(2);
      expect(Math.abs(Math.min(first.x, first.y))).toBeLessThan(2);
    }).toPass({ timeout: 4_000 });
  });
}
