import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import type { SaveStatus } from "@/store/screenStore";
import { SaveIndicator } from "./SaveIndicator";

const textFor = (status: SaveStatus | undefined) =>
  renderToStaticMarkup(createElement(SaveIndicator, { status }))
    .replace(/<[^>]+>/g, "")
    .trim();

describe("SaveIndicator", () => {
  it.each([
    [undefined, "Saved"],
    ["saved", "Saved"],
    ["pending", "Saving…"],
    ["saving", "Saving…"],
    ["error", "Not saved"],
    ["conflict", "Changed elsewhere"],
  ] as const)("says what happened when the status is %s", (status, text) => {
    expect(textFor(status)).toBe(text);
  });
});
