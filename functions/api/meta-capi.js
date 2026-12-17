// Cloudflare Pages Function: POST /api/meta-capi
// Configure META_CAPI_ENABLED=true, META_PIXEL_ID, META_ACCESS_TOKEN,
// and META_API_VERSION as Cloudflare Pages environment variables/secrets.
const ALLOWED_EVENTS = new Set(["PageView","ViewContent","AddToCart","InitiateCheckout","Purchase","Search"]);
const json = (body, status=200) => new Response(JSON.stringify(body), {
  status, headers: {"content-type":"application/json; charset=utf-8","cache-control":"no-store"}
});
async function sha256(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (!normalized) return undefined;
  const bytes = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
export async function onRequestPost({request, env}) {
  if (env.META_CAPI_ENABLED !== "true") return json({ok:false, error:"Meta CAPI is not enabled"}, 503);
  const pixelId = String(env.META_PIXEL_ID || "").trim();
  const token = String(env.META_ACCESS_TOKEN || "").trim();
  const version = String(env.META_API_VERSION || "v23.0").trim();
  if (!pixelId || !token) return json({ok:false,error:"Meta CAPI configuration is incomplete"}, 503);

  const origin = request.headers.get("Origin") || "";
  const configuredOrigins = String(env.META_ALLOWED_ORIGINS || env.META_ALLOWED_ORIGIN || "https://fabzora.shop,https://fabzora-store.pages.dev").split(",").map(x=>x.trim().replace(/\/$/,"")).filter(Boolean);
  let originUrl;
  try { originUrl = new URL(origin); } catch { return json({ok:false,error:"Origin not allowed"},403); }
  const previewPagesOrigin = originUrl.protocol === "https:" && (originUrl.hostname === "fabzora-store.pages.dev" || originUrl.hostname.endsWith(".fabzora-store.pages.dev"));
  const originAllowed = configuredOrigins.includes(origin) || previewPagesOrigin;
  if (!originAllowed) return json({ok:false,error:"Origin not allowed"}, 403);
  const allowedOrigin = origin;
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return json({ok:false,error:"JSON required"}, 415);

  let input;
  try { input = await request.json(); } catch { return json({ok:false,error:"Invalid JSON"}, 400); }
  const eventName = String(input.event_name || "");
  const eventId = String(input.event_id || "");
  if (!ALLOWED_EVENTS.has(eventName) || !/^[a-zA-Z0-9._:-]{8,100}$/.test(eventId)) {
    return json({ok:false,error:"Invalid event"}, 400);
  }
  const sourceUrl = String(input.event_source_url || "");
  let parsed;
  try { parsed = new URL(sourceUrl); } catch { return json({ok:false,error:"Invalid event URL"}, 400); }
  if (parsed.origin !== origin) return json({ok:false,error:"Event URL not allowed"}, 400);

  const user = input.user_data && typeof input.user_data === "object" ? input.user_data : {};
  const userData = {client_ip_address:request.headers.get("CF-Connecting-IP") || undefined,
    client_user_agent:request.headers.get("User-Agent") || undefined};
  const email = await sha256(user.em);
  const phone = await sha256(user.ph);
  const externalId = await sha256(user.external_id);
  if (email) userData.em=[email];
  if (phone) userData.ph=[phone];
  if (externalId) userData.external_id=[externalId];

  const event = {
    event_name:eventName,
    event_time:Math.floor(Date.now()/1000),
    event_id:eventId,
    action_source:"website",
    event_source_url:sourceUrl,
    user_data:userData
  };
  // Optional Meta Test Events code is non-secret and is used only when explicitly supplied.
  const testEventCode = String(input.test_event_code || "").trim();
  if (testEventCode) {
    if (!/^[A-Za-z0-9_-]{4,100}$/.test(testEventCode)) return json({ok:false,error:"Invalid test event code"}, 400);
    event.test_event_code = testEventCode;
  }
  if (input.custom_data && typeof input.custom_data === "object") {
    const c=input.custom_data;
    const custom={};
    if (Number.isFinite(Number(c.value)) && c.value !== "") custom.value=Number(c.value);
    if (typeof c.currency === "string" && /^[A-Z]{3}$/.test(c.currency)) custom.currency=c.currency;
    if (typeof c.content_type === "string" && c.content_type.length<=40) custom.content_type=c.content_type;
    if (Array.isArray(c.content_ids)) custom.content_ids=c.content_ids.slice(0,20).map(x=>String(x).slice(0,100));
    if (Object.keys(custom).length) event.custom_data=custom;
  }

  const endpoint = `https://graph.facebook.com/${version}/${encodeURIComponent(pixelId)}/events?access_token=${encodeURIComponent(token)}`;
  let response;
  try {
    response = await fetch(endpoint, {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({data:[event]})});
  } catch { return json({ok:false,error:"Meta API unavailable"}, 502); }
  const result = await response.json().catch(()=>({}));
  if (!response.ok) return json({ok:false,error:"Meta rejected the event"}, 502);
  return json({ok:true,events_received:result.events_received ?? 1});
}
