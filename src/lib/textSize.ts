/** The smallest text on a TV: 24 px on a 1080p screen, about the least a lobby can read. */
const FLOOR = "1.5rem";

/**
 * A widget's font size. `percent` is a share of the screen's long side, so it
 * reads the same whatever the TV's resolution. Small widgets scale it down to
 * fit, by width and by height, but never below the floor.
 */
export function textSize(percent: number): string {
  return `max(${FLOOR}, min(${percent * 1.2}rem, ${percent * 2}cqw, ${percent * 5}cqh))`;
}
