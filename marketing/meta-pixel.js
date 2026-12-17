/* Fabzora Meta Pixel — opt-in, isolated module.
 * Enable only after a valid Pixel ID and consent flow are configured.
 * Set window.FABZORA_META_PIXEL_ID and window.FABZORA_MARKETING_CONSENT=true
 * before loading this file. Existing storefront code is not modified.
 */
(() => {
  "use strict";
  const pixelId = String(window.FABZORA_META_PIXEL_ID || "").trim();
  if (!pixelId || window.FABZORA_MARKETING_CONSENT !== true || window.fbq) return;

  !(function(f,b,e,v,n,t,s){
    if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=true;n.version="2.0";
    n.queue=[];t=b.createElement(e);t.async=true;t.src=v;
    s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);
  })(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");

  window.fbq("init", pixelId);
  window.fbq("track", "PageView");

  // Other pages may call this after consent and after the relevant user action.
  window.FabzoraMeta = Object.freeze({
    track(eventName, parameters = {}, eventId) {
      const allowed = new Set(["ViewContent","AddToCart","InitiateCheckout","Purchase","Search"]);
      if (!allowed.has(eventName) || window.FABZORA_MARKETING_CONSENT !== true) return;
      const id = eventId || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
      window.fbq("track", eventName, parameters, {eventID:id});
      return id;
    }
  });
})();
