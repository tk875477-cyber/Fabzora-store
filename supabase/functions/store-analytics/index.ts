import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://fabzora.shop",
  "https://www.fabzora.shop",
  "https://admin-panel.fabzora.shop",
]);
const corsHeaders = (origin: string) => ({
  "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const clean = (value: unknown, max = 180) =>
  typeof value === "string" ? value.replace(/[<>\u0000-\u001f]/g, "").trim().slice(0, max) : "";

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin") || "";
  const headers = { ...corsHeaders(origin), "Content-Type": "application/json" };
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST" || !allowedOrigins.has(origin)) {
    return new Response(JSON.stringify({ error: "Not allowed" }), { status: 403, headers });
  }
  try {
    const body = await req.json();
    const visitorId = clean(body.visitor_id, 36);
    const eventType = clean(body.event_type, 24);
    const allowedEvents = new Set(["heartbeat", "page_view", "product_view", "add_to_cart", "checkout_start", "purchase"]);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(visitorId) || !allowedEvents.has(eventType)) {
      return new Response(JSON.stringify({ error: "Invalid event" }), { status: 400, headers });
    }
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const pagePath = clean(body.page_path, 300) || "/";
    const source = clean(body.source, 60) || "direct";
    const device = clean(body.device, 24) || "unknown";
    const productId = clean(body.product_id, 100) || null;
    const productName = clean(body.product_name, 120) || null;
    const country = clean(req.headers.get("cf-ipcountry"), 2) || null;
    const city = clean(req.headers.get("cf-ipcity"), 80) || null;
    const { error: liveError } = await db.from("store_live_visitors").upsert({
      visitor_id: visitorId, page_path: pagePath, page_title: clean(body.page_title, 120) || null,
      source, device, country, city, last_seen_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 90_000).toISOString(),
    }, { onConflict: "visitor_id" });
    if (liveError) throw liveError;
    if (eventType !== "heartbeat") {
      const { error } = await db.from("store_visitor_events").insert({
        visitor_id: visitorId, event_type: eventType, page_path: pagePath, product_id: productId,
        product_name: productName, source, device, country, city,
      });
      if (error) throw error;
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  } catch (_error) {
    return new Response(JSON.stringify({ error: "Analytics unavailable" }), { status: 500, headers });
  }
});