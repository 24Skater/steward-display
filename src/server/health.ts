import { db } from "./db";

/** GET /api/health: whether the app can do its job, which takes a database. For Docker and monitors. */
export async function healthResponse(): Promise<Response> {
  const headers = { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" };
  try {
    await db().$queryRaw`SELECT 1`;
    return new Response("ok", { headers });
  } catch (error) {
    console.error("[health] The database did not answer:", error);
    return new Response("database unavailable", { status: 503, headers });
  }
}
