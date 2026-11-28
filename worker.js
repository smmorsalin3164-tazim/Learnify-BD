const SESSION_COOKIE = "learnify_admin";
const SESSION_SECONDS = 8 * 60 * 60;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
  });
}
function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function base64UrlToBytes(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function sign(value, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return bytesToBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value))));
}
function constantTimeEqual(a, b) {
  const left = new TextEncoder().encode(String(a));
  const right = new TextEncoder().encode(String(b));
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}
function cookieValue(request, name) {
  const cookie = request.headers.get("cookie") || "";
  const item = cookie.split(";").map(v => v.trim()).find(v => v.startsWith(name + "="));
  return item ? item.slice(name.length + 1) : "";
}
async function makeSession(secret) {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS;
  const payload = String(expires);
  return payload + "." + await sign("learnify-admin:" + payload, secret);
}
async function validSession(request, secret) {
  const token = cookieValue(request, SESSION_COOKIE);
  const [expiresText, signature, extra] = token.split(".");
  if (!expiresText || !signature || extra) return false;
  const expires = Number(expiresText);
  if (!Number.isInteger(expires) || expires < Math.floor(Date.now() / 1000)) return false;
  const expected = await sign("learnify-admin:" + expiresText, secret);
  return constantTimeEqual(signature, expected);
}
function cookieHeader(value, maxAge = SESSION_SECONDS) {
  return SESSION_COOKIE + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + maxAge;
}
function sameOrigin(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}
async function loadCourses(env, request) {
  const response = await env.ASSETS.fetch(new Request(new URL("/courses.json", request.url)));
  if (!response.ok) throw new Error("Course catalogue unavailable");
  const data = await response.json();
  return Array.isArray(data) ? data : [];
}
function courseKey(course) {
  return String(course.id || course.slug || course.title || "");
}
async function recordClick(env, course) {
  if (!env.DB) throw new Error("D1 database binding is missing");
  await env.DB.prepare("INSERT INTO click_events (course_id, course_title, clicked_at) VALUES (?, ?, ?)").bind(courseKey(course), String(course.title || "Untitled course"), Math.floor(Date.now() / 1000)).run();
}
async function handleApi(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === "/api/health" && request.method === "GET") {
    return json({ ok: true, database: Boolean(env.DB), adminSecret: Boolean(env.ADMIN_KEY) });
  }

  if (path.startsWith("/api/") && !sameOrigin(request)) return json({ error: "Invalid origin" }, 403);

  if (path === "/api/go" || path.startsWith("/api/go/")) {
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
    const rawKey = path.slice("/api/go/".length);
    let key;
    try { key = decodeURIComponent(rawKey); } catch { return json({ error: "Invalid course ID" }, 400); }
    if (!key) return json({ error: "Course ID required" }, 400);
    let courses;
    try { courses = await loadCourses(env, request); } catch { return json({ error: "Course catalogue unavailable" }, 503); }
    const course = courses.find(item => courseKey(item) === key);
    if (!course || !course.affiliateUrl) return json({ error: "Course or affiliate link not found" }, 404);
    let destination;
    try { destination = new URL(course.affiliateUrl); } catch { return json({ error: "Invalid affiliate URL" }, 400); }
    if (destination.protocol !== "https:" && destination.protocol !== "http:") return json({ error: "Unsupported affiliate URL" }, 400);
    // Never block a valid affiliate visit if analytics is temporarily unavailable.
    try { if (env.DB) await recordClick(env, course); } catch { /* Best-effort analytics; preserve the affiliate redirect. */ }
    return Response.redirect(destination.toString(), 302);
  }

  if (path === "/api/admin/login" && request.method === "POST") {
    if (!env.ADMIN_KEY) return json({ error: "Admin secret is not configured" }, 503);
    let body;
    try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }
    if (!constantTimeEqual(body.key || "", env.ADMIN_KEY)) return json({ error: "Admin Key সঠিক নয়" }, 401);
    const session = await makeSession(env.ADMIN_KEY);
    return json({ ok: true }, 200, { "set-cookie": cookieHeader(session) });
  }

  if (path === "/api/admin/logout" && request.method === "POST") {
    return json({ ok: true }, 200, { "set-cookie": cookieHeader("", 0) });
  }

  if (path.startsWith("/api/admin/")) {
    if (!env.ADMIN_KEY) return json({ error: "Admin secret is not configured" }, 503);
    if (!(await validSession(request, env.ADMIN_KEY))) return json({ error: "অনুগ্রহ করে আবার লগইন করো" }, 401);
    if (!env.DB) return json({ error: "D1 Database binding এখনো যুক্ত করা হয়নি" }, 503);

    if (path === "/api/admin/stats" && request.method === "GET") {
      const now = Math.floor(Date.now() / 1000);
      const dhakaOffset = 6 * 60 * 60;
      const dhakaNow = new Date((now + dhakaOffset) * 1000);
      const dayStartUtc = Math.floor(Date.UTC(dhakaNow.getUTCFullYear(), dhakaNow.getUTCMonth(), dhakaNow.getUTCDate()) / 1000) - dhakaOffset;
      const [hour, day, today, lifetime, byCourse, recent] = await Promise.all([
        env.DB.prepare("SELECT COUNT(*) AS total FROM click_events WHERE clicked_at >= ?").bind(now - 3600).first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM click_events WHERE clicked_at >= ?").bind(now - 86400).first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM click_events WHERE clicked_at >= ?").bind(dayStartUtc).first(),
        env.DB.prepare("SELECT COUNT(*) AS total FROM click_events").first(),
        env.DB.prepare("SELECT course_id, course_title, COUNT(*) AS clicks FROM click_events GROUP BY course_id, course_title ORDER BY clicks DESC, course_title ASC LIMIT 50").all(),
        env.DB.prepare("SELECT course_id, course_title, clicked_at FROM click_events ORDER BY clicked_at DESC LIMIT 30").all()
      ]);
      return json({
        totals: { lastHour: hour?.total || 0, last24Hours: day?.total || 0, today: today?.total || 0, lifetime: lifetime?.total || 0 },
        courses: byCourse.results || [],
        recent: (recent.results || []).map(row => ({ ...row, clickedAt: new Date(row.clicked_at * 1000).toISOString() }))
      });
    }
  }
  return json({ error: "Not found" }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request, env);
    return env.ASSETS.fetch(request);
  }
};
