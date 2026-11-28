/**
 * Private upload relay for Team Preview screenshots (Cloudflare Workers, free plan).
 *
 * Why it exists: the calculator is a static site, so a player cannot write to a PRIVATE GitHub
 * repository. This tiny worker holds the only credential (a token limited to the private inbox
 * repository, stored as a Cloudflare secret, never in the browser) and does exactly one thing:
 * accept one image, check it, and commit it to `inbox/<sha256>.<ext>` of the private repo
 * (the same picture is never stored twice, not even after it was reviewed).
 * A GitHub Action in that repo then runs the OCR (see inbox-repo/).
 *
 * Settings (wrangler.toml / dashboard):
 *   GH_TOKEN         secret   fine-grained token, ONLY the inbox repo, Contents: read & write
 *   INBOX_REPO       var      "your-user/pokemmo-randoms-inbox"
 *   INBOX_BRANCH     var      "main" (default)
 *   ALLOWED_ORIGINS  var      "https://your-user.github.io" (comma separated; add http://localhost:8000 to test)
 *   MAX_PER_HOUR     var      optional, default 10 uploads per IP per hour
 *   RATE             KV       optional namespace used for the per-IP limit
 */
const MAX_BYTES = 5 * 1024 * 1024;

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

function sniff(bytes) {
  const b = bytes;
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  return null;
}

const toHex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");

function toBase64(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function github(env, method, path, body) {
  return fetch(`https://api.github.com/repos/${env.INBOX_REPO}/contents/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.GH_TOKEN}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "pokemmo-randoms-inbox-relay",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

export default {
  async fetch(request, env) {
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : (allowed[0] || "null"),
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ error: "POST only." }, 405, cors);
    if (!allowed.includes(origin)) return json({ error: "This site is not allowed to upload." }, 403, cors);
    if (!env.GH_TOKEN || !env.INBOX_REPO) return json({ error: "The upload service is not configured." }, 500, cors);

    const declared = Number(request.headers.get("Content-Length") || 0);
    if (declared > MAX_BYTES + 4096) return json({ error: "The image is larger than 5 MB." }, 413, cors);

    // simple per-IP limit (only when a KV namespace called RATE is bound)
    if (env.RATE) {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const key = `r:${toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip))).slice(0, 24)}:${new Date().toISOString().slice(0, 13)}`;
      const used = Number(await env.RATE.get(key)) || 0;
      if (used >= (Number(env.MAX_PER_HOUR) || 10)) return json({ error: "Too many uploads. Please try again in an hour." }, 429, cors);
      await env.RATE.put(key, String(used + 1), { expirationTtl: 7200 });
    }

    let file;
    try {
      file = (await request.formData()).get("image");
    } catch (e) {
      return json({ error: "Send the screenshot as multipart form data (field “image”)." }, 400, cors);
    }
    if (!file || typeof file === "string") return json({ error: "No image received." }, 400, cors);
    if (file.size > MAX_BYTES) return json({ error: "The image is larger than 5 MB." }, 413, cors);
    if (file.size < 5000) return json({ error: "The image is too small to be a Team Preview screenshot." }, 422, cors);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = sniff(bytes);
    if (!ext) return json({ error: "Only PNG, JPG or WebP screenshots are accepted." }, 415, cors);

    const id = toHex(await crypto.subtle.digest("SHA-256", bytes)).slice(0, 16);   // same picture = same name
    const path = `inbox/${id}.${ext}`;
    const branch = env.INBOX_BRANCH || "main";

    // already received? (the picture itself, or the ".done" marker the admin leaves after reviewing it)
    for (const known of [path, `inbox/${id}.done`]) {
      const exists = await github(env, "GET", `${known}?ref=${encodeURIComponent(branch)}`);
      if (exists.status === 200) return json({ ok: true, duplicate: true, id }, 200, cors);
      if (exists.status !== 404) return json({ error: "The inbox is temporarily unavailable." }, 502, cors);
    }

    const put = await github(env, "PUT", path, { message: `inbox: new screenshot ${id}`, content: toBase64(bytes), branch });
    if (put.status === 422) return json({ ok: true, duplicate: true, id }, 200, cors);   // raced with the same upload
    if (!put.ok) return json({ error: "Could not store the screenshot. Please try again later." }, 502, cors);
    return json({ ok: true, duplicate: false, id }, 200, cors);
  },
};
