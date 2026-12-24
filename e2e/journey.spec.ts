import { expect, test } from "@playwright/test";

import { ensureSetUp } from "./tv";

/** What a church does in its first ten minutes, against the real server throughout. */
test("build a screen, pair a TV, change it, lose the network, unpair", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  await ensureSetUp(page);
  await page.context().clearCookies();
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.fill("#email", "owner@example.org");
  await page.fill("#password", "correct-horse-battery");
  await page.click("button[type=submit]");
  await page.waitForURL((url) => url.pathname === "/");

  await page.goto("/screens/new");
  await page.waitForLoadState("networkidle");
  await page.fill("#name", "Foyer");
  await page.getByRole("button", { name: "Create screen" }).click();
  await page.waitForURL("**/edit");
  await page.getByRole("button", { name: /Single focus/ }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  const quickEdit = page.url().replace(/edit$/, "quick");

  const tvContext = await browser.newContext();
  const tv = await tvContext.newPage();
  // The TV asks for changes every half minute; the test moves its clock instead of waiting.
  await tv.clock.install();
  await tv.goto("/tv");
  const code = await tv.getByLabel(/^Pairing code/).innerText();

  await page.goto("/tvs");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Pair a TV" }).first().click();
  await page.fill("#pair-code", code);
  await page.fill("#pair-name", "Foyer TV");
  await page.locator("#pair-screen").selectOption({ label: "Foyer" });
  await page.getByRole("button", { name: "Pair TV" }).click();
  await expect(page.getByRole("button", { name: "Unpair Foyer TV" })).toBeVisible();
  await tv.clock.runFor(4_000);
  await expect(tv.getByLabel(/^Pairing code/)).toHaveCount(0);

  await page.goto(quickEdit);
  await page.waitForLoadState("networkidle");
  await page.getByLabel("Title").fill("Potluck on Sunday");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await tv.clock.runFor(40_000);
  await expect(tv.getByText("Potluck on Sunday")).toBeVisible();

  // A power cut while the internet is down: the page and the screen both come from the TV itself.
  await tv.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await tvContext.setOffline(true);
  await tv.reload();
  await expect(tv.getByText("Potluck on Sunday")).toBeVisible();
  await tv.clock.runFor(40_000);
  await expect(tv.getByTitle(/^Offline/)).toBeVisible();
  await tvContext.setOffline(false);
  await tv.clock.runFor(40_000);
  await expect(tv.getByTitle(/^Offline/)).toHaveCount(0);

  await page.goto("/tvs");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Unpair Foyer TV" }).click();
  await page.getByRole("button", { name: "Unpair", exact: true }).click();
  await expect(page.getByText(/^Unpaired "Foyer TV"/)).toBeVisible();
  await tv.clock.runFor(40_000);
  await expect(tv.getByLabel(/^Pairing code/)).toBeVisible();
  await expect(tv.getByText("Potluck on Sunday")).toHaveCount(0);
  await tvContext.close();
});
