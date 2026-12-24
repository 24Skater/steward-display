import { expect, test } from "@playwright/test";

test("the health check answers when the database does", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe("ok");
});

test("a TV reloads once when the server has a new version, and does not loop", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("steward.tv.token", "e2e"));
  let polls = 0;
  await page.route("**/api/tv/screen", (route) => {
    polls++;
    return route.fulfill({
      headers: { "x-steward-build": "newer" },
      json: { deviceName: "Lobby", timezone: "America/New_York", weather: {}, screen: null },
    });
  });
  let loads = 0;
  page.on("load", () => loads++);
  await page.goto("/tv");
  await expect(page.getByText('"Lobby" is paired', { exact: false })).toBeVisible();
  // One poll per page load: the second one is the reloaded page, still told "newer".
  await expect.poll(() => polls).toBe(2);
  await page.waitForTimeout(1_000);
  expect({ polls, loads }).toEqual({ polls: 2, loads: 2 });
});
