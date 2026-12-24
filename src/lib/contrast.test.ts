import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

import { auditBrandContrast, DARK, LIGHT } from "./contrast";

const dist = "node_modules/@steward-apps/tokens/dist";
const css = ["tokens.css", "themes/display.css"]
  .map((file) => readFileSync(`${dist}/${file}`, "utf8").toLowerCase())
  .join("");

it.each(Object.entries({ ...LIGHT, ...prefixed(DARK) }))(
  "audits a %s the brand package still has",
  (_name, hex) => {
    expect(css).toContain(hex);
  },
);

it("keeps every required pairing readable", () => {
  expect(auditBrandContrast().filter((pair) => pair.required && !pair.passAA)).toEqual([]);
});

function prefixed(colours: Record<string, string>) {
  return Object.fromEntries(Object.entries(colours).map(([name, hex]) => [`dark ${name}`, hex]));
}
