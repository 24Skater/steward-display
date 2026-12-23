import type { WidgetInstance } from "@/types";
import { GRID_COLS, GRID_ROWS } from "./gridConstants";

type Box = Pick<WidgetInstance, "x" | "y" | "w" | "h">;

const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Where a new widget fits without covering another, reading order first; the top left if it is full. */
export function freeSpot(widgets: Box[], { w, h }: { w: number; h: number }) {
  for (let y = 0; y + h <= GRID_ROWS; y++) {
    for (let x = 0; x + w <= GRID_COLS; x++) {
      if (!widgets.some((other) => overlaps({ x, y, w, h }, other))) return { x, y };
    }
  }
  return { x: 0, y: 0 };
}
