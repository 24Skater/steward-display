import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { bodySizeRefusal, isSameOriginWrite, isSetupPath } from "./server/gate";
import { contentSecurityPolicy, runWithNonce } from "./server/csp";
import { healthResponse } from "./server/health";
import { announceSetupCode } from "./server/setup-code";
import { runInOrg } from "./server/org-context";
import { resolveOrg } from "./server/org-resolver";
import { accessRefusal } from "./server/platform/access";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  request: Request,
  response: Response,
): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  const cause = consumeLastCapturedError();
  // Leaving a page mid-request also ends up here. With no other cause, that is not a fault.
  if (cause || !request.signal.aborted) {
    console.error(cause ?? new Error(`h3 swallowed SSR error: ${body}`));
  }
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

// Sent on every response. The admin app and TV views are private, so nothing here may be
// indexed - this covers non-HTML responses and error pages the robots meta tag cannot.
// HSTS and compression are the edge proxy's job (Caddy), not the app's.
const BASELINE_HEADERS: Record<string, string> = {
  "x-robots-tag": "noindex, nofollow",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-frame-options": "SAMEORIGIN",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
};

function withBaselineHeaders(response: Response, nonce: string): Response {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(BASELINE_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  // Pages and server functions carry one person's data: no shared cache may
  // keep them. Static assets set their own caching and never come through here.
  if (!headers.has("cache-control")) headers.set("cache-control", "private, no-store");
  // Vite's development pages carry inline scripts of their own, without the nonce.
  if (import.meta.env.PROD && headers.get("content-type")?.includes("text/html")) {
    headers.set("content-security-policy", contentSecurityPolicy(nonce));
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function plainResponse(status: number, message: string): Response {
  return new Response(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

/**
 * The Steward console calling in with its service token. It runs before the
 * hostname picks a church because its job is to create one; the handler
 * authenticates every call itself (`server/provision.ts`).
 */
function isPlatformCall(pathname: string): boolean {
  return pathname === "/api/internal/provision";
}

/**
 * Every request runs inside the church its hostname names (see
 * `server/org-resolver.ts`), so the database guard always knows whose data a
 * query may touch. Before a church exists, only setup runs. On the hosted
 * platform, a church whose subscription is revoked, or that never bought
 * Display, is refused before anything runs (`server/platform/access.ts`).
 */
async function handle(request: Request, env: unknown, ctx: unknown): Promise<Response> {
  if (!isSameOriginWrite(request)) {
    return plainResponse(403, "This request did not come from this site.");
  }
  const sizeRefusal = bodySizeRefusal(request);
  if (sizeRefusal) return plainResponse(sizeRefusal, "That request body is not acceptable.");

  // Before the hostname picks a church: Docker asks from inside, by address.
  if (request.method === "GET" && new URL(request.url).pathname === "/api/health") {
    return healthResponse();
  }

  const handler = await getServerEntry();
  const run = async () =>
    normalizeCatastrophicSsrResponse(request, await handler.fetch(request, env, ctx));

  if (isPlatformCall(new URL(request.url).pathname)) return run();

  const resolution = await resolveOrg(request.headers.get("host"));
  switch (resolution.kind) {
    case "org": {
      const refusal = await accessRefusal(request, resolution.org);
      return refusal ?? runInOrg(resolution.org, run);
    }
    case "setup": {
      announceSetupCode();
      const { pathname } = new URL(request.url);
      if (isSetupPath(pathname)) return run();
      if (pathname.startsWith("/api/")) return plainResponse(503, "Not set up yet.");
      return new Response(null, { status: 303, headers: { location: "/setup" } });
    }
    case "unknown-host":
      return plainResponse(404, "There is no Steward Display at this address.");
    case "ambiguous":
      console.error("[Tenancy] Self-hosted install has more than one church; refusing to guess.");
      return plainResponse(500, "This installation is misconfigured. Check the server log.");
  }
}

export default {
  fetch(request: Request, env: unknown, ctx: unknown) {
    return runWithNonce(async (nonce) => {
      try {
        return withBaselineHeaders(await handle(request, env, ctx), nonce);
      } catch (error) {
        console.error(error);
        return withBaselineHeaders(
          new Response(renderErrorPage(), {
            status: 500,
            headers: { "content-type": "text/html; charset=utf-8" },
          }),
          nonce,
        );
      }
    });
  },
};
