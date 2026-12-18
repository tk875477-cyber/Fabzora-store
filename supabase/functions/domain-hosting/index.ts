import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://admin-panel.fabzora.shop",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET" && req.method !== "POST") return reply(405, { error: "Method not allowed" });

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const cfToken = Deno.env.get("CLOUDFLARE_API_TOKEN");
  const account = Deno.env.get("CLOUDFLARE_ACCOUNT_ID");
  const project = Deno.env.get("CLOUDFLARE_PAGES_PROJECT") || "fabzora-store";
  if (!url || !anon || !service) return reply(503, { error: "Supabase server configuration is incomplete" });
  if (!cfToken || !account) return reply(503, { error: "Cloudflare secure connection is not configured yet" });

  const authHeader = req.headers.get("Authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return reply(401, { error: "Sign in required" });
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const { data: userData, error: authError } = await userClient.auth.getUser();
  if (authError || !userData.user) return reply(401, { error: "Invalid session" });

  const adminClient = createClient(url, service);
  const { data: profile, error: profileError } = await adminClient
    .from("profiles").select("role").eq("id", userData.user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") return reply(403, { error: "Admin access required" });

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/pages/projects/${encodeURIComponent(project)}/domains`;
  const cfHeaders = { Authorization: `Bearer ${cfToken}`, "Content-Type": "application/json" };

  if (req.method === "GET") {
    const result = await fetch(endpoint, { headers: cfHeaders });
    const data = await result.json();
    if (!result.ok || !data.success) return reply(502, { error: "Cloudflare domain lookup failed", details: data.errors });
    return reply(200, { domains: data.result });
  }

  let body: { domain?: string };
  try { body = await req.json(); } catch { return reply(400, { error: "Invalid JSON" }); }
  const domain = (body.domain || "").trim().toLowerCase().replace(/^https?:\\/\\//, "").replace(/\\/$/, "");
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,}$/i.test(domain)) {
    return reply(400, { error: "Enter a valid domain name without https://" });
  }
  const result = await fetch(endpoint, { method: "POST", headers: cfHeaders, body: JSON.stringify({ name: domain }) });
  const data = await result.json();
  if (!result.ok || !data.success) return reply(502, { error: "Cloudflare could not add this domain", details: data.errors });
  return reply(200, { domain: data.result, message: "Domain added to Pages; DNS validation may still be required." });
});
