/* FabZora Meta Pixel admin draft UI.
 * Deliberately does not activate tracking, call Supabase, or store CAPI secrets.
 * Draft is local to this browser until a secure server-side settings flow is approved.
 */
(() => {
  "use strict";
  const form = document.getElementById("meta-pixel-form");
  if (!form) return;
  const idInput = document.getElementById("meta-pixel-id");
  const codeInput = document.getElementById("meta-pixel-code");
  const message = document.getElementById("meta-pixel-message");
  const status = document.getElementById("meta-pixel-status");
  const testCodeInput = document.getElementById("meta-test-event-code");
  const testResult = document.getElementById("meta-test-result");
  const storageKey = "fabzora.metaPixel.draft.v1";

  function extractPixelId(code) {
    const patterns = [
      /fbq\s*\(\s*['"]init['"]\s*,\s*['"]([0-9]{5,25})['"]/i,
      /facebook\.com\/tr\?id=([0-9]{5,25})/i
    ];
    for (const pattern of patterns) {
      const match = String(code || "").match(pattern);
      if (match) return match[1];
    }
    return "";
  }
  function show(text, good) {
    message.textContent = text;
    message.style.color = good ? "#276749" : "#a33b32";
  }
  async function setStatus() {
    status.textContent = "সার্ভার সেটিংস যাচাই হচ্ছে…";
    try {
      const response = await fetch("/api/meta-config", {cache:"no-store"});
      if (!response.ok) throw new Error("Configuration unavailable");
      const config = await response.json();
      if (config.pixelId) {
        status.textContent = config.capiEnabled
          ? "Pixel + Conversions API configured on server"
          : "Pixel ID configured — CAPI not enabled";
      } else {
        status.textContent = "Not configured — server Pixel ID is missing";
      }
    } catch {
      status.textContent = "Server configuration could not be checked";
    }
  }

  codeInput.addEventListener("input", () => {
    const found = extractPixelId(codeInput.value);
    if (found && !idInput.value.trim()) idInput.value = found;
  });

  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && typeof saved === "object") {
      idInput.value = String(saved.pixelId || "");
      codeInput.value = String(saved.pixelCode || "");
      if (testCodeInput) testCodeInput.value = String(saved.testEventCode || "");
      show("এই ব্রাউজারে আগের Draft পাওয়া গেছে।", true);
    }
  } catch {
    show("আগের Draft পড়া যায়নি। নতুন করে তথ্য দিতে পারো।", false);
  }
  setStatus();

  form.addEventListener("submit", event => {
    event.preventDefault();
    const pixelId = idInput.value.trim();
    const pixelCode = codeInput.value.trim();
    const detected = extractPixelId(pixelCode);
    if (!/^[0-9]{5,25}$/.test(pixelId)) {
      show("সঠিক Pixel ID দাও (শুধু সংখ্যা)।", false);
      return;
    }
    if (pixelCode && detected && detected !== pixelId) {
      show("Pixel ID এবং Code-এর ID মিলছে না। দুটো ঠিক করে আবার Save করো।", false);
      return;
    }
    if (pixelCode && !detected) {
      show("কোডে Pixel ID পাওয়া যায়নি। Meta-এর সম্পূর্ণ Pixel Code আবার পরীক্ষা করো।", false);
      return;
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify({pixelId, pixelCode, testEventCode:testCodeInput?.value.trim() || "", savedAt:new Date().toISOString()}));
      show("Draft এই ব্রাউজারে Save হয়েছে। এটি এখনো Website-এ চালু হয়নি।", true);
    } catch {
      show("এই ব্রাউজারে Draft Save করা যায়নি।", false);
    }
    setStatus();
  });

  document.getElementById("meta-test-pixel")?.addEventListener("click", async () => {
    testResult.textContent = "Browser Pixel test হচ্ছে…";
    try {
      const configResponse = await fetch("/api/meta-config", {cache:"no-store"});
      const config = await configResponse.json();
      const pixelId = config.pixelId || idInput.value.trim();
      if (!/^[0-9]{5,25}$/.test(pixelId)) throw new Error("সঠিক Pixel ID পাওয়া যায়নি।");
      if (!window.fbq) {
        (function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=true;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=true;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);})(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
      }
      window.fbq("init", pixelId);
      window.fbq("trackCustom", "FabzoraAdminTest", {test_source:"admin_panel"});
      testResult.textContent = "Browser Pixel test event পাঠানো হয়েছে। Meta Events Manager → Test Events-এ FabzoraAdminTest দেখো।";
    } catch (error) { testResult.textContent = error.message || "Browser Pixel test ব্যর্থ হয়েছে।"; }
  });

  document.getElementById("meta-test-capi")?.addEventListener("click", async () => {
    testResult.textContent = "Conversions API test হচ্ছে…";
    const testEventCode = testCodeInput?.value.trim() || "";
    if (!testEventCode) { testResult.textContent = "আগে Meta Test Event Code দাও।"; return; }
    try {
      const response = await fetch("/api/meta-capi", {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({
        event_name:"PageView", event_id:"fz-admin-test-" + Date.now(),
        event_source_url:location.href, test_event_code:testEventCode,
        custom_data:{content_type:"product",currency:"BDT"}
      })});
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "CAPI test failed");
      testResult.textContent = "CAPI test event Meta-তে পাঠানো হয়েছে (events_received: " + result.events_received + ")। Test Events-এ যাচাই করো।";
    } catch (error) { testResult.textContent = error.message || "CAPI test ব্যর্থ হয়েছে।"; }
  });

  document.getElementById("meta-pixel-clear").addEventListener("click", () => {
    try { localStorage.removeItem(storageKey); } catch {}
    form.reset();
    if (testCodeInput) testCodeInput.value = "";
    if (testResult) testResult.textContent = "";
    show("এই ব্রাউজারের Draft মুছে ফেলা হয়েছে।", true);
    setStatus();
  });
})();
