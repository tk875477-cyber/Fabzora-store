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
      localStorage.setItem(storageKey, JSON.stringify({pixelId, pixelCode, savedAt:new Date().toISOString()}));
      show("Draft এই ব্রাউজারে Save হয়েছে। এটি এখনো Website-এ চালু হয়নি।", true);
    } catch {
      show("এই ব্রাউজারে Draft Save করা যায়নি।", false);
    }
    setStatus();
  });

  document.getElementById("meta-pixel-clear").addEventListener("click", () => {
    try { localStorage.removeItem(storageKey); } catch {}
    form.reset();
    show("এই ব্রাউজারের Draft মুছে ফেলা হয়েছে।", true);
    setStatus();
  });
})();
