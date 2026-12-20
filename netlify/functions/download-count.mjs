import { getStore } from "@netlify/blobs";
const headers = { "content-type": "application/json", "cache-control": "no-store" };
const reply = (value, status = 200) => new Response(JSON.stringify(value), { status, headers });
export default async (request) => {
  if (!["GET", "POST"].includes(request.method)) return reply({ error: "Method not allowed" }, 405);
  if (request.method === "POST" && request.headers.get("origin") !== new URL(request.url).origin) return reply({ error: "Forbidden" }, 403);
  const store = getStore({ name: "livedot-downloads", consistency: "strong" });
  try {
    if (request.method === "GET") return reply({ count: Number(await store.get("count", { consistency: "strong" })) || 0 });
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await store.getWithMetadata("count", { consistency: "strong" });
      const count = Number(current?.data) || 0;
      const options = current ? { onlyIfMatch: current.etag } : { onlyIfNew: true };
      const result = await store.set("count", String(count + 1), options);
      if (result.modified) return reply({ count: count + 1 });
    }
    return reply({ error: "Counter busy" }, 503);
  } catch {
    return reply({ error: "Counter unavailable" }, 503);
  }
};
