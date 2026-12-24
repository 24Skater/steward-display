import { expect, it } from "vitest";

import { freeSpot } from "./freeSpot";
import { GRID_COLS, GRID_ROWS } from "./gridConstants";

const size = { w: GRID_COLS / 2, h: GRID_ROWS / 2 };

it("starts at the top left, then goes beside and below what is there", () => {
  expect(freeSpot([], size)).toEqual({ x: 0, y: 0 });
  expect(freeSpot([{ x: 0, y: 0, ...size }], size)).toEqual({ x: size.w, y: 0 });
  expect(freeSpot([{ x: 0, y: 0, w: GRID_COLS, h: size.h }], size)).toEqual({ x: 0, y: size.h });
});

it("still answers when the screen is full", () => {
  expect(freeSpot([{ x: 0, y: 0, w: GRID_COLS, h: GRID_ROWS }], size)).toEqual({ x: 0, y: 0 });
});
