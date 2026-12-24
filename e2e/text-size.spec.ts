import { expect, test, type Page } from "@playwright/test";

import { ensureSetUp, openTv } from "./tv";

const events = ["Prayer breakfast", "Youth night", "Choir practice", "Food pantry"].map((name) => ({
  name,
  date: "Sun, Jan 4",
  time: "9:00 AM",
}));

/** The widgets a lobby screen is made of, at the sizes the templates give them. */
const widgets = [
  { id: "clock", widgetType: "clock", x: 0, y: 0, w: 8, h: 4, config: {} },
  { id: "date", widgetType: "date", x: 8, y: 0, w: 8, h: 2, config: { format: "full" } },
  {
    id: "weather",
    widgetType: "weather",
    x: 8,
    y: 2,
    w: 6,
    h: 4,
    config: { place: { name: "Austin", latitude: 30.27, longitude: -97.74 } },
  },
  {
    id: "countdown",
    widgetType: "countdown",
    x: 14,
    y: 2,
    w: 10,
    h: 4,
    config: { target: "2099-01-01T09:00", label: "Service begins in" },
  },
  {
    id: "announcement",
    widgetType: "announcement",
    x: 0,
    y: 6,
    w: 12,
    h: 4,
    config: { title: "Welcome", body: "We're glad you're here." },
  },
  {
    id: "events",
    widgetType: "event-list",
    x: 12,
    y: 6,
    w: 12,
    h: 6,
    config: { title: "This week", events },
  },
  {
    id: "scripture",
    widgetType: "scripture",
    x: 0,
    y: 11,
    w: 12,
    h: 5,
    config: {
      text: "The Lord is my shepherd; I shall not want. He makes me lie down in green pastures.",
      reference: "Psalm 23:1-2",
    },
  },
  {
    id: "giving",
    widgetType: "giving-progress",
    x: 12,
    y: 12,
    w: 10,
    h: 4,
    config: { label: "Building fund", goal: 50000, current: 32000 },
  },
];

/** Every piece of text on the TV: how tall it is on screen, and whether its widget cuts it off. */
async function textOnTv(page: Page) {
  await expect(page.getByText("Psalm 23:1-2")).toBeVisible();
  await expect(page.getByText("--:--")).toHaveCount(0);
  // Widgets fade in one after another.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  return page.locator(".widget-surface").evaluateAll((surfaces) =>
    surfaces.flatMap((surface) => {
      const box = surface.getBoundingClientRect();
      const scale = box.width / (surface as HTMLElement).offsetWidth;
      return [...surface.querySelectorAll("*")]
        .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
        .map((el) => {
          const r = el.getBoundingClientRect();
          return {
            text: el.textContent!.slice(0, 30),
            px: parseFloat(getComputedStyle(el).fontSize) * scale,
            cut:
              r.top < box.top - 1 ||
              r.bottom > box.bottom + 1 ||
              r.left < box.left - 1 ||
              r.right > box.right + 1,
          };
        });
    }),
  );
}

test.beforeEach(({ page }) => ensureSetUp(page));

for (const resolution of ["1920x1080", "3840x2160"]) {
  test(`text on a ${resolution} screen can be read from across a room`, async ({ page }) => {
    await openTv(page, { resolution, widgets }, { width: 1920, height: 1080 });
    const texts = await textOnTv(page);
    expect(texts.filter((t) => t.cut)).toEqual([]);
    // 20 px: a countdown's unit names and the forecast. The rest is 24 px or
    // more, but for the credit the weather service asks for.
    const small = texts.filter((t) => t.px < 20 && !t.text.startsWith("Weather:"));
    expect(small).toEqual([]);
    expect(texts.find((t) => t.text === "Welcome")!.px).toBeGreaterThan(60);
    if (process.env.SHOTS)
      await page.screenshot({ path: `${process.env.SHOTS}/${resolution}.png` });
  });
}
