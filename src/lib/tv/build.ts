declare const __BUILD_ID__: string;

/** This build's name, the same in the server and the page it serves. Tests have no build. */
export const BUILD_ID = typeof __BUILD_ID__ === "string" ? __BUILD_ID__ : "test";

/** Sent with every answer to a TV's poll. */
export const BUILD_HEADER = "x-steward-build";

/**
 * Whether a TV should reload to pick up a new version. Once per version: if the
 * reload still brings the old page (a stale cache), it must not loop.
 */
export function shouldReload(serverBuild: string | null, lastTried: string | null): boolean {
  return serverBuild !== null && serverBuild !== BUILD_ID && serverBuild !== lastTried;
}
