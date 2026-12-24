import { expect, test, type Page } from "@playwright/test";

/** Everything the browser complains about, which includes each thing the policy blocked. */
function complaints(page: Page): string[] {
  const seen: string[] = [];
  page.on("console", (message) => message.type() === "error" && seen.push(message.text()));
  page.on("pageerror", (error) => seen.push(String(error)));
  return seen;
}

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

test("every page works under the content security policy", async ({ page }) => {
  const seen = complaints(page);
  await signIn(page);
  for (const path of ["/", "/screens/new", "/tvs", "/team", "/widgets", "/presets", "/settings"]) {
    const response = await page.goto(path);
    expect(response!.headers()["content-security-policy"], path).toContain("script-src 'self'");
    await page.waitForLoadState("networkidle");
  }
  // The TV page starts polling only once its scripts have run.
  const polled = page.waitForRequest("**/api/tv/pair");
  await page.goto("/tv");
  await polled;
  expect(seen).toEqual([]);
});

test("a script that was not put there by the server does not run", async ({ page }) => {
  await page.goto("/tv");
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.injected = true";
    document.body.append(script);
  });
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
});

test("each page gets its own nonce", async ({ request }) => {
  const nonce = async () =>
    /'nonce-([^']+)'/.exec((await request.get("/tv")).headers()["content-security-policy"])?.[1];
  const first = await nonce();
  expect(first).toBeTruthy();
  expect(await nonce()).not.toBe(first);
});
