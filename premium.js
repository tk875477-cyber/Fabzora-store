
/* Progressive storefront enhancements: search, wishlist and editorial trust content. */
(() => {
  const grid = document.getElementById("product-grid");
  if (!grid) return;
  const key = "fabzora-wishlist";
  const readSaved = () => { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch { return []; } };
  let saved = readSaved();
  let showSaved = false;
  const tools = document.createElement("div");
  tools.className = "premium-tools";
  tools.innerHTML = '<input class="premium-search" id="premium-search" type="search" placeholder="Search products by name or category…" aria-label="Search products"><div class="price-filter"><input id="price-min" type="number" min="0" placeholder="Min ৳" aria-label="Minimum price"><input id="price-max" type="number" min="0" placeholder="Max ৳" aria-label="Maximum price"></div><button class="premium-wishlist-toggle" id="wishlist-filter" type="button">♡ Wishlist <span id="wishlist-count">0</span></button>';
  const filterRow = document.querySelector(".filter-row");
  if (filterRow) filterRow.insertAdjacentElement("afterend", tools);
  const count = () => { const el = document.getElementById("wishlist-count"); if (el) el.textContent = saved.length; };
  const apply = () => {
    const term = (document.getElementById("premium-search")?.value || "").trim().toLowerCase();
    const min = Number(document.getElementById("price-min")?.value || 0);
    const maxRaw = document.getElementById("price-max")?.value || "";
    const max = maxRaw === "" ? Infinity : Number(maxRaw);
    grid.querySelectorAll(".product-card").forEach(card => {
      const id = card.querySelector("[data-detail]")?.dataset.detail;
      const text = card.textContent.toLowerCase();
      const priceText = card.querySelector(".product-meta span")?.textContent || "";
      const price = Number(priceText.replace(/[^0-9.]/g, "")) || 0;
      card.hidden = (term && !text.includes(term)) || (showSaved && !saved.includes(String(id))) || price < min || price > max;
    });
    const visible = [...grid.querySelectorAll(".product-card")].some(x => !x.hidden);
    let empty = grid.querySelector(".premium-empty");
    if (!visible) {
      if (!empty) { empty = document.createElement("p"); empty.className = "premium-empty"; grid.appendChild(empty); }
      empty.textContent = showSaved ? "Your wishlist is empty. Save products with the ♡ button." : "No products match your search.";
      empty.hidden = false;
    } else if (empty) empty.hidden = true;
  };
  const decorate = () => {
    grid.querySelectorAll(".product-card").forEach(card => {
      const img = card.querySelector("[data-detail]");
      if (!img || card.querySelector(".product-fav")) return;
      const id = String(img.dataset.detail);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "product-fav" + (saved.includes(id) ? " saved" : "");
      button.setAttribute("aria-label", saved.includes(id) ? "Remove from wishlist" : "Add to wishlist");
      button.textContent = saved.includes(id) ? "♥" : "♡";
      button.addEventListener("click", () => {
        saved = saved.includes(id) ? saved.filter(x => x !== id) : [...saved, id];
        localStorage.setItem(key, JSON.stringify(saved));
        button.classList.toggle("saved", saved.includes(id));
        button.textContent = saved.includes(id) ? "♥" : "♡";
        button.setAttribute("aria-label", saved.includes(id) ? "Remove from wishlist" : "Add to wishlist");
        count(); apply();
      });
      card.querySelector(".product-image")?.appendChild(button);
    });
    apply();
  };
  document.getElementById("premium-search")?.addEventListener("input", apply);
  document.getElementById("price-min")?.addEventListener("input", apply);
  document.getElementById("price-max")?.addEventListener("input", apply);
  document.getElementById("wishlist-filter")?.addEventListener("click", () => {
    showSaved = !showSaved;
    document.getElementById("wishlist-filter").classList.toggle("active", showSaved);
    apply();
  });
  const observer = new MutationObserver(decorate);
  observer.observe(grid, { childList: true, subtree: true });
  decorate(); count();
})();
