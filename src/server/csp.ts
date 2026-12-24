import { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes } from "node:crypto";

/**
 * The Content-Security-Policy: a page may only run scripts this server put in
 * it, so text that slips past escaping still cannot run as the person viewing.
 *
 * Inline scripts carry a one-time nonce, made per request by `src/server.ts`
 * and read by the router when it renders. Pictures and videos may come from
 * anywhere, because screens show whatever address a church pastes in.
 */
const nonces = new AsyncLocalStorage<string>();

export function runWithNonce<T>(fn: (nonce: string) => T): T {
  const nonce = randomBytes(16).toString("base64");
  return nonces.run(nonce, () => fn(nonce));
}

/** The nonce of the request being rendered. */
export function currentNonce(): string | undefined {
  return nonces.getStore();
}

export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    // React writes style attributes, which only 'unsafe-inline' allows.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: http: https:",
    "media-src 'self' blob: http: https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");
}
