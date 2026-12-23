import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function signIn(page: Page) {
  await page.goto("/login");
  const settingUp = new URL(page.url()).pathname === "/setup";
  await page.waitForLoadState("networkidle");
  if (settingUp) {
    await page.fill("#setupCode", "E2E-SETUP");
    await page.fill("#churchName", "Grace Chapel");
    await page.fill("#name", "Test Owner");
  }
  await page.fill("#email", "owner@example.org");
  await page.fill("#password", "correct-horse-battery");
  await page.click("button[type=submit]");
  await page.waitForURL((url) => !/^\/(setup|login)$/.test(url.pathname));
}

/** Creates a screen and leaves the editor open on a blank canvas. */
async function openNewScreen(page: Page) {
  await page.goto("/screens/new");
  await page.waitForLoadState("networkidle");
  await page.fill("#name", "Lobby");
  await page.getByRole("button", { name: "Create screen" }).click();
  await page.waitForURL("**/edit");
  await page.getByRole("button", { name: /blank/i }).click();
}

/** What axe finds wrong on the page, or in one part of it, short enough to read in a failure. */
async function problems(page: Page, part = "body") {
  const animations = () => document.getAnimations().map((a) => a.finished.catch(() => {}));
  await page.evaluate(`Promise.all((${animations})()).then(() => {})`);
  const { violations } = await new AxeBuilder({ page })
    .include(part)
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${page.url()} ${v.id}: ${n.html}`));
}

const paths = ["/", "/screens/new", "/tvs", "/team", "/widgets", "/presets", "/settings"];

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(colorScheme, () => {
    test.use({ colorScheme, contextOptions: { reducedMotion: "reduce" } });

    test("the editor has no accessibility problems", async ({ page }) => {
      await signIn(page);
      await openNewScreen(page);
      const found: string[] = [];
      for (const widget of ["Clock", "Image", "Text"]) {
        await page
          .getByRole("button", { name: new RegExp(`^${widget}`) })
          .first()
          .click();
        found.push(...(await problems(page)));
        for (const tab of ["Style", "Layout"]) {
          await page.getByRole("tab", { name: tab }).click();
          found.push(...(await problems(page, "aside:last-of-type")));
        }
        await page.getByRole("tab", { name: "Content" }).click();
      }
      expect([...new Set(found)]).toEqual([]);
    });

    test("the other pages have no accessibility problems", async ({ page }) => {
      const found: string[] = [];
      await signIn(page);
      for (const path of [...paths, "/account", "/tv"]) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        found.push(...(await problems(page)));
      }
      await page.context().clearCookies();
      await page.goto("/login");
      found.push(...(await problems(page)));
      expect([...new Set(found)]).toEqual([]);
    });
  });
}

test("a screen can be edited with the keyboard alone", async ({ page }) => {
  await signIn(page);
  await openNewScreen(page);
  await page
    .getByRole("button", { name: /^Clock/ })
    .first()
    .focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");

  const widget = page.getByRole("button", { name: /^Clock widget/ });
  await expect(widget).toHaveAttribute("aria-pressed", "false");
  await widget.focus();
  await page.keyboard.press("Enter");
  await expect(widget).toHaveAttribute("aria-pressed", "true");

  const before = (await widget.boundingBox())!;
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await widget.boundingBox())!.x).toBeGreaterThan(before.x);
  await page.keyboard.press("Delete");
  await expect(widget).toHaveCount(0);
  await page.keyboard.press("Control+z");
  await expect(widget).toHaveCount(1);
});

test("the selected widget is clearly outlined", async ({ page }) => {
  await signIn(page);
  await openNewScreen(page);
  await page
    .getByRole("button", { name: /^Clock/ })
    .first()
    .click();
  const thickness = await page.locator(".widget-tile[data-selected]").evaluate((tile) => {
    const zoom = tile.getBoundingClientRect().width / (tile as HTMLElement).offsetWidth;
    return parseFloat(getComputedStyle(tile).outlineWidth) * zoom;
  });
  expect(thickness).toBeGreaterThan(1.5);
});
