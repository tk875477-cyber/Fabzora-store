// Public browser configuration for Fabzora.
// Supabase publishable keys are designed for client-side use.
// Never put a Supabase secret/service_role key in this file.
(function () {
  const SUPABASE_URL = "https://oqwfgnnsxsnfotplivup.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_w31aON0ijmkQikjcHKNjGw_d1A_-VLz";

  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("Supabase JS library did not load.");
    return;
  }

  window.fabzoraSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
  );
})();
