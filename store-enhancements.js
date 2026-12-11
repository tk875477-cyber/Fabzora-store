(() => {
  const main = document.querySelector(".reference-main");
  if (!main || document.querySelector(".fabzora-home-banner")) return;
  const banner = document.createElement("section");
  banner.className = "fabzora-home-banner";
  banner.innerHTML = '<div class="fabzora-banner-copy"><span>THE FABZORA EDIT</span><h2>Everyday style.<br><em>Made yours.</em></h2><p>Discover your next favourite look from the latest collection.</p><a href="#new-arrivals">Shop Now <b>→</b></a></div><div class="fabzora-banner-photo" role="img" aria-label="Fashion collection"></div>';
  main.insertBefore(banner, main.firstElementChild);
  const searchTitle = document.querySelector(".reference-search h1");
  if (searchTitle) searchTitle.textContent = "Find Your Style";
  const searchDesc = document.querySelector(".reference-search p");
  if (searchDesc) searchDesc.textContent = "Search, filter and discover your favourite Fabzora products.";
})();