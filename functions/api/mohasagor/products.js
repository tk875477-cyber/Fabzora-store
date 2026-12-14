const SUPABASE_URL = "https://oqwfgnnsxsnfotplivup.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_w31aON0ijmkQikjcHKNjGw_d1A_-VLz";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export async function onRequest({ request, env }) {
  if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);
  if (!env.MOHASAGOR_API_KEY || !env.MOHASAGOR_SECRET_KEY) {
    return json({ error: "Mohasagor API secrets are not configured for this deployment." }, 503);
  }

  const authorization = request.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return json({ error: "Admin sign-in required." }, 401);

  const authResponse = await fetch(SUPABASE_URL + "/auth/v1/user", {
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: authorization }
  });
  if (!authResponse.ok) return json({ error: "Admin session is invalid. Please sign in again." }, 401);
  const user = await authResponse.json();

  const profileResponse = await fetch(
    SUPABASE_URL + "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) + "&select=role",
    { headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: authorization } }
  );
  if (!profileResponse.ok) return json({ error: "Could not verify admin permission." }, 403);
  const profiles = await profileResponse.json();
  if (!profiles.length || profiles[0].role !== "admin") return json({ error: "Admin access required." }, 403);

  const url = new URL(request.url);
  const page = Number(url.searchParams.get("page") || 1);
  if (!Number.isInteger(page) || page < 1 || page > 42) return json({ error: "Page must be between 1 and 42." }, 400);

  const supplierResponse = await fetch("https://mohasagor.com/api/reseller/product?page=" + page, {
    headers: {
      "api-key": env.MOHASAGOR_API_KEY,
      "secret-key": env.MOHASAGOR_SECRET_KEY,
      "Accept": "application/json"
    }
  });
  const body = await supplierResponse.text();
  if (!supplierResponse.ok) {
    return json({ error: "Mohasagor API request failed.", supplier_status: supplierResponse.status }, 502);
  }
  let data;
  try { data = JSON.parse(body); } catch { return json({ error: "Mohasagor returned invalid JSON." }, 502); }
  if (data.status !== 200 || !Array.isArray(data.products)) {
    return json({ error: "Unexpected Mohasagor API response." }, 502);
  }
  return json({
    current_page: data.current_page,
    last_page: data.last_page,
    per_page: data.per_page,
    total: data.total,
    products: data.products
  });
}
