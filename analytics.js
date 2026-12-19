/* Anonymous Fabzora storefront analytics. No names, phone numbers, or full IP addresses are collected. */
(function () {
  const ENDPOINT = "https://oqwfgnnsxsnfotplivup.supabase.co/functions/v1/store-analytics";
  let visitorId = "";
  try {
    visitorId = localStorage.getItem("fabzora-visitor-id") || "";
    if (!visitorId) {
      visitorId = (crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==="x"?r:(r&3|8)).toString(16); }));
      localStorage.setItem("fabzora-visitor-id", visitorId);
    }
  } catch (_) { visitorId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+"-"+Math.random(); }
  const params = new URLSearchParams(location.search);
  const ref = document.referrer;
  const host = ref ? (()=>{try{return new URL(ref).hostname.replace(/^www\./,"");}catch(_){return "";}})() : "";
  const source = params.get("utm_source") || (host.includes("facebook")||host.includes("fb.") ? "facebook" : host.includes("instagram") ? "instagram" : host ? host : "direct");
  const ua = navigator.userAgent || "";
  const device = /tablet|ipad/i.test(ua) ? "tablet" : /mobile|android|iphone/i.test(ua) ? "mobile" : "desktop";
  const page = () => ({ visitor_id: visitorId, page_path: location.pathname + location.search, page_title: document.title, source, device });
  function send(eventType, extra) {
    const payload = Object.assign(page(), { event_type: eventType }, extra || {});
    try {
      fetch(ENDPOINT, { method: "POST", mode: "cors", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), keepalive: true }).catch(()=>{});
    } catch (_) {}
  }
  window.fabzoraTrack = send;
  send("page_view");
  const heartbeat = () => { if (!document.hidden) send("heartbeat"); };
  heartbeat();
  window.addEventListener("pageshow", heartbeat);
  document.addEventListener("visibilitychange", heartbeat);
  window.setInterval(heartbeat, 30000);
})();