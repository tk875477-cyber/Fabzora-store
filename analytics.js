/* Anonymous, low-frequency storefront analytics. */
(function () {
  const ua = navigator.userAgent || "";
  // Social preview crawlers and search bots should not create analytics traffic.
  if (/bot|crawler|spider|facebookexternalhit|meta-externalads|preview/i.test(ua)) return;

  const ENDPOINT = "https://oqwfgnnsxsnfotplivup.supabase.co/functions/v1/store-analytics";
  let visitorId = "";
  try {
    visitorId = localStorage.getItem("fabzora-visitor-id") || "";
    if (!visitorId) {
      visitorId = crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c==="x"?r:(r&3|8)).toString(16); });
      localStorage.setItem("fabzora-visitor-id", visitorId);
    }
  } catch (_) { visitorId = crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+"-"+Math.random(); }

  const params = new URLSearchParams(location.search);
  const ref = document.referrer;
  const host = ref ? (()=>{try{return new URL(ref).hostname.replace(/^www\./,"");}catch(_){return "";}})() : "";
  const source = params.get("utm_source") || (host.includes("facebook")||host.includes("fb.") ? "facebook" : host.includes("instagram") ? "instagram" : host ? host : "direct");
  const device = /tablet|ipad/i.test(ua) ? "tablet" : /mobile|android|iphone/i.test(ua) ? "mobile" : "desktop";
  const page = () => ({ visitor_id: visitorId, page_path: location.pathname + location.search, page_title: document.title, source, device });
  let lastHeartbeat = 0;

  function send(eventType, extra) {
    const payload = Object.assign(page(), { event_type: eventType }, extra || {});
    try {
      fetch(ENDPOINT, { method: "POST", mode: "cors", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload), keepalive: true }).catch(()=>{});
    } catch (_) {}
  }
  function heartbeat() {
    if (document.hidden || Date.now() - lastHeartbeat < 45000) return;
    lastHeartbeat = Date.now();
    send("heartbeat");
  }

  window.fabzoraTrack = send;
  send("page_view");
  // A single heartbeat every 60 seconds; no duplicate pageshow/visibility requests.
  window.setInterval(heartbeat, 60000);
  document.addEventListener("visibilitychange", heartbeat);
})();