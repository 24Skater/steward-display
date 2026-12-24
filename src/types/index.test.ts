import { expect, it } from "vitest";

import { getCanvasSize, getScreenDimensions, type Screen } from "@/types";

const screen = (parts: Partial<Screen>) => ({ orientation: "landscape", ...parts }) as Screen;

it("draws every resolution on a canvas of the same size", () => {
  expect(getCanvasSize(screen({ resolution: "1920x1080" }))).toEqual({ w: 1920, h: 1080 });
  expect(getCanvasSize(screen({ resolution: "3840x2160" }))).toEqual({ w: 1920, h: 1080 });
  expect(getCanvasSize(screen({ resolution: "3840x2160", orientation: "portrait" }))).toEqual({
    w: 1080,
    h: 1920,
  });
  expect(
    getCanvasSize(screen({ resolution: "custom", customWidth: 960, customHeight: 480 })),
  ).toEqual({ w: 1920, h: 960 });
});

it("still reports the resolution that was picked", () => {
  expect(getScreenDimensions(screen({ resolution: "3840x2160" }))).toEqual({ w: 3840, h: 2160 });
});
