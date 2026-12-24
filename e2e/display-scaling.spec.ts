import { expect, test } from "@playwright/test";

import { ensureSetUp, openTv } from "./tv";

/** Corner widgets, so any shift or crop of the stage moves one of them off the TV. */
const corner = { widgetType: "text", w: 4, h: 2, config: { text: "corner" } };
const widgets = [
  { ...corner, id: "top-left", x: 0, y: 0 },
  { ...corner, id: "bottom-right", x: 20, y: 14 },
];

test.beforeEach(({ page }) => ensureSetUp(page));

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
    await openTv(page, { resolution: design, orientation, widgets }, { width, height });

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
