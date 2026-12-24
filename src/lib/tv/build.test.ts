import { describe, expect, it } from "vitest";

import { BUILD_ID, shouldReload } from "./build";

describe("shouldReload", () => {
  it("reloads for a version this page is not running", () => {
    expect(shouldReload("newer", null)).toBe(true);
    expect(shouldReload("newer", "older")).toBe(true);
  });

  it("stays put on the same version, or when the server does not say", () => {
    expect(shouldReload(BUILD_ID, null)).toBe(false);
    expect(shouldReload(null, null)).toBe(false);
  });

  it("tries each version once, so a stale cache cannot make it loop", () => {
    expect(shouldReload("newer", "newer")).toBe(false);
  });
});
